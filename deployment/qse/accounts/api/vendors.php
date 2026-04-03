<?php
header("Content-Type: application/json");
require "db.php";

$method = $_SERVER["REQUEST_METHOD"] ?? "GET";
$raw = file_get_contents("php://input");
$data = json_decode($raw, true);
if (!is_array($data)) $data = array();

function json_response($payload, $status = 200) {
    http_response_code($status);
    echo json_encode($payload);
    exit;
}

function table_columns($conn, $table) {
    $cols = array();
    $res = @$conn->query("SHOW COLUMNS FROM `" . $table . "`");
    if ($res) {
        while ($row = $res->fetch_assoc()) {
            if (isset($row["Field"])) $cols[$row["Field"]] = true;
        }
    }
    return $cols;
}

function detect_vendor_table($conn) {
    $fallback = "";
    $bestTable = "";
    $bestCount = -1;

    foreach (array("vendors", "Vendors") as $table) {
        $probe = @$conn->query("SELECT 1 FROM `" . $table . "` LIMIT 1");
        if ($probe === false) continue;
        if ($fallback === "") $fallback = $table;

        $count = 0;
        $countRes = @$conn->query("SELECT COUNT(*) AS c FROM `" . $table . "`");
        if ($countRes && ($row = $countRes->fetch_assoc())) {
            $count = (int)($row["c"] ?? 0);
        }

        if ($count > $bestCount) {
            $bestCount = $count;
            $bestTable = $table;
        }
    }

    return $bestTable !== "" ? $bestTable : $fallback;
}

function detect_table($conn, $candidates) {
    foreach ($candidates as $table) {
        $res = @$conn->query("SELECT * FROM `" . $table . "` LIMIT 1");
        if ($res !== false) return $table;
    }
    return "";
}

function pick($arr, $keys, $default = null) {
    foreach ($keys as $k) {
        if (is_array($arr) && array_key_exists($k, $arr)) return $arr[$k];
    }
    return $default;
}

function first_existing_col($cols, $candidates) {
    foreach ($candidates as $col) {
        if (isset($cols[$col])) return $col;
    }
    return "";
}

function normalize_date_param($value) {
    $v = trim((string)$value);
    if ($v === "") return "";
    if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $v)) return "";
    return $v;
}

function append_date_filters($dateCol, $fromDate, $toDate, &$clauses, &$types, &$values) {
    if ($dateCol === "") return;
    if ($fromDate !== "") {
        $clauses[] = "DATE(`" . $dateCol . "`) >= ?";
        $types .= "s";
        $values[] = $fromDate;
    }
    if ($toDate !== "") {
        $clauses[] = "DATE(`" . $dateCol . "`) <= ?";
        $types .= "s";
        $values[] = $toDate;
    }
}

function push_statement_entry(&$entries, &$totalDebit, &$totalCredit, $id, $source, $date, $description, $status, $debit, $credit) {
    $d = (float)$debit;
    $c = (float)$credit;
    $entries[] = array(
        "id" => (string)$id,
        "source" => (string)$source,
        "date" => (string)$date,
        "description" => (string)$description,
        "status" => (string)$status,
        "debit" => $d,
        "credit" => $c
    );
    $totalDebit += $d;
    $totalCredit += $c;
}

function fetch_vendor_project_ids($conn, $vendorId, $vendorName) {
    $projectTable = detect_table($conn, array("projects", "Projects"));
    if ($projectTable === "") return array();

    $cols = table_columns($conn, $projectTable);
    $idCol = first_existing_col($cols, array("id", "Id"));
    $clientCol = first_existing_col($cols, array("client_id", "clientId", "ClientId", "client", "Client"));
    if ($idCol === "" || $clientCol === "") return array();

    $ids = array();
    $sql = "SELECT `" . $idCol . "` AS pid FROM `" . $projectTable . "` WHERE `" . $clientCol . "` = ?";
    $stmt = $conn->prepare($sql);
    if ($stmt) {
        $stmt->bind_param("s", $vendorId);
        if ($stmt->execute()) {
            $res = $stmt->get_result();
            if ($res) {
                while ($row = $res->fetch_assoc()) {
                    $pid = trim((string)($row["pid"] ?? ""));
                    if ($pid !== "") $ids[$pid] = true;
                }
            }
        }
        $stmt->close();
    }

    if (count($ids) === 0 && $vendorName !== "") {
        $stmt = $conn->prepare($sql);
        if ($stmt) {
            $stmt->bind_param("s", $vendorName);
            if ($stmt->execute()) {
                $res = $stmt->get_result();
                if ($res) {
                    while ($row = $res->fetch_assoc()) {
                        $pid = trim((string)($row["pid"] ?? ""));
                        if ($pid !== "") $ids[$pid] = true;
                    }
                }
            }
            $stmt->close();
        }
    }

    return array_keys($ids);
}

function build_in_clause_placeholders($items) {
    if (!is_array($items) || count($items) === 0) return "";
    return implode(",", array_fill(0, count($items), "?"));
}

function fetch_vendor_statement($conn, $vendorRow, $vendorId, $fromDate, $toDate) {
    $entries = array();
    $totalDebit = 0.0;
    $totalCredit = 0.0;
    $vendorName = trim((string)pick($vendorRow, array("company", "Company", "name", "Name"), ""));
    $invoiceTotal = 0.0;
    $invoiceCashReceived = 0.0;
    $pendingInvoices = 0.0;

    $projectIds = fetch_vendor_project_ids($conn, $vendorId, $vendorName);

    $expenseTable = detect_table($conn, array("expenses", "Expenses", "company_expenses", "CompanyExpenses"));
    if ($expenseTable !== "") {
        $cols = table_columns($conn, $expenseTable);
        $idCol = first_existing_col($cols, array("id", "Id"));
        $amountCol = first_existing_col($cols, array("amount", "Amount", "total_amount", "totalAmount"));
        $dateCol = first_existing_col($cols, array("date", "Date", "created_at", "createdAt", "updated_at", "updatedAt"));
        $descCol = first_existing_col($cols, array("description", "Description", "notes", "Notes", "category", "Category"));
        $statusCol = first_existing_col($cols, array("status", "Status"));
        $vendorIdCol = first_existing_col($cols, array("vendor_id", "vendorId", "VendorId", "VendorID"));
        $vendorTextCol = first_existing_col($cols, array("vendor", "Vendor", "supplier", "Supplier"));

        if ($amountCol !== "" && $dateCol !== "") {
            $where = array();
            $types = "";
            $vals = array();

            $vendorWhere = array();
            if ($vendorIdCol !== "") {
                $vendorWhere[] = "`" . $vendorIdCol . "` = ?";
                $types .= "s";
                $vals[] = $vendorId;
            }
            if ($vendorTextCol !== "" && $vendorName !== "") {
                $vendorWhere[] = "`" . $vendorTextCol . "` = ?";
                $types .= "s";
                $vals[] = $vendorName;
            }
            if (count($vendorWhere) > 0) {
                $where[] = "(" . implode(" OR ", $vendorWhere) . ")";
            }

            append_date_filters($dateCol, $fromDate, $toDate, $where, $types, $vals);

            $parts = array(
                ($idCol !== "" ? "`" . $idCol . "`" : "''") . " AS row_id",
                "`" . $amountCol . "` AS amount",
                "`" . $dateCol . "` AS row_date",
                ($descCol !== "" ? "`" . $descCol . "`" : "''") . " AS row_desc",
                ($statusCol !== "" ? "`" . $statusCol . "`" : "''") . " AS row_status"
            );
            $sql = "SELECT " . implode(", ", $parts) . " FROM `" . $expenseTable . "`";
            if (count($where) > 0) $sql .= " WHERE " . implode(" AND ", $where);
            $sql .= " ORDER BY `" . $dateCol . "` ASC";

            $stmt = $conn->prepare($sql);
            if ($stmt) {
                if ($types !== "") $stmt->bind_param($types, ...$vals);
                if ($stmt->execute()) {
                    $res = $stmt->get_result();
                    if ($res) {
                        while ($row = $res->fetch_assoc()) {
                            $amount = (float)($row["amount"] ?? 0);
                            push_statement_entry(
                                $entries, $totalDebit, $totalCredit,
                                (string)($row["row_id"] ?? ""),
                                "expense",
                                (string)($row["row_date"] ?? ""),
                                (string)($row["row_desc"] ?? ""),
                                (string)($row["row_status"] ?? ""),
                                $amount,
                                0
                            );
                        }
                    }
                }
                $stmt->close();
            }
        }
    }

    $purchaseTable = detect_table($conn, array("purchases", "Purchases"));
    if ($purchaseTable !== "") {
        $cols = table_columns($conn, $purchaseTable);
        $idCol = first_existing_col($cols, array("id", "Id"));
        $amountCol = first_existing_col($cols, array("total_price", "totalPrice", "amount", "Amount", "unit_price", "unitPrice"));
        $dateCol = first_existing_col($cols, array("date", "Date", "order_date", "orderDate", "created_at", "createdAt"));
        $descCol = first_existing_col($cols, array("item_name", "itemName", "description", "Description", "notes", "Notes"));
        $statusCol = first_existing_col($cols, array("status", "Status"));
        $vendorIdCol = first_existing_col($cols, array("vendor_id", "vendorId", "VendorId", "VendorID"));
        $vendorTextCol = first_existing_col($cols, array("supplier", "Supplier", "vendor", "Vendor"));

        if ($amountCol !== "" && $dateCol !== "") {
            $where = array();
            $types = "";
            $vals = array();

            $vendorWhere = array();
            if ($vendorIdCol !== "") {
                $vendorWhere[] = "`" . $vendorIdCol . "` = ?";
                $types .= "s";
                $vals[] = $vendorId;
            }
            if ($vendorTextCol !== "" && $vendorName !== "") {
                $vendorWhere[] = "`" . $vendorTextCol . "` = ?";
                $types .= "s";
                $vals[] = $vendorName;
            }
            if (count($vendorWhere) > 0) {
                $where[] = "(" . implode(" OR ", $vendorWhere) . ")";
            }

            append_date_filters($dateCol, $fromDate, $toDate, $where, $types, $vals);

            $parts = array(
                ($idCol !== "" ? "`" . $idCol . "`" : "''") . " AS row_id",
                "`" . $amountCol . "` AS amount",
                "`" . $dateCol . "` AS row_date",
                ($descCol !== "" ? "`" . $descCol . "`" : "''") . " AS row_desc",
                ($statusCol !== "" ? "`" . $statusCol . "`" : "''") . " AS row_status"
            );
            $sql = "SELECT " . implode(", ", $parts) . " FROM `" . $purchaseTable . "`";
            if (count($where) > 0) $sql .= " WHERE " . implode(" AND ", $where);
            $sql .= " ORDER BY `" . $dateCol . "` ASC";

            $stmt = $conn->prepare($sql);
            if ($stmt) {
                if ($types !== "") $stmt->bind_param($types, ...$vals);
                if ($stmt->execute()) {
                    $res = $stmt->get_result();
                    if ($res) {
                        while ($row = $res->fetch_assoc()) {
                            $amount = (float)($row["amount"] ?? 0);
                            push_statement_entry(
                                $entries, $totalDebit, $totalCredit,
                                (string)($row["row_id"] ?? ""),
                                "purchase",
                                (string)($row["row_date"] ?? ""),
                                (string)($row["row_desc"] ?? ""),
                                (string)($row["row_status"] ?? ""),
                                $amount,
                                0
                            );
                        }
                    }
                }
                $stmt->close();
            }
        }
    }

    // Project invoices / received payments for client vendors
    if (count($projectIds) > 0) {
        $projectTable = detect_table($conn, array("projects", "Projects"));
        $projectNames = array();
        if ($projectTable !== "") {
            $cols = table_columns($conn, $projectTable);
            $idCol = first_existing_col($cols, array("id", "Id"));
            $nameCol = first_existing_col($cols, array("name", "Name"));
            if ($idCol !== "") {
                $placeholders = build_in_clause_placeholders($projectIds);
                $parts = array(
                    "`" . $idCol . "` AS pid",
                    ($nameCol !== "" ? "`" . $nameCol . "`" : "''") . " AS pname"
                );
                $sql = "SELECT " . implode(", ", $parts) . " FROM `" . $projectTable . "` WHERE `" . $idCol . "` IN (" . $placeholders . ")";
                $stmt = $conn->prepare($sql);
                if ($stmt) {
                    $types = str_repeat("s", count($projectIds));
                    $stmt->bind_param($types, ...$projectIds);
                    if ($stmt->execute()) {
                        $res = $stmt->get_result();
                        if ($res) {
                            while ($row = $res->fetch_assoc()) {
                                $pid = trim((string)($row["pid"] ?? ""));
                                if ($pid === "") continue;
                                $pname = trim((string)($row["pname"] ?? ""));
                                $projectNames[$pid] = ($pname !== "" ? $pname : $pid);
                            }
                        }
                    }
                    $stmt->close();
                }
            }
        }

        foreach (array(
            array("tableCandidates" => array("ProjectPayments", "project_payments", "projectpayments"), "source" => "Project Payments"),
            array("tableCandidates" => array("ProjectVariationPayments", "project_variation_payments", "projectvariationpayments"), "source" => "Variation Payments")
        ) as $paymentCfg) {
            $tbl = detect_table($conn, $paymentCfg["tableCandidates"]);
            if ($tbl === "") continue;
            $cols = table_columns($conn, $tbl);
            $projectIdCol = first_existing_col($cols, array("ProjectId", "project_id", "projectId", "contract_id", "contractId"));
            $amountCol = first_existing_col($cols, array("Amount", "amount", "total_amount", "totalAmount"));
            $dateCol = first_existing_col($cols, array("Date", "date", "created_at", "createdAt"));
            $descCol = first_existing_col($cols, array("Description", "description", "notes", "Notes"));
            $statusCol = first_existing_col($cols, array("Status", "status"));
            $idCol = first_existing_col($cols, array("Id", "id"));
            if ($projectIdCol === "" || $amountCol === "" || $dateCol === "") continue;

            $placeholders = build_in_clause_placeholders($projectIds);
            $where = array("`" . $projectIdCol . "` IN (" . $placeholders . ")");
            $types = str_repeat("s", count($projectIds));
            $vals = array_values($projectIds);
            append_date_filters($dateCol, $fromDate, $toDate, $where, $types, $vals);

            $parts = array(
                ($idCol !== "" ? "`" . $idCol . "`" : "''") . " AS row_id",
                "`" . $projectIdCol . "` AS row_project_id",
                "`" . $amountCol . "` AS amount",
                "`" . $dateCol . "` AS row_date",
                ($descCol !== "" ? "`" . $descCol . "`" : "''") . " AS row_desc",
                ($statusCol !== "" ? "`" . $statusCol . "`" : "''") . " AS row_status"
            );
            $sql = "SELECT " . implode(", ", $parts) . " FROM `" . $tbl . "` WHERE " . implode(" AND ", $where) . " ORDER BY `" . $dateCol . "` ASC";
            $stmt = $conn->prepare($sql);
            if ($stmt) {
                if ($types !== "") $stmt->bind_param($types, ...$vals);
                if ($stmt->execute()) {
                    $res = $stmt->get_result();
                    if ($res) {
                        while ($row = $res->fetch_assoc()) {
                            $amount = (float)($row["amount"] ?? 0);
                            $pid = trim((string)($row["row_project_id"] ?? ""));
                            $plabel = isset($projectNames[$pid]) ? $projectNames[$pid] : $pid;
                            $desc = trim((string)($row["row_desc"] ?? ""));
                            $descWithProject = ($plabel !== "" ? ("Project " . $plabel . ($desc !== "" ? " - " . $desc : "")) : $desc);
                            push_statement_entry(
                                $entries, $totalDebit, $totalCredit,
                                (string)($row["row_id"] ?? ""),
                                (string)$paymentCfg["source"],
                                (string)($row["row_date"] ?? ""),
                                $descWithProject,
                                (string)($row["row_status"] ?? ""),
                                0,
                                $amount
                            );
                            $invoiceCashReceived += $amount;
                        }
                    }
                }
                $stmt->close();
            }
        }

        $invoiceTable = detect_table($conn, array("invoices", "Invoices"));
        if ($invoiceTable !== "") {
            $cols = table_columns($conn, $invoiceTable);
            $projectIdCol = first_existing_col($cols, array("project_id", "projectId"));
            $amountCol = first_existing_col($cols, array("net_total", "netTotal", "total", "amount"));
            $dateCol = first_existing_col($cols, array("invoice_date", "invoiceDate", "date"));
            $statusCol = first_existing_col($cols, array("status", "Status"));
            $idCol = first_existing_col($cols, array("id", "Id"));
            $invoiceNoCol = first_existing_col($cols, array("invoice_no", "invoiceNo"));
            if ($projectIdCol !== "" && $amountCol !== "" && $dateCol !== "") {
                $placeholders = build_in_clause_placeholders($projectIds);
                $where = array("`" . $projectIdCol . "` IN (" . $placeholders . ")");
                $types = str_repeat("s", count($projectIds));
                $vals = array_values($projectIds);
                append_date_filters($dateCol, $fromDate, $toDate, $where, $types, $vals);

                $parts = array(
                    ($idCol !== "" ? "`" . $idCol . "`" : "''") . " AS row_id",
                    "`" . $projectIdCol . "` AS row_project_id",
                    "`" . $amountCol . "` AS amount",
                    "`" . $dateCol . "` AS row_date",
                    ($invoiceNoCol !== "" ? "`" . $invoiceNoCol . "`" : "''") . " AS row_invoice_no",
                    ($statusCol !== "" ? "`" . $statusCol . "`" : "''") . " AS row_status"
                );
                $sql = "SELECT " . implode(", ", $parts) . " FROM `" . $invoiceTable . "` WHERE " . implode(" AND ", $where) . " ORDER BY `" . $dateCol . "` ASC";
                $stmt = $conn->prepare($sql);
                if ($stmt) {
                    if ($types !== "") $stmt->bind_param($types, ...$vals);
                    if ($stmt->execute()) {
                        $res = $stmt->get_result();
                        if ($res) {
                            while ($row = $res->fetch_assoc()) {
                                $amount = (float)($row["amount"] ?? 0);
                                if ($amount <= 0) continue;
                                $invoiceTotal += $amount;
                                $status = strtolower(trim((string)($row["row_status"] ?? "")));
                                if ($status === "paid" || $status === "cancelled") continue;

                                $pendingInvoices += $amount;
                                $pid = trim((string)($row["row_project_id"] ?? ""));
                                $plabel = isset($projectNames[$pid]) ? $projectNames[$pid] : $pid;
                                $invNo = trim((string)($row["row_invoice_no"] ?? ""));
                                $desc = "Project " . ($plabel !== "" ? $plabel : "-") . " Invoice " . ($invNo !== "" ? $invNo : "-");
                                push_statement_entry(
                                    $entries, $totalDebit, $totalCredit,
                                    (string)($row["row_id"] ?? ""),
                                    "Project Invoices (Pending)",
                                    (string)($row["row_date"] ?? ""),
                                    $desc,
                                    (string)($row["row_status"] ?? "pending"),
                                    $amount,
                                    0
                                );
                            }
                        }
                    }
                    $stmt->close();
                }
            }
        }

        $labourTable = detect_table($conn, array("labour_payments", "LabourPayments", "labourpayments"));
        if ($labourTable !== "") {
            $cols = table_columns($conn, $labourTable);
            $projectIdCol = first_existing_col($cols, array("project_id", "ProjectId", "projectId"));
            $amountCol = first_existing_col($cols, array("total_amount", "TotalAmount", "totalAmount", "amount", "Amount"));
            $dateCol = first_existing_col($cols, array("date", "Date", "created_at", "createdAt"));
            $descCol = first_existing_col($cols, array("description", "Description", "worker_name", "WorkerName", "workerName"));
            $statusCol = first_existing_col($cols, array("status", "Status"));
            $idCol = first_existing_col($cols, array("id", "Id"));
            if ($projectIdCol !== "" && $amountCol !== "" && $dateCol !== "") {
                $placeholders = build_in_clause_placeholders($projectIds);
                $where = array("`" . $projectIdCol . "` IN (" . $placeholders . ")");
                $types = str_repeat("s", count($projectIds));
                $vals = array_values($projectIds);
                append_date_filters($dateCol, $fromDate, $toDate, $where, $types, $vals);
                $parts = array(
                    ($idCol !== "" ? "`" . $idCol . "`" : "''") . " AS row_id",
                    "`" . $amountCol . "` AS amount",
                    "`" . $dateCol . "` AS row_date",
                    ($descCol !== "" ? "`" . $descCol . "`" : "''") . " AS row_desc",
                    ($statusCol !== "" ? "`" . $statusCol . "`" : "''") . " AS row_status"
                );
                $sql = "SELECT " . implode(", ", $parts) . " FROM `" . $labourTable . "` WHERE " . implode(" AND ", $where) . " ORDER BY `" . $dateCol . "` ASC";
                $stmt = $conn->prepare($sql);
                if ($stmt) {
                    if ($types !== "") $stmt->bind_param($types, ...$vals);
                    if ($stmt->execute()) {
                        $res = $stmt->get_result();
                        if ($res) {
                            while ($row = $res->fetch_assoc()) {
                                $amount = (float)($row["amount"] ?? 0);
                                push_statement_entry(
                                    $entries, $totalDebit, $totalCredit,
                                    (string)($row["row_id"] ?? ""),
                                    "labour_payment",
                                    (string)($row["row_date"] ?? ""),
                                    (string)($row["row_desc"] ?? ""),
                                    (string)($row["row_status"] ?? ""),
                                    $amount,
                                    0
                                );
                            }
                        }
                    }
                    $stmt->close();
                }
            }
        }
    }

    // Subcontractor payments linked to this vendor
    $subcontractorIds = array();
    $subTable = detect_table($conn, array("subcontractors", "Subcontractors"));
    if ($subTable !== "") {
        $cols = table_columns($conn, $subTable);
        $idCol = first_existing_col($cols, array("id", "Id"));
        $vendorCol = first_existing_col($cols, array("vendorId", "vendor_id", "VendorId"));
        $companyCol = first_existing_col($cols, array("company", "Company"));
        if ($idCol !== "" && ($vendorCol !== "" || $companyCol !== "")) {
            $where = array();
            $types = "";
            $vals = array();
            if ($vendorCol !== "") {
                $where[] = "`" . $vendorCol . "` = ?";
                $types .= "s";
                $vals[] = $vendorId;
            }
            if ($companyCol !== "" && $vendorName !== "") {
                $where[] = "`" . $companyCol . "` = ?";
                $types .= "s";
                $vals[] = $vendorName;
            }
            if (count($where) > 0) {
                $sql = "SELECT `" . $idCol . "` AS sid FROM `" . $subTable . "` WHERE (" . implode(" OR ", $where) . ")";
                $stmt = $conn->prepare($sql);
                if ($stmt) {
                    if ($types !== "") $stmt->bind_param($types, ...$vals);
                    if ($stmt->execute()) {
                        $res = $stmt->get_result();
                        if ($res) {
                            while ($row = $res->fetch_assoc()) {
                                $sid = trim((string)($row["sid"] ?? ""));
                                if ($sid !== "") $subcontractorIds[$sid] = true;
                            }
                        }
                    }
                    $stmt->close();
                }
            }
        }
    }

    if (count($subcontractorIds) > 0) {
        $payTable = detect_table($conn, array("subcontractor_payments", "SubcontractorPayments"));
        if ($payTable !== "") {
            $cols = table_columns($conn, $payTable);
            $subIdCol = first_existing_col($cols, array("subcontractor_id", "subcontractorId"));
            $amountCol = first_existing_col($cols, array("amount", "Amount", "total_amount", "totalAmount"));
            $dateCol = first_existing_col($cols, array("date", "Date", "created_at", "createdAt"));
            $descCol = first_existing_col($cols, array("description", "Description", "notes", "Notes"));
            $statusCol = first_existing_col($cols, array("status", "Status"));
            $idCol = first_existing_col($cols, array("id", "Id"));
            if ($subIdCol !== "" && $amountCol !== "" && $dateCol !== "") {
                $subIds = array_values(array_keys($subcontractorIds));
                $placeholders = build_in_clause_placeholders($subIds);
                $where = array("`" . $subIdCol . "` IN (" . $placeholders . ")");
                $types = str_repeat("s", count($subIds));
                $vals = array_values($subIds);
                append_date_filters($dateCol, $fromDate, $toDate, $where, $types, $vals);

                $parts = array(
                    ($idCol !== "" ? "`" . $idCol . "`" : "''") . " AS row_id",
                    "`" . $amountCol . "` AS amount",
                    "`" . $dateCol . "` AS row_date",
                    ($descCol !== "" ? "`" . $descCol . "`" : "''") . " AS row_desc",
                    ($statusCol !== "" ? "`" . $statusCol . "`" : "''") . " AS row_status"
                );
                $sql = "SELECT " . implode(", ", $parts) . " FROM `" . $payTable . "` WHERE " . implode(" AND ", $where) . " ORDER BY `" . $dateCol . "` ASC";
                $stmt = $conn->prepare($sql);
                if ($stmt) {
                    if ($types !== "") $stmt->bind_param($types, ...$vals);
                    if ($stmt->execute()) {
                        $res = $stmt->get_result();
                        if ($res) {
                            while ($row = $res->fetch_assoc()) {
                                $amount = (float)($row["amount"] ?? 0);
                                push_statement_entry(
                                    $entries, $totalDebit, $totalCredit,
                                    (string)($row["row_id"] ?? ""),
                                    "subcontractor_payment",
                                    (string)($row["row_date"] ?? ""),
                                    (string)($row["row_desc"] ?? ""),
                                    (string)($row["row_status"] ?? ""),
                                    $amount,
                                    0
                                );
                            }
                        }
                    }
                    $stmt->close();
                }
            }
        }
    }

    usort($entries, function ($a, $b) {
        $ta = strtotime((string)($a["date"] ?? ""));
        $tb = strtotime((string)($b["date"] ?? ""));
        if ($ta === $tb) return strcmp((string)($a["id"] ?? ""), (string)($b["id"] ?? ""));
        return ($ta <=> $tb);
    });

    $runningBalance = 0.0;
    foreach ($entries as &$entry) {
        $runningBalance += (float)($entry["debit"] ?? 0) - (float)($entry["credit"] ?? 0);
        $entry["runningBalance"] = round($runningBalance, 2);
    }
    unset($entry);

    $sourceTotals = array();
    foreach ($entries as $entry) {
        $src = (string)($entry["source"] ?? "other");
        if (!isset($sourceTotals[$src])) {
            $sourceTotals[$src] = array("debit" => 0.0, "credit" => 0.0, "count" => 0);
        }
        $sourceTotals[$src]["debit"] += (float)($entry["debit"] ?? 0);
        $sourceTotals[$src]["credit"] += (float)($entry["credit"] ?? 0);
        $sourceTotals[$src]["count"] += 1;
    }
    foreach ($sourceTotals as $k => $v) {
        $sourceTotals[$k]["debit"] = round((float)$v["debit"], 2);
        $sourceTotals[$k]["credit"] = round((float)$v["credit"], 2);
    }

    return array(
        "entries" => $entries,
        "totals" => array(
            "debit" => round($totalDebit, 2),
            "credit" => round($totalCredit, 2),
            "balance" => round($totalDebit - $totalCredit, 2)
        ),
        "summary" => array(
            "invoices" => array(
                "invoiced" => round($invoiceTotal, 2),
                "cashReceived" => round($invoiceCashReceived, 2),
                "pending" => round($pendingInvoices, 2),
                "balance" => round($pendingInvoices, 2)
            ),
            "sources" => $sourceTotals
        )
    );
}

function fetch_vendor_by_id($conn, $table, $idCol, $id) {
    $stmt = $conn->prepare("SELECT * FROM `" . $table . "` WHERE `" . $idCol . "`=? LIMIT 1");
    if (!$stmt) return null;
    $stmt->bind_param("s", $id);
    if (!$stmt->execute()) return null;
    $res = $stmt->get_result();
    return $res ? $res->fetch_assoc() : null;
}

if ($method === "OPTIONS") {
    http_response_code(200);
    exit;
}

$table = detect_vendor_table($conn);
if ($table === "") json_response(array("error" => "vendors table not found"), 500);

$cols = table_columns($conn, $table);
$idCol = isset($cols["id"]) ? "id" : (isset($cols["Id"]) ? "Id" : "");
if ($idCol === "") json_response(array("error" => "Vendor primary key column missing"), 500);

if ($method === "GET") {
    $wantsStatement = (
        isset($_GET["statement"]) ||
        (isset($_GET["mode"]) && strtolower((string)$_GET["mode"]) === "statement") ||
        isset($_GET["from"]) || isset($_GET["to"]) ||
        isset($_GET["fromDate"]) || isset($_GET["toDate"]) ||
        isset($_GET["startDate"]) || isset($_GET["endDate"]) ||
        isset($_GET["date_from"]) || isset($_GET["date_to"])
    );

    if (isset($_GET["id"]) && trim((string)$_GET["id"]) !== "") {
        $id = trim((string)$_GET["id"]);
        $row = fetch_vendor_by_id($conn, $table, $idCol, $id);
        if (!$row) json_response(array("error" => "Vendor not found"), 404);

        if ($wantsStatement) {
            $fromDate = normalize_date_param(pick($_GET, array("from", "fromDate", "startDate", "date_from"), ""));
            $toDate = normalize_date_param(pick($_GET, array("to", "toDate", "endDate", "date_to"), ""));
            if ($fromDate !== "" && $toDate !== "" && strcmp($fromDate, $toDate) > 0) {
                $tmp = $fromDate;
                $fromDate = $toDate;
                $toDate = $tmp;
            }
            $statement = fetch_vendor_statement($conn, $row, $id, $fromDate, $toDate);
            json_response(array(
                "vendor" => $row,
                "period" => array(
                    "from" => $fromDate,
                    "to" => $toDate
                ),
                "statement" => $statement
            ));
        }

        json_response($row);
    }

    $order = isset($cols["created_at"]) ? "`created_at` DESC" : "`" . $idCol . "` DESC";
    $res = $conn->query("SELECT * FROM `" . $table . "` ORDER BY " . $order);
    if (!$res) json_response(array("error" => "Query failed", "db_error" => $conn->error), 500);
    json_response($res->fetch_all(MYSQLI_ASSOC));
}

if ($method === "POST" || $method === "PUT") {
    if (!is_array($data)) json_response(array("error" => "Invalid JSON"), 400);

    $id = trim((string)pick($data, array("id", "Id"), ""));
    if ($id === "") $id = (string)round(microtime(true) * 1000);

    $payload = array();
    if (isset($cols[$idCol])) $payload[$idCol] = $id;
    if (isset($cols["company"])) $payload["company"] = (string)pick($data, array("company", "Company"), "");
    if (isset($cols["Company"])) $payload["Company"] = (string)pick($data, array("company", "Company"), "");
    if (isset($cols["name"])) $payload["name"] = (string)pick($data, array("name", "Name"), "");
    if (isset($cols["Name"])) $payload["Name"] = (string)pick($data, array("name", "Name"), "");
    if (isset($cols["commercial_registration"])) $payload["commercial_registration"] = (string)pick($data, array("commercialRegistration", "commercial_registration", "CommercialRegistration"), "");
    if (isset($cols["CommercialRegistration"])) $payload["CommercialRegistration"] = (string)pick($data, array("commercialRegistration", "commercial_registration", "CommercialRegistration"), "");
    if (isset($cols["vat_number"])) $payload["vat_number"] = (string)pick($data, array("vatNumber", "vat_number", "VATNumber"), "");
    if (isset($cols["VATNumber"])) $payload["VATNumber"] = (string)pick($data, array("vatNumber", "vat_number", "VATNumber"), "");
    if (isset($cols["address"])) $payload["address"] = (string)pick($data, array("address", "Address"), "");
    if (isset($cols["Address"])) $payload["Address"] = (string)pick($data, array("address", "Address"), "");
    if (isset($cols["contactPerson"])) $payload["contactPerson"] = (string)pick($data, array("contactPerson", "ContactPerson"), "");
    if (isset($cols["ContactPerson"])) $payload["ContactPerson"] = (string)pick($data, array("contactPerson", "ContactPerson"), "");
    if (isset($cols["email"])) $payload["email"] = (string)pick($data, array("email", "Email"), "");
    if (isset($cols["Email"])) $payload["Email"] = (string)pick($data, array("email", "Email"), "");
    if (isset($cols["phone"])) $payload["phone"] = (string)pick($data, array("phone", "Phone"), "");
    if (isset($cols["Phone"])) $payload["Phone"] = (string)pick($data, array("phone", "Phone"), "");
    if (isset($cols["type"])) $payload["type"] = (string)pick($data, array("type", "Type"), "supplier");
    if (isset($cols["Type"])) $payload["Type"] = (string)pick($data, array("type", "Type"), "supplier");
    if (isset($cols["status"])) $payload["status"] = (string)pick($data, array("status", "Status"), "active");
    if (isset($cols["Status"])) $payload["Status"] = (string)pick($data, array("status", "Status"), "active");

    $existing = fetch_vendor_by_id($conn, $table, $idCol, $id);
    if ($existing) {
        $sets = array();
        $vals = array();
        foreach ($payload as $k => $v) {
            if ($k === $idCol) continue;
            $sets[] = "`" . $k . "`=?";
            $vals[] = (string)$v;
        }
        if (count($sets) === 0) json_response(array("success" => true, "id" => $id));
        $vals[] = $id;
        $types = str_repeat("s", count($vals));
        $sql = "UPDATE `" . $table . "` SET " . implode(",", $sets) . " WHERE `" . $idCol . "`=?";
        $stmt = $conn->prepare($sql);
        if (!$stmt) json_response(array("error" => "Prepare failed", "db_error" => $conn->error), 500);
        $stmt->bind_param($types, ...$vals);
        if (!$stmt->execute()) json_response(array("error" => "Execute failed", "db_error" => $stmt->error), 500);
        json_response(array("success" => true, "id" => $id, "mode" => "updated"));
    } else {
        $keys = array_keys($payload);
        $marks = array_fill(0, count($keys), "?");
        $vals = array_values($payload);
        $types = str_repeat("s", count($vals));
        $sql = "INSERT INTO `" . $table . "` (`" . implode("`,`", $keys) . "`) VALUES (" . implode(",", $marks) . ")";
        $stmt = $conn->prepare($sql);
        if (!$stmt) json_response(array("error" => "Prepare failed", "db_error" => $conn->error), 500);
        $stmt->bind_param($types, ...$vals);
        if (!$stmt->execute()) json_response(array("error" => "Execute failed", "db_error" => $stmt->error), 500);
        json_response(array("success" => true, "id" => $id, "mode" => "inserted"));
    }
}

if ($method === "DELETE") {
    $id = trim((string)($_GET["id"] ?? pick($data, array("id", "Id"), "")));
    if ($id === "") json_response(array("error" => "id required"), 400);
    $stmt = $conn->prepare("DELETE FROM `" . $table . "` WHERE `" . $idCol . "`=?");
    if (!$stmt) json_response(array("error" => "Prepare failed", "db_error" => $conn->error), 500);
    $stmt->bind_param("s", $id);
    if (!$stmt->execute()) json_response(array("error" => "Execute failed", "db_error" => $stmt->error), 500);
    json_response(array("success" => true));
}

json_response(array("error" => "Unsupported method"), 405);
?>
