import React, { useEffect, useMemo, useState } from 'react';
import { Building2, CheckCircle2, Hash, Layout, Plus, Printer, Trash2 } from 'lucide-react';
import { useAppContext } from '../contexts/AppContext';
import { RiyalSymbol } from '../components/Currency';

interface PurchaseOrdersProps {
  isDarkMode?: boolean;
}

interface PurchaseOrderItem {
  id: string;
  code: string;
  description: string;
  uom: string;
  quantity: number;
  unitPrice: number;
  vatRate: number;
}

interface PurchaseOrderData {
  id?: string;
  projectId: string;
  orderNo: string;
  orderDate: string;
  orderType: 'project' | 'amc';
  supplierId: string;
  supplierName: string;
  supplierAddress: string;
  supplierVat: string;
  supplierCr: string;
  contactPerson: string;
  expectedDeliveryDate: string;
  paymentTerm: string;
  deliveryLocation: string;
  referenceNo: string;
  notes: string;
  items: PurchaseOrderItem[];
  status: 'draft' | 'issued' | 'delivered' | 'cancelled';
}

interface StoredPurchaseOrder extends PurchaseOrderData {
  id: string;
  subtotal: number;
  vatTotal: number;
  netTotal: number;
  tenantId?: string;
  createdAt?: string;
  updatedAt?: string;
}

const RAW_API = (import.meta.env as any).VITE_API_URL || 'https://a90.in/qse/accounts/api';
const API = String(RAW_API).replace(/\/+$/, '');
const API_CANDIDATES = (() => {
  const list: string[] = [];
  const add = (v?: string) => {
    const x = String(v || '').replace(/\/+$/, '');
    if (!x) return;
    if (!list.includes(x)) list.push(x);
  };
  add(API);
  try {
    if (/^https?:\/\//i.test(API)) {
      const origin = new URL(API).origin;
      add(`${origin}/qse/accounts/api`);
    }
  } catch {}
  add('/qse/accounts/api');
  return list;
})();

const COMPANY_DETAILS = {
  name: 'Quick Safety Est.',
  type: 'A Limited Liability Company',
  vatNumber: '314558501500003',
  crNo: '7053350497',
  address: '7854 Al Fawwaz St, Irqah Dist, Riyadh, Kingdom of Saudi Arabia',
  email: 'info@bluearrowglobal.com',
  website: 'www.bluearrowglobal.com'
};

function formatAmount(value: number) {
  return value.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
}

function getStatusMeta(status: PurchaseOrderData['status']) {
  switch (status) {
    case 'issued':
      return {
        label: 'Generated',
        classes: 'bg-blue-100 text-blue-700'
      };
    case 'delivered':
      return {
        label: 'Delivered',
        classes: 'bg-emerald-100 text-emerald-700'
      };
    case 'cancelled':
      return {
        label: 'Cancelled',
        classes: 'bg-rose-100 text-rose-700'
      };
    case 'draft':
    default:
      return {
        label: 'Draft',
        classes: 'bg-slate-100 text-slate-700'
      };
  }
}

function getPurchaseOrderPrefix(dateStr: string) {
  const d = dateStr ? new Date(dateStr) : new Date();
  if (Number.isNaN(d.getTime())) return 'PO-0000';
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yy = String(d.getFullYear()).slice(-2);
  return `PO-${mm}${yy}`;
}

function nextPurchaseOrderSequence(savedOrders: StoredPurchaseOrder[], prefix: string) {
  let maxSeq = 0;
  const prefixWithDash = `${prefix}-`;
  for (const order of savedOrders) {
    const no = String(order.orderNo || '');
    if (!no.startsWith(prefixWithDash)) continue;
    const tail = no.slice(prefixWithDash.length);
    const num = Number.parseInt(tail, 10);
    if (Number.isFinite(num) && num > maxSeq) maxSeq = num;
  }
  return String(Math.max(maxSeq + 1, 501)).padStart(4, '0');
}

function createDefaultOrder(): PurchaseOrderData {
  return {
    projectId: '',
    orderNo: '',
    orderDate: new Date().toISOString().split('T')[0],
    orderType: 'project',
    supplierId: '',
    supplierName: '',
    supplierAddress: '',
    supplierVat: '',
    supplierCr: '',
    contactPerson: '',
    expectedDeliveryDate: '',
    paymentTerm: '30 Days',
    deliveryLocation: '',
    referenceNo: '',
    notes: '',
    items: [
      {
        id: '1',
        code: 'MAT-01',
        description: 'Supply of construction materials',
        uom: 'Nos',
        quantity: 1,
        unitPrice: 0,
        vatRate: 15
      }
    ],
    status: 'draft'
  };
}

const PurchaseOrders: React.FC<PurchaseOrdersProps> = () => {
  const { projects, amcContracts, vendors } = useAppContext();
  const [purchaseOrder, setPurchaseOrder] = useState<PurchaseOrderData>(createDefaultOrder);
  const [savedOrders, setSavedOrders] = useState<StoredPurchaseOrder[]>([]);
  const [reviewQuery, setReviewQuery] = useState('');
  const lastAutoOrderNoRef = React.useRef('');

  const loadSavedOrders = async () => {
    for (const base of API_CANDIDATES) {
      try {
        const res = await fetch(`${base}/purchase_orders.php`);
        const raw = await res.text().catch(() => '');
        const ct = String(res.headers.get('content-type') || '').toLowerCase();
        const looksHtml = ct.includes('text/html') || /^\s*<!doctype html/i.test(raw) || /^\s*<html/i.test(raw);
        if (!res.ok || looksHtml) continue;
        const rows: StoredPurchaseOrder[] = raw ? JSON.parse(raw) : [];
        setSavedOrders(Array.isArray(rows) ? rows : []);
        return;
      } catch {
        // try next endpoint
      }
    }
    setSavedOrders([]);
  };

  useEffect(() => {
    void loadSavedOrders();
  }, []);

  useEffect(() => {
    const prefix = getPurchaseOrderPrefix(purchaseOrder.orderDate);
    const nextSeq = nextPurchaseOrderSequence(savedOrders, prefix);
    const nextNo = `${prefix}-${nextSeq}`;
    const current = String(purchaseOrder.orderNo || '');
    if (!current || current === lastAutoOrderNoRef.current) {
      lastAutoOrderNoRef.current = nextNo;
      setPurchaseOrder((prev) => ({ ...prev, orderNo: nextNo }));
    }
  }, [purchaseOrder.orderDate, savedOrders]);

  const selectedProject = purchaseOrder.orderType === 'project'
    ? projects.find((p) => String(p.id) === String(purchaseOrder.projectId))
    : null;
  const selectedAmc = purchaseOrder.orderType === 'amc'
    ? amcContracts.find((a) => String(a.id) === String(purchaseOrder.projectId))
    : null;

  const selectedReference = purchaseOrder.orderType === 'project'
    ? String(selectedProject?.id || purchaseOrder.projectId || '---')
    : String(selectedAmc?.contractNumber || selectedAmc?.id || purchaseOrder.projectId || '---');

  useEffect(() => {
    const supplier = vendors.find((v) => String(v.id) === String(purchaseOrder.supplierId));
    if (!supplier) return;
    setPurchaseOrder((prev) => ({
      ...prev,
      supplierName: String(supplier.company || prev.supplierName || ''),
      supplierAddress: String(supplier.address || prev.supplierAddress || ''),
      supplierVat: String(supplier.vatNumber || prev.supplierVat || ''),
      supplierCr: String((supplier as any).commercialRegistration || prev.supplierCr || ''),
      contactPerson: String((supplier as any).contactPerson || prev.contactPerson || '')
    }));
  }, [purchaseOrder.supplierId, vendors]);

  useEffect(() => {
    if (purchaseOrder.projectId) return;
    setPurchaseOrder((prev) => ({
      ...prev,
      deliveryLocation: prev.deliveryLocation || COMPANY_DETAILS.address
    }));
  }, [purchaseOrder.projectId]);

  const totals = useMemo(() => {
    const subtotal = purchaseOrder.items.reduce((sum, item) => sum + (item.quantity * item.unitPrice), 0);
    const vatTotal = purchaseOrder.items.reduce((sum, item) => sum + (item.quantity * item.unitPrice * item.vatRate / 100), 0);
    const netTotal = subtotal + vatTotal;
    return { subtotal, vatTotal, netTotal };
  }, [purchaseOrder.items]);

  const filteredSavedOrders = useMemo(() => {
    const q = reviewQuery.trim().toLowerCase();
    if (!q) return savedOrders;
    return savedOrders.filter((order) =>
      String(order.orderNo || '').toLowerCase().includes(q) ||
      String(order.supplierName || '').toLowerCase().includes(q) ||
      String(order.projectId || '').toLowerCase().includes(q) ||
      String(order.status || '').toLowerCase().includes(q)
    );
  }, [reviewQuery, savedOrders]);

  const addItem = () => {
    setPurchaseOrder((prev) => ({
      ...prev,
      items: [
        ...prev.items,
        {
          id: Date.now().toString(),
          code: '',
          description: '',
          uom: 'Nos',
          quantity: 1,
          unitPrice: 0,
          vatRate: 15
        }
      ]
    }));
  };

  const removeItem = (id: string) => {
    setPurchaseOrder((prev) => ({
      ...prev,
      items: prev.items.filter((item) => item.id !== id)
    }));
  };

  const updateItem = (id: string, field: keyof PurchaseOrderItem, value: string | number) => {
    setPurchaseOrder((prev) => ({
      ...prev,
      items: prev.items.map((item) => (item.id === id ? { ...item, [field]: value } : item))
    }));
  };

  const saveOrder = async (
    status: PurchaseOrderData['status'] = 'draft',
    sourceOrder: PurchaseOrderData = purchaseOrder
  ) => {
    const computedTotals = {
      subtotal: sourceOrder.items.reduce((sum, item) => sum + (item.quantity * item.unitPrice), 0),
      vatTotal: sourceOrder.items.reduce((sum, item) => sum + (item.quantity * item.unitPrice * item.vatRate / 100), 0)
    };
    const payload: StoredPurchaseOrder = {
      ...sourceOrder,
      status,
      id: sourceOrder.id || sourceOrder.orderNo || Date.now().toString(),
      subtotal: computedTotals.subtotal,
      vatTotal: computedTotals.vatTotal,
      netTotal: computedTotals.subtotal + computedTotals.vatTotal
    };

    let lastErr = '';
    for (const base of API_CANDIDATES) {
      try {
        const res = await fetch(`${base}/purchase_orders.php`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        const raw = await res.text().catch(() => '');
        if (!res.ok) {
          lastErr = raw || `HTTP ${res.status}`;
          continue;
        }
        await loadSavedOrders();
        setPurchaseOrder((prev) => ({ ...prev, ...sourceOrder, status, id: payload.id }));
        return;
      } catch (e: any) {
        lastErr = e?.message || String(e);
      }
    }
    throw new Error(lastErr || 'Failed to save purchase order');
  };

  const loadOrderForReview = (order: StoredPurchaseOrder) => {
    lastAutoOrderNoRef.current = '';
    setPurchaseOrder({
      ...order,
      items: Array.isArray(order.items) && order.items.length > 0 ? order.items : createDefaultOrder().items
    });
  };

  const deleteOrder = async (id: string) => {
    if (!window.confirm('Delete this purchase order? This cannot be undone.')) return;
    let lastErr = '';
    for (const base of API_CANDIDATES) {
      try {
        const res = await fetch(`${base}/purchase_orders.php?id=${encodeURIComponent(String(id))}`, {
          method: 'DELETE'
        });
        const raw = await res.text().catch(() => '');
        if (!res.ok) {
          lastErr = raw || `HTTP ${res.status}`;
          continue;
        }
        await loadSavedOrders();
        return;
      } catch (e: any) {
        lastErr = e?.message || String(e);
      }
    }
    window.alert(lastErr || 'Failed to delete purchase order');
  };

  const handleGenerate = async () => {
    try {
      await saveOrder(purchaseOrder.status === 'delivered' ? 'delivered' : 'issued');
      if (window.electronAPI?.printPage) {
        await window.electronAPI.printPage();
        return;
      }
      window.print();
    } catch (e: any) {
      window.alert(e?.message || String(e));
    }
  };

  const handleConfirmDelivery = async (order?: StoredPurchaseOrder) => {
    const target = order || purchaseOrder;
    if (!target.id && !target.orderNo) {
      window.alert('Please save or generate the purchase order first.');
      return;
    }
    if (!window.confirm(`Confirm delivery for purchase order ${target.orderNo || target.id}?`)) return;

    const previousOrder = purchaseOrder;
    const nextOrder = {
      ...target,
      id: target.id || target.orderNo,
      status: 'delivered' as const
    };

    try {
      setPurchaseOrder(nextOrder);
      await saveOrder('delivered', nextOrder);
      if (order) {
        loadOrderForReview({
          ...order,
          status: 'delivered'
        });
      }
    } catch (e: any) {
      setPurchaseOrder(previousOrder);
      window.alert(e?.message || String(e));
    }
  };

  const handlePrint = async () => {
    if (window.electronAPI?.printPage) {
      await window.electronAPI.printPage();
      return;
    }
    window.print();
  };

  const handleNew = () => {
    lastAutoOrderNoRef.current = '';
    setPurchaseOrder(createDefaultOrder());
  };

  const currentStatusMeta = getStatusMeta(purchaseOrder.status);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans selection:bg-blue-100">
      <header className="sticky top-0 z-50 bg-white/80 backdrop-blur-md border-b border-slate-200 px-6 py-3 print:hidden">
        <div className="max-w-[1400px] mx-auto flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 bg-blue-600 rounded-lg flex items-center justify-center text-white shadow-lg shadow-blue-200">
              <Layout size={20} />
            </div>
            <div>
              <h1 className="font-bold text-sm tracking-tight">Purchase Order Designer</h1>
              <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest">Prepared Like Invoice Workflow</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={handleNew}
              className="px-4 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-sm font-bold transition-all"
            >
              New
            </button>
              <button
                onClick={() => { void saveOrder('draft'); }}
                className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-sm font-bold transition-all"
              >
                Save Draft
            </button>
            <button
              onClick={handleGenerate}
              className="flex items-center gap-2 px-4 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-bold transition-all"
            >
              <Printer size={16} />
              <span>Generate</span>
            </button>
            {purchaseOrder.status === 'issued' && (
              <button
                onClick={() => { void handleConfirmDelivery(); }}
                className="flex items-center gap-2 px-4 py-1.5 bg-amber-500 hover:bg-amber-600 text-white rounded-lg text-sm font-bold transition-all"
              >
                <CheckCircle2 size={16} />
                <span>Confirm Delivery</span>
              </button>
            )}
            <button
              onClick={() => {
                void (async () => {
                  try {
                    await saveOrder(purchaseOrder.status);
                    await handlePrint();
                  } catch (e: any) {
                    window.alert(e?.message || String(e));
                  }
                })();
              }}
              className="flex items-center gap-2 px-4 py-1.5 bg-slate-700 hover:bg-slate-800 text-white rounded-lg text-sm font-bold transition-all"
            >
              <Printer size={16} />
              <span>Print</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-[1400px] mx-auto p-6 grid grid-cols-1 lg:grid-cols-12 gap-5">
        <aside className="lg:col-span-4 space-y-4 print:hidden">
          <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-[11px] font-bold text-slate-500 uppercase tracking-widest">Saved Purchase Orders</p>
              <button
                onClick={() => {
                  void loadSavedOrders();
                }}
                className="px-2 py-1 text-[10px] font-semibold bg-slate-100 hover:bg-slate-200 rounded"
              >
                Refresh
              </button>
            </div>
            <input
              type="text"
              value={reviewQuery}
              onChange={(e) => setReviewQuery(e.target.value)}
              placeholder="Search order no, supplier, ref..."
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-400"
            />
            <div className="max-h-48 overflow-y-auto space-y-2">
              {filteredSavedOrders.length > 0 ? filteredSavedOrders.map((order) => (
                <div
                  key={order.id}
                  className="rounded-lg border border-slate-200 p-3 hover:border-blue-300 hover:bg-slate-50 transition-colors"
                >
                  <div className="flex items-start justify-between gap-2">
                    <button
                      onClick={() => loadOrderForReview(order)}
                      className="text-left flex-1"
                    >
                      <div className="font-bold text-sm text-slate-800">{order.orderNo}</div>
                      <div className="text-xs text-slate-500">{order.supplierName || 'No supplier selected'}</div>
                      <div className="mt-1 flex flex-wrap items-center gap-2">
                        <span className="text-[11px] text-slate-400">{order.orderDate}</span>
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${getStatusMeta(order.status).classes}`}>
                          {getStatusMeta(order.status).label}
                        </span>
                      </div>
                    </button>
                    <div className="flex items-center gap-2">
                      {order.status === 'issued' && (
                        <button
                          onClick={() => { void handleConfirmDelivery(order); }}
                          className="text-amber-600 hover:text-amber-700"
                          title="Confirm delivery"
                        >
                          <CheckCircle2 size={14} />
                        </button>
                      )}
                      <button onClick={() => { void deleteOrder(order.id); }} className="text-rose-500 hover:text-rose-700">
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                </div>
              )) : (
                <div className="text-sm text-slate-400 text-center py-6">No saved purchase orders</div>
              )}
            </div>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm space-y-4">
            <div className="flex items-center gap-2 text-slate-400 font-bold uppercase text-[10px] tracking-widest">
              <Building2 size={12} />
              <span>Document Setup</span>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase">Order Type</label>
                <select
                  value={purchaseOrder.orderType}
                  onChange={(e) => setPurchaseOrder((prev) => ({ ...prev, orderType: e.target.value as 'project' | 'amc', projectId: '' }))}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-400"
                >
                  <option value="project">Project</option>
                  <option value="amc">AMC</option>
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase">Order Date</label>
                <input
                  type="date"
                  value={purchaseOrder.orderDate}
                  onChange={(e) => setPurchaseOrder((prev) => ({ ...prev, orderDate: e.target.value }))}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-400"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-bold text-slate-400 uppercase">
                {purchaseOrder.orderType === 'project' ? 'Project' : 'AMC'}
              </label>
              <select
                value={purchaseOrder.projectId}
                onChange={(e) => setPurchaseOrder((prev) => ({ ...prev, projectId: e.target.value }))}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-400"
              >
                <option value="">Select reference</option>
                {(purchaseOrder.orderType === 'project' ? projects : amcContracts).map((item: any) => (
                  <option key={item.id} value={item.id}>
                    {purchaseOrder.orderType === 'project'
                      ? `${item.id} - ${item.name || 'Project'}`
                      : `${item.contractNumber || item.id} - ${item.name || item.title || 'AMC Contract'}`}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-bold text-slate-400 uppercase">Supplier</label>
              <select
                value={purchaseOrder.supplierId}
                onChange={(e) => setPurchaseOrder((prev) => ({ ...prev, supplierId: e.target.value }))}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-400"
              >
                <option value="">Select supplier</option>
                {vendors.map((vendor: any) => (
                  <option key={vendor.id} value={vendor.id}>
                    {vendor.company || vendor.name || `Vendor ${vendor.id}`}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <Field
                label="Reference No."
                value={purchaseOrder.referenceNo}
                onChange={(value) => setPurchaseOrder((prev) => ({ ...prev, referenceNo: value }))}
              />
              <Field
                label="Payment Term"
                value={purchaseOrder.paymentTerm}
                onChange={(value) => setPurchaseOrder((prev) => ({ ...prev, paymentTerm: value }))}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <Field
                label="Expected Delivery"
                type="date"
                value={purchaseOrder.expectedDeliveryDate}
                onChange={(value) => setPurchaseOrder((prev) => ({ ...prev, expectedDeliveryDate: value }))}
              />
              <Field
                label="Contact Person"
                value={purchaseOrder.contactPerson}
                onChange={(value) => setPurchaseOrder((prev) => ({ ...prev, contactPerson: value }))}
              />
            </div>

            <Field
              label="Delivery Location"
              value={purchaseOrder.deliveryLocation}
              onChange={(value) => setPurchaseOrder((prev) => ({ ...prev, deliveryLocation: value }))}
            />

            <div className="space-y-1">
              <label className="text-[10px] font-bold text-slate-400 uppercase">Notes</label>
              <textarea
                value={purchaseOrder.notes}
                onChange={(e) => setPurchaseOrder((prev) => ({ ...prev, notes: e.target.value }))}
                rows={3}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-400"
                placeholder="Special instructions, delivery note, scope remarks..."
              />
            </div>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-slate-400 font-bold uppercase text-[10px] tracking-widest">
                <Hash size={12} />
                <span>Order Items</span>
              </div>
              <button
                onClick={addItem}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-blue-600 text-white rounded-lg text-xs font-bold"
              >
                <Plus size={12} />
                Add Item
              </button>
            </div>

            <div className="space-y-3 max-h-80 overflow-y-auto pr-1">
              {purchaseOrder.items.map((item) => (
                <div key={item.id} className="rounded-xl border border-slate-200 p-3 space-y-2">
                  <div className="flex justify-between items-center">
                    <div className="text-[10px] font-bold text-slate-400 uppercase">Line Item</div>
                    <button onClick={() => removeItem(item.id)} className="text-rose-500 hover:text-rose-700">
                      <Trash2 size={14} />
                    </button>
                  </div>

                  <Field
                    label="Description"
                    value={item.description}
                    onChange={(value) => updateItem(item.id, 'description', value)}
                  />

                  <div className="grid grid-cols-2 gap-2">
                    <Field label="Item Code" value={item.code} onChange={(value) => updateItem(item.id, 'code', value)} />
                    <Field label="UOM" value={item.uom} onChange={(value) => updateItem(item.id, 'uom', value)} />
                  </div>

                  <div className="grid grid-cols-4 gap-2">
                    <Field label="Qty" type="number" value={String(item.quantity)} onChange={(value) => updateItem(item.id, 'quantity', Number.parseFloat(value) || 0)} />
                    <Field label="Price" type="number" value={String(item.unitPrice)} onChange={(value) => updateItem(item.id, 'unitPrice', Number.parseFloat(value) || 0)} />
                    <Field label="VAT %" type="number" value={String(item.vatRate)} onChange={(value) => updateItem(item.id, 'vatRate', Number.parseFloat(value) || 0)} />
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-slate-400 uppercase">Line Total</label>
                      <div className="rounded-lg border border-slate-200 px-3 py-2 text-xs bg-slate-50">
                        {formatAmount(item.quantity * item.unitPrice)}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </aside>

        <section className="lg:col-span-8 purchase-order-print-area">
          <div className="bg-white shadow-2xl min-h-[1100px] print:min-h-0 p-7 md:p-10 flex flex-col print:shadow-none print:p-0 print:m-0">
            <div className="flex justify-between items-start mb-8 gap-6">
              <div className="w-1/3 text-[10px] leading-relaxed text-slate-600">
                <p className="font-bold text-slate-900">{COMPANY_DETAILS.name}</p>
                <p>{COMPANY_DETAILS.type}</p>
                <p>C.R. No. {COMPANY_DETAILS.crNo}</p>
                <p>VAT No. {COMPANY_DETAILS.vatNumber}</p>
                <p>{COMPANY_DETAILS.address}</p>
              </div>
              <div className="w-1/3 flex flex-col items-center">
                <div className="w-32 h-32 bg-white rounded-2xl border border-slate-200 flex items-center justify-center shadow-xl mb-1 overflow-hidden">
                  <img
                    src="/images/BA Logo bg.png"
                    alt="Quick Safety Logo"
                    className="w-28 h-28 object-contain"
                    loading="eager"
                    onError={(e) => {
                      (e.currentTarget as HTMLImageElement).src = '/images/BA.png';
                    }}
                  />
                </div>
                <div className="text-[10px] text-slate-500 font-bold uppercase tracking-[0.2em] mt-2">Official Purchase Order</div>
              </div>

              <div className="w-1/3 text-right text-[10px] leading-relaxed text-slate-600">
                <p className="font-bold text-slate-900">Supplier</p>
                <p>{purchaseOrder.supplierName || '---'}</p>
                <p>{purchaseOrder.supplierAddress || '---'}</p>
                <p>VAT: {purchaseOrder.supplierVat || '---'}</p>
                <p>CR: {purchaseOrder.supplierCr || '---'}</p>
                <p>Contact: {purchaseOrder.contactPerson || '---'}</p>
              </div>
            </div>

            <div className="text-center mb-6">
              <h1 className="text-2xl font-black uppercase tracking-widest border-y border-slate-900 py-2 inline-block px-12">
                Purchase Order
              </h1>
              <div className="mt-2 text-[10px] font-bold text-slate-500">
                Please supply the following items/services as per the terms below.
              </div>
            </div>

            <div className="grid grid-cols-2 gap-x-8 gap-y-2 mb-7 border-b border-slate-100 pb-6">
              <div className="space-y-1">
                <InfoRow label="Purchase Order No." value={purchaseOrder.orderNo} highlight />
                <InfoRow label="Reference" value={selectedReference} />
                <InfoRow label="Reference No." value={purchaseOrder.referenceNo} />
                <InfoRow
                  label="Document Status"
                  value={(
                    <span className={`inline-flex px-2 py-1 rounded-full text-[10px] font-bold ${currentStatusMeta.classes}`}>
                      {currentStatusMeta.label}
                    </span>
                  )}
                />
              </div>
              <div className="space-y-1">
                <InfoRow label="Order Date" value={purchaseOrder.orderDate} />
                <InfoRow label="Expected Delivery" value={purchaseOrder.expectedDeliveryDate} />
                <InfoRow label="Payment Term" value={purchaseOrder.paymentTerm} />
                <InfoRow label="Delivery Location" value={purchaseOrder.deliveryLocation} />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-6 mb-8">
              <div className="col-span-2 bg-slate-50 p-4 rounded-lg border border-slate-100">
                <p className="text-[10px] font-bold text-slate-400 uppercase mb-2">Supplier Details</p>
                <div className="grid grid-cols-2 gap-4 text-[11px] text-slate-600">
                  <div>
                    <p className="text-slate-400 uppercase text-[10px] font-bold mb-1">Name</p>
                    <p className="font-bold text-slate-900">{purchaseOrder.supplierName || '---'}</p>
                  </div>
                  <div>
                    <p className="text-slate-400 uppercase text-[10px] font-bold mb-1">Contact Person</p>
                    <p className="font-bold text-slate-900">{purchaseOrder.contactPerson || '---'}</p>
                  </div>
                  <div>
                    <p className="text-slate-400 uppercase text-[10px] font-bold mb-1">Address</p>
                    <p>{purchaseOrder.supplierAddress || '---'}</p>
                  </div>
                  <div>
                    <p className="text-slate-400 uppercase text-[10px] font-bold mb-1">VAT / CR</p>
                    <p>{purchaseOrder.supplierVat || '---'} / {purchaseOrder.supplierCr || '---'}</p>
                  </div>
                </div>
              </div>
              <div className="col-span-1 bg-slate-50 p-4 rounded-lg border border-slate-100">
                <p className="text-[10px] font-bold text-slate-400 uppercase mb-2">Special Notes</p>
                <div className="text-[10px] leading-relaxed text-slate-600 min-h-[92px] whitespace-pre-wrap">
                  {purchaseOrder.notes || 'No special instructions added.'}
                </div>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[820px]">
                <thead>
                  <tr className="border-y-2 border-slate-900 bg-slate-50">
                    <TableHead label="SN" />
                    <TableHead label="Item Code" />
                    <TableHead label="Description" />
                    <TableHead label="UOM" />
                    <TableHead label="Qty" />
                    <TableHead label="Unit Price" />
                    <TableHead label="Total excl. VAT" />
                    <TableHead label="VAT %" />
                    <TableHead label="VAT Amount" />
                    <TableHead label="Total Amount" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {purchaseOrder.items.map((item, idx) => {
                    const lineTotal = item.quantity * item.unitPrice;
                    const lineVat = lineTotal * item.vatRate / 100;
                    return (
                      <tr key={item.id} className="text-[10px]">
                        <td className="py-3 px-1 font-bold">{idx + 1}</td>
                        <td className="py-3 px-1">{item.code || '---'}</td>
                        <td className="py-3 px-1 font-bold">{item.description || '---'}</td>
                        <td className="py-3 px-1">{item.uom || '---'}</td>
                        <td className="py-3 px-1 text-center">{item.quantity}</td>
                        <td className="py-3 px-1 text-right">{formatAmount(item.unitPrice)}</td>
                        <td className="py-3 px-1 text-right">{formatAmount(lineTotal)}</td>
                        <td className="py-3 px-1 text-center">{item.vatRate}%</td>
                        <td className="py-3 px-1 text-right">{formatAmount(lineVat)}</td>
                        <td className="py-3 px-1 text-right font-bold">{formatAmount(lineTotal + lineVat)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="mt-10 grid grid-cols-12 gap-8 items-end">
              <div className="col-span-4 space-y-3">
                <div className="p-4 rounded-lg border border-slate-200 bg-slate-50">
                  <p className="text-[10px] font-bold text-slate-400 uppercase mb-2">Terms</p>
                  <p className="text-[10px] text-slate-600">Payment: {purchaseOrder.paymentTerm || '---'}</p>
                  <p className="text-[10px] text-slate-600">Delivery: {purchaseOrder.expectedDeliveryDate || '---'}</p>
                  <p className="text-[10px] text-slate-600">Location: {purchaseOrder.deliveryLocation || '---'}</p>
                </div>
              </div>

              <div className="col-span-8">
                <table className="w-full text-[10px] border-collapse">
                  <tbody>
                    <TotalRow label="Sub Total" value={totals.subtotal} />
                    <TotalRow label="VAT Total" value={totals.vatTotal} />
                    <tr className="bg-slate-900 text-white font-bold">
                      <td className="py-2 px-3">Grand Total</td>
                      <td className="py-2 px-3 text-right"><RiyalSymbol /> {formatAmount(totals.netTotal)}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            <div className="mt-auto pt-12 text-center space-y-4">
              <p className="text-[10px] text-slate-400 font-medium">
                This purchase order is system generated and valid without physical stamp or signature.
              </p>
              <div className="flex justify-between items-center pt-6 border-t border-slate-100 text-[9px] font-bold text-slate-400 uppercase tracking-widest">
                <p>C.R. {COMPANY_DETAILS.crNo}</p>
                <p>VAT {COMPANY_DETAILS.vatNumber}</p>
                <p>{COMPANY_DETAILS.email}</p>
                <p>{COMPANY_DETAILS.website}</p>
              </div>
            </div>
          </div>
        </section>
      </main>

      <style dangerouslySetInnerHTML={{ __html: `
        @media print {
          html, body, #root {
            margin: 0 !important;
            padding: 0 !important;
            height: auto !important;
            overflow: visible !important;
            background: white !important;
          }
          body * { visibility: hidden !important; }
          .purchase-order-print-area, .purchase-order-print-area * { visibility: visible !important; }
          .purchase-order-print-area {
            position: static !important;
            width: 100% !important;
            margin: 0 !important;
            padding: 0 !important;
          }
          .purchase-order-print-area > div {
            margin: 0 !important;
            padding: 0 1cm !important;
            box-shadow: none !important;
          }
          .print\\:hidden { display: none !important; }
          @page { margin: 0; size: A4; }
        }
      ` }} />
    </div>
  );
};

function Field({
  label,
  value,
  onChange,
  type = 'text'
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: string;
}) {
  return (
    <div className="space-y-1">
      <label className="text-[10px] font-bold text-slate-400 uppercase">{label}</label>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-400"
      />
    </div>
  );
}

function InfoRow({ label, value, highlight = false }: { label: string; value: React.ReactNode; highlight?: boolean }) {
  return (
    <div className={`flex items-center justify-between text-[10px] py-1 ${highlight ? 'bg-slate-50 font-bold' : ''}`}>
      <span className="w-32 text-slate-400 uppercase">{label}</span>
      <span className="flex-grow text-right text-slate-900">{value || '---'}</span>
    </div>
  );
}

function TableHead({ label }: { label: string }) {
  return <th className="py-3 px-1 text-[9px] font-black uppercase tracking-tighter">{label}</th>;
}

function TotalRow({ label, value }: { label: string; value: number }) {
  return (
    <tr className="border-b border-slate-100">
      <td className="py-1.5 px-3 text-slate-400 font-bold uppercase">{label}</td>
      <td className="py-1.5 px-3 text-right font-bold"><RiyalSymbol /> {formatAmount(value)}</td>
    </tr>
  );
}

export default PurchaseOrders;

