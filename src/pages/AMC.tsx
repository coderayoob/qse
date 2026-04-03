import React, { useState, useMemo, useEffect } from 'react';
import { Plus, Edit3, Trash2, Calendar, FileText, AlertCircle } from 'lucide-react';
import { AMCContract, AMCVisit, AMCVariation, AMCPayment } from '../types';
import { FontCurrency, RiyalSymbol } from '../components/Currency';
import { useAppContext } from '../contexts/AppContext';

interface AMCProps {
    isDarkMode?: boolean;
}

interface LinkedInvoice {
    id: string;
    projectId?: string;
    project_id?: string;
    invoiceNo?: string;
    invoiceDate?: string;
    netTotal?: number;
    net_total?: number;
    status?: string;
}

const RAW_API = (import.meta.env as any).VITE_API_URL || "https://a90.in/qse/accounts/api";
const API = String(RAW_API).replace(/\/+$/, "");
const API_CANDIDATES = (() => {
    const list: string[] = [];
    const add = (v?: string) => {
        const x = String(v || "").replace(/\/+$/, "");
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
    add("/qse/accounts/api");
    return list;
})();

const AMC: React.FC<AMCProps> = ({ isDarkMode = false }) => {
    const { amcContracts, vendors, staffList, saveAmcContract, deleteAmcContract } = useAppContext();
    const [linkedInvoices, setLinkedInvoices] = useState<LinkedInvoice[]>([]);
    const [showContractForm, setShowContractForm] = useState(false);
    const [showVisitForm, setShowVisitForm] = useState(false);
    const [showVariationForm, setShowVariationForm] = useState(false);
    const [showPaymentForm, setShowPaymentForm] = useState(false);
    const [editingContract, setEditingContract] = useState<AMCContract | null>(null);
    const [editingVisit, setEditingVisit] = useState<AMCVisit | null>(null);
    const [editingVariation, setEditingVariation] = useState<AMCVariation | null>(null);
    const [editingPayment, setEditingPayment] = useState<AMCPayment | null>(null);
    const [selectedContractId, setSelectedContractId] = useState<string | null>(null);
    const [expandedContracts, setExpandedContracts] = useState<Record<string, boolean>>({});
    const normalizeStatus = (value: string | undefined | null) => String(value ?? '').trim().toLowerCase();
    const isActiveContract = (status: string | undefined | null) => {
        const s = normalizeStatus(status);
        return s === '' || s === 'active';
    };
    const isExpiredStatus = (status: string | undefined | null) => normalizeStatus(status) === 'expired';
    const parseDateSafe = (value: string | undefined | null) => {
        const d = new Date(String(value ?? ''));
        return Number.isNaN(d.getTime()) ? null : d;
    };

    const fetchLinkedInvoices = async () => {
        let loaded = false;
        for (const base of API_CANDIDATES) {
            try {
                const res = await fetch(`${base}/invoices.php`);
                const raw = await res.text().catch(() => '');
                const ct = String(res.headers.get('content-type') || '').toLowerCase();
                const looksHtml = ct.includes('text/html') || /^\s*<!doctype html/i.test(raw) || /^\s*<html/i.test(raw);
                if (!res.ok || looksHtml) continue;
                const rows: LinkedInvoice[] = raw ? JSON.parse(raw) : [];
                setLinkedInvoices(Array.isArray(rows) ? rows : []);
                loaded = true;
                break;
            } catch {
                // try next API endpoint
            }
        }
        if (!loaded) setLinkedInvoices([]);
    };

    // Add ESC key listener to close forms
    useEffect(() => {
        const handleEsc = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                setShowContractForm(false);
                setShowVisitForm(false);
                setShowVariationForm(false);
                setShowPaymentForm(false);
                setEditingContract(null);
                setEditingVisit(null);
                setEditingVariation(null);
                setEditingPayment(null);
                setSelectedContractId(null);
            }
        };

        if (showContractForm || showVisitForm || showVariationForm || showPaymentForm) {
            window.addEventListener('keydown', handleEsc);
        }

        return () => {
            window.removeEventListener('keydown', handleEsc);
        };
    }, [showContractForm, showVisitForm, showVariationForm, showPaymentForm]);

    useEffect(() => {
        void fetchLinkedInvoices();
    }, [amcContracts]);
    
    // Set today's date as default when opening payment form
    useEffect(() => {
        if (showPaymentForm && !editingPayment) {
            const today = new Date().toISOString().split('T')[0];
            setPaymentForm(prev => ({
                ...prev,
                date: today
            }));
        }
    }, [showPaymentForm, editingPayment]);
    
    // Form states
    const [contractForm, setContractForm] = useState({
        vendorId: '',
        contractNumber: '',
        startDate: '',
        endDate: '',
        renewalDate: '',
        contractValue: 0,
        paymentReceived: 0, // Add payment received field
        includeVAT: false, // Add VAT inclusion option
        status: 'active' as 'active' | 'expired' | 'stopped',
        stoppedReason: '',
        visitFrequency: 'monthly' as 'monthly' | 'quarterly' | 'half-yearly' | 'yearly'
    });
    
    const [visitForm, setVisitForm] = useState({
        scheduledDate: '',
        assignedStaffId: '',
        notes: ''
    });
    
    const [variationForm, setVariationForm] = useState({
        description: '',
        amount: 0,
        type: 'additional' as 'additional' | 'reduction',
        status: 'pending' as 'pending' | 'approved' | 'rejected',
        includeVAT: false // Add VAT inclusion option
    });
    
    const [paymentForm, setPaymentForm] = useState({
        amount: 0,
        date: '',
        description: '',
        receiptNumber: '',
        includeVAT: false // Add VAT inclusion option
    });

    // Set renewal date to end date by default (only when creating new contract)
    useEffect(() => {
        if (!editingContract && contractForm.endDate && !contractForm.renewalDate) {
            setContractForm(prev => ({
                ...prev,
                renewalDate: prev.endDate
            }));
        }
    }, [contractForm.endDate, editingContract]);

    // Get vendor name by ID
    const getVendorName = (vendorId: string) => {
        const vendor = vendors.find(v => v.id === vendorId);
        return vendor ? vendor.company : 'Unknown Vendor';
    };

    // Get staff name by ID
    const getStaffName = (staffId: string) => {
        const staff = staffList.find(s => s.id === staffId);
        return staff ? staff.name : 'Unassigned';
    };

    // Check if contract is nearing renewal
    const getRenewalStatus = (renewalDate: string) => {
        const today = new Date();
        const renewal = new Date(renewalDate);
        const diffTime = renewal.getTime() - today.getTime();
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        
        if (diffDays <= 0) {
            return { status: 'expired', color: 'bg-red-100 text-red-800' };
        } else if (diffDays <= 10) {
            return { status: 'urgent', color: 'bg-red-100 text-red-800' };
        } else if (diffDays <= 30) {
            return { status: 'warning', color: 'bg-yellow-100 text-yellow-800' };
        }
        return { status: 'normal', color: 'bg-green-100 text-green-800' };
    };

    // Filter active contracts and sort them by start date (monthly wise)
    const activeContracts = useMemo(() => {
        return amcContracts
            .filter(contract => isActiveContract(contract.status))
            .sort((a, b) => {
                // Sort by start date (oldest first)
                return new Date(a.startDate).getTime() - new Date(b.startDate).getTime();
            });
    }, [amcContracts]);

    // Group contracts by month
    const groupedContracts = useMemo(() => {
        const groups: Record<string, AMCContract[]> = {};
        
        activeContracts.forEach(contract => {
            const startDate = new Date(contract.startDate);
            const monthYear = startDate.toLocaleString('default', { month: 'long', year: 'numeric' });
            
            if (!groups[monthYear]) {
                groups[monthYear] = [];
            }
            groups[monthYear].push(contract);
        });
        
        // Convert to array and sort by date
        return Object.entries(groups)
            .map(([monthYear, contracts]) => {
                // Sort contracts within each month by start date
                const sortedContracts = contracts.sort((a, b) => {
                    return new Date(a.startDate).getTime() - new Date(b.startDate).getTime();
                });
                return { monthYear, contracts: sortedContracts };
            })
            .sort((a, b) => {
                const dateA = new Date(a.contracts[0].startDate);
                const dateB = new Date(b.contracts[0].startDate);
                return dateA.getTime() - dateB.getTime();
            });
    }, [activeContracts]);

    // Minimize all contracts
    // const minimizeAllContracts = () => {
    //     const newExpandedState: Record<string, boolean> = {};
    //     activeContracts.forEach(contract => {
    //         newExpandedState[contract.id] = false;
    //     });
    //     setExpandedContracts(newExpandedState);
    // };
    // 
    // // Maximize all contracts
    // const maximizeAllContracts = () => {
    //     const newExpandedState: Record<string, boolean> = {};
    //     activeContracts.forEach(contract => {
    //         newExpandedState[contract.id] = true;
    //     });
    //     setExpandedContracts(newExpandedState);
    // };

    // Get upcoming visits
    const upcomingVisits = useMemo(() => {
        const today = new Date();
        return amcContracts.flatMap(contract => 
            contract.visits
                .filter(visit => 
                    visit.status === 'scheduled' && 
                    new Date(visit.scheduledDate) >= today
                )
                .map(visit => ({
                    ...visit,
                    contractId: contract.id,
                    vendorName: getVendorName(contract.vendorId),
                    contractNumber: contract.contractNumber
                }))
        ).sort((a, b) => 
            new Date(a.scheduledDate).getTime() - new Date(b.scheduledDate).getTime()
        );
    }, [amcContracts, vendors]);

    // Get upcoming renewals (contracts with renewal dates within the next 60 days)
    const upcomingRenewals = useMemo(() => {
        const today = new Date();
        const sixtyDaysFromNow = new Date();
        sixtyDaysFromNow.setDate(today.getDate() + 60);
        
        return amcContracts
            .filter(contract => {
                const renewalDate = parseDateSafe(contract.renewalDate);
                if (!renewalDate) return false;
                return (
                    isActiveContract(contract.status) && 
                    renewalDate >= today && 
                    renewalDate <= sixtyDaysFromNow
                );
            })
            .sort((a, b) => {
                return new Date(a.renewalDate).getTime() - new Date(b.renewalDate).getTime();
            });
    }, [amcContracts]);

    // Get contracts that have already expired
    const expiredContracts = useMemo(() => {
        const today = new Date();
        
        return amcContracts
            .filter(contract => {
                const renewalDate = parseDateSafe(contract.renewalDate);
                if (!renewalDate) return isExpiredStatus(contract.status);
                return (
                    renewalDate < today || isExpiredStatus(contract.status)
                );
            })
            .sort((a, b) => {
                return new Date(b.renewalDate).getTime() - new Date(a.renewalDate).getTime();
            });
    }, [amcContracts]);

    // Get renewal status color
    const getRenewalStatusColor = (renewalDate: string) => {
        const today = new Date();
        const renewal = new Date(renewalDate);
        const diffTime = renewal.getTime() - today.getTime();
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        
        if (diffDays <= 0) {
            return 'bg-red-100 text-red-800'; // Expired
        } else if (diffDays <= 10) {
            return 'bg-red-100 text-red-800'; // Urgent (0-10 days)
        } else if (diffDays <= 30) {
            return 'bg-yellow-100 text-yellow-800'; // Warning (11-30 days)
        } else {
            return 'bg-green-100 text-green-800'; // Normal (31+ days)
        }
    };

    // Handle contract form submission
    const handleContractSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        
        const newContract: AMCContract = {
            ...contractForm,
            id: editingContract ? editingContract.id : `amc-${Date.now()}`,
            visits: editingContract ? editingContract.visits : [],
            variations: editingContract ? editingContract.variations : [],
            nextVisitDate: contractForm.startDate // Set initial next visit date
        };
        
        // If this is a new contract, automatically schedule visits
        if (!editingContract) {
            newContract.visits = scheduleVisitsAutomatically(newContract);
        }
        
        try {
            await saveAmcContract(newContract);
            resetContractForm();
        } catch (error) {
            console.error('Failed to save AMC contract:', error);
            const message = error instanceof Error ? error.message : 'Unknown error';
            window.alert(`Failed to save AMC contract: ${message}`);
        }
    };

    // Handle visit form submission
    const handleVisitSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        
        if (!selectedContractId) return;
        if (!editingVisit) {
            window.alert('Visits are auto-scheduled by contract frequency. Please assign staff from an existing visit.');
            return;
        }
        
        const newVisit: AMCVisit = {
            ...editingVisit,
            ...visitForm,
            id: editingVisit.id,
            contractId: selectedContractId,
            status: editingVisit.status || 'scheduled'
        };
        
        const contract = amcContracts.find(c => c.id === selectedContractId);
        if (!contract) return;

        const updatedVisits = contract.visits.map(v => v.id === editingVisit.id ? newVisit : v);

        try {
            await saveAmcContract({
                ...contract,
                visits: updatedVisits
            });
            resetVisitForm();
        } catch (error) {
            console.error('Failed to save AMC visit:', error);
            window.alert('Failed to save AMC visit. Please try again.');
        }
    };

    // Handle variation form submission
    const handleVariationSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        
        if (!selectedContractId) return;

        const contract = amcContracts.find(c => c.id === selectedContractId);
        if (!contract) return;

        const newVariation: AMCVariation = {
            ...variationForm,
            id: editingVariation ? editingVariation.id : `var-${Date.now()}`,
            contractId: selectedContractId,
            date: new Date().toISOString().split('T')[0]
        };

        const updatedVariations = editingVariation
            ? contract.variations.map(v => v.id === editingVariation.id ? newVariation : v)
            : [...contract.variations, newVariation];

        try {
            await saveAmcContract({
                ...contract,
                variations: updatedVariations
            });
            resetVariationForm();
        } catch (error) {
            console.error('Failed to save AMC variation:', error);
            window.alert('Failed to save AMC variation. Please try again.');
        }
    };
    
    // Handle payment form submission
    const handlePaymentSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        
        if (!selectedContractId) return;

        const contract = amcContracts.find(c => c.id === selectedContractId);
        if (!contract) return;

        // Calculate payment amount with VAT if included
        let baseAmount;
        let vatAmount;
        let totalAmount;

        if (paymentForm.includeVAT) {
            // When VAT is included, the entered amount is the total (base + VAT)
            totalAmount = paymentForm.amount;
            baseAmount = totalAmount / 1.15;
            vatAmount = totalAmount - baseAmount;
        } else {
            // When VAT is not included, the entered amount is just the base amount
            baseAmount = paymentForm.amount;
            vatAmount = 0;
            totalAmount = baseAmount;
        }

        // Create a new payment object
        const newPayment = {
            ...paymentForm,
            amount: totalAmount, // Store the total amount
            baseAmount: baseAmount, // Store the base amount
            vatAmount: vatAmount, // Store the VAT amount
            id: editingPayment ? editingPayment.id : `payment-${Date.now()}`,
            contractId: selectedContractId
        };

        // Update the paymentReceived field in the contract
        let newPaymentReceived = contract.paymentReceived || 0;
        let updatedPayments = contract.payments || [];

        if (editingPayment) {
            // If editing, adjust the paymentReceived by the difference
            const originalPayment = contract.payments?.find(p => p.id === editingPayment.id);
            if (originalPayment) {
                newPaymentReceived = newPaymentReceived - originalPayment.amount + totalAmount;
            }

            updatedPayments = contract.payments?.map(p =>
                p.id === editingPayment.id ? newPayment : p
            ) || [];
        } else {
            // Add new payment
            newPaymentReceived = newPaymentReceived + totalAmount;
            updatedPayments = contract.payments ? [...contract.payments, newPayment] : [newPayment];
        }

        try {
            await saveAmcContract({
                ...contract,
                paymentReceived: newPaymentReceived,
                payments: updatedPayments
            });
            resetPaymentForm();
        } catch (error) {
            console.error('Failed to save AMC payment:', error);
            window.alert('Failed to save AMC payment. Please try again.');
        }
    };

    // Reset forms
    const resetContractForm = () => {
        setContractForm({
            vendorId: '',
            contractNumber: '',
            startDate: '',
            endDate: '',
            renewalDate: '',
            contractValue: 0,
            paymentReceived: 0,
            includeVAT: false,
            status: 'active',
            stoppedReason: '',
            visitFrequency: 'monthly'
        });
        setEditingContract(null);
        setShowContractForm(false);
    };

    const resetVisitForm = () => {
        setVisitForm({
            scheduledDate: '',
            assignedStaffId: '',
            notes: ''
        });
        setEditingVisit(null);
        setShowVisitForm(false);
        setSelectedContractId(null);
    };

    const resetVariationForm = () => {
        setVariationForm({
            description: '',
            amount: 0,
            type: 'additional',
            status: 'pending',
            includeVAT: false
        });
        setEditingVariation(null);
        setShowVariationForm(false);
        setSelectedContractId(null);
    };

    // Reset payment form
    const resetPaymentForm = () => {
        setPaymentForm({
            amount: 0,
            date: '',
            description: '',
            receiptNumber: '',
            includeVAT: false
        });
        setEditingPayment(null);
        setShowPaymentForm(false);
        setSelectedContractId(null);
    };

    // Handle edit contract
    const handleEditContract = (contract: AMCContract) => {
        setEditingContract(contract);
        setContractForm({
            vendorId: contract.vendorId,
            contractNumber: contract.contractNumber,
            startDate: contract.startDate,
            endDate: contract.endDate,
            renewalDate: contract.renewalDate,
            contractValue: contract.contractValue,
            paymentReceived: contract.paymentReceived || 0,
            includeVAT: contract.includeVAT || false,
            status: contract.status,
            stoppedReason: contract.stoppedReason || '',
            visitFrequency: contract.visitFrequency
        });
        setShowContractForm(true);
    };

    const handleDeleteContract = async (contractId: string) => {
        if (window.confirm('Are you sure you want to delete this AMC contract?')) {
            try {
                await deleteAmcContract(contractId);
            } catch (error) {
                console.error('Failed to delete AMC contract:', error);
                window.alert('Failed to delete AMC contract. Please try again.');
            }
        }
    };

    const handleEditVisit = (visit: AMCVisit, contractId: string) => {
        setEditingVisit(visit);
        setSelectedContractId(contractId);
        setVisitForm({
            scheduledDate: visit.scheduledDate,
            assignedStaffId: visit.assignedStaffId || '',
            notes: visit.notes || ''
        });
        setShowVisitForm(true);
    };

    const handleDeleteVisit = async (visitId: string, contractId: string) => {
        if (window.confirm('Are you sure you want to delete this visit?')) {
            const contract = amcContracts.find(c => c.id === contractId);
            if (!contract) return;
            try {
                await saveAmcContract({
                    ...contract,
                    visits: contract.visits.filter(v => v.id !== visitId)
                });
            } catch (error) {
                console.error('Failed to delete AMC visit:', error);
                window.alert('Failed to delete AMC visit. Please try again.');
            }
        }
    };

    const handleEditPayment = (payment: AMCPayment, contractId: string) => {
        setEditingPayment(payment);
        setSelectedContractId(contractId);
        setPaymentForm({
            amount: payment.includeVAT ? payment.amount : payment.baseAmount || payment.amount,
            date: payment.date,
            description: payment.description,
            receiptNumber: payment.receiptNumber,
            includeVAT: payment.includeVAT || false
        });
        setShowPaymentForm(true);
    };

    const handleDeletePayment = async (paymentId: string, contractId: string) => {
        if (window.confirm('Are you sure you want to delete this payment?')) {
            const contract = amcContracts.find(c => c.id === contractId);
            if (!contract) return;
            const paymentToDelete = contract.payments?.find(p => p.id === paymentId);
            const updatedPaymentReceived = paymentToDelete
                ? (contract.paymentReceived || 0) - paymentToDelete.amount
                : contract.paymentReceived;
            try {
                await saveAmcContract({
                    ...contract,
                    paymentReceived: updatedPaymentReceived,
                    payments: contract.payments?.filter(p => p.id !== paymentId)
                });
            } catch (error) {
                console.error('Failed to delete AMC payment:', error);
                window.alert('Failed to delete AMC payment. Please try again.');
            }
        }
    };

    const handleMarkInvoicePaid = async (invoice: LinkedInvoice, contractId: string) => {
        const invoiceId = String(invoice.id || '').trim();
        if (!invoiceId) return;

        let updated = false;
        let lastErr = '';
        for (const base of API_CANDIDATES) {
            try {
                const res = await fetch(`${base}/invoices.php`, {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ id: invoiceId, status: 'paid' })
                });
                const raw = await res.text().catch(() => '');
                if (!res.ok) {
                    lastErr = raw || `HTTP ${res.status}`;
                    continue;
                }
                updated = true;
                break;
            } catch (e: any) {
                lastErr = e?.message || String(e);
            }
        }

        if (!updated) {
            window.alert(lastErr || 'Failed to update invoice status');
            return;
        }

        const contract = amcContracts.find(c => c.id === contractId);
        if (!contract) {
            await fetchLinkedInvoices();
            return;
        }

        const amount = Number(invoice.netTotal ?? invoice.net_total ?? 0);
        const marker = `[INVOICE:${invoiceId}]`;
        const alreadyRecorded = (contract.payments || []).some((p) => String(p.description || '').includes(marker));

        if (amount > 0 && !alreadyRecorded) {
            const today = new Date().toISOString().split('T')[0];
            const newPayment: AMCPayment = {
                id: `amc-invpay-${Date.now()}`,
                contractId,
                amount,
                baseAmount: amount,
                vatAmount: 0,
                date: today,
                description: `Invoice ${invoice.invoiceNo || invoiceId} payment received ${marker}`,
                receiptNumber: invoice.invoiceNo || invoiceId,
                includeVAT: false
            };

            const updatedPayments = [...(contract.payments || []), newPayment];
            const paymentReceived = updatedPayments.reduce((sum, p) => sum + Number(p.amount || 0), 0);
            try {
                await saveAmcContract({
                    ...contract,
                    paymentReceived,
                    payments: updatedPayments
                });
            } catch (error) {
                console.error('Failed to sync AMC payment from invoice:', error);
                window.alert('Invoice marked paid, but failed to sync AMC payment history.');
            }
        }

        await fetchLinkedInvoices();
    };

    // Toggle contract expansion
    const toggleContractExpansion = (contractId: string) => {
        setExpandedContracts(prev => ({
            ...prev,
            [contractId]: !prev[contractId]
        }));
    };

    // Automatically schedule visits based on frequency
    const scheduleVisitsAutomatically = (contract: AMCContract) => {
        const visits: AMCVisit[] = [];
        const startDate = new Date(contract.startDate);
        const endDate = new Date(contract.endDate);
        let currentDate = new Date(startDate);
        
        // Add the first visit (start date)
        visits.push({
            id: `visit-${contract.id}-${Date.now()}-1`,
            contractId: contract.id,
            scheduledDate: currentDate.toISOString().split('T')[0],
            status: 'scheduled'
        });
        
        // Schedule additional visits based on frequency
        switch (contract.visitFrequency) {
            case 'monthly':
                currentDate.setMonth(currentDate.getMonth() + 1);
                let monthCount = 2;
                while (currentDate <= endDate) {
                    visits.push({
                        id: `visit-${contract.id}-${Date.now()}-${monthCount}`,
                        contractId: contract.id,
                        scheduledDate: currentDate.toISOString().split('T')[0],
                        status: 'scheduled'
                    });
                    currentDate.setMonth(currentDate.getMonth() + 1);
                    monthCount++;
                }
                break;
                
            case 'quarterly':
                currentDate.setMonth(currentDate.getMonth() + 3);
                let quarterCount = 2;
                while (currentDate <= endDate) {
                    visits.push({
                        id: `visit-${contract.id}-${Date.now()}-${quarterCount}`,
                        contractId: contract.id,
                        scheduledDate: currentDate.toISOString().split('T')[0],
                        status: 'scheduled'
                    });
                    currentDate.setMonth(currentDate.getMonth() + 3);
                    quarterCount++;
                }
                break;
                
            case 'half-yearly':
                currentDate.setMonth(currentDate.getMonth() + 6);
                let halfYearCount = 2;
                while (currentDate <= endDate) {
                    visits.push({
                        id: `visit-${contract.id}-${Date.now()}-${halfYearCount}`,
                        contractId: contract.id,
                        scheduledDate: currentDate.toISOString().split('T')[0],
                        status: 'scheduled'
                    });
                    currentDate.setMonth(currentDate.getMonth() + 6);
                    halfYearCount++;
                }
                break;
                
            case 'yearly':
                currentDate.setFullYear(currentDate.getFullYear() + 1);
                let yearCount = 2;
                while (currentDate <= endDate) {
                    visits.push({
                        id: `visit-${contract.id}-${Date.now()}-${yearCount}`,
                        contractId: contract.id,
                        scheduledDate: currentDate.toISOString().split('T')[0],
                        status: 'scheduled'
                    });
                    currentDate.setFullYear(currentDate.getFullYear() + 1);
                    yearCount++;
                }
                break;
        }
        
        return visits;
    };

    // Handle automatic visit scheduling
    const handleAutoScheduleVisits = async (contractId: string) => {
        const contract = amcContracts.find(c => c.id === contractId);
        if (!contract) return;
        const newVisits = scheduleVisitsAutomatically(contract);
        try {
            await saveAmcContract({
                ...contract,
                visits: newVisits
            });
        } catch (error) {
            console.error('Failed to auto-schedule AMC visits:', error);
            window.alert('Failed to auto-schedule visits. Please try again.');
        }
    };

    const handleEditVariation = (variation: AMCVariation, contractId: string) => {
        setEditingVariation(variation);
        setSelectedContractId(contractId);
        setVariationForm({
            description: variation.description,
            amount: variation.amount,
            type: variation.type,
            status: variation.status,
            includeVAT: variation.includeVAT || false
        });
        setShowVariationForm(true);
    };

    const handleDeleteVariation = async (variationId: string, contractId: string) => {
        if (window.confirm('Are you sure you want to delete this variation?')) {
            const contract = amcContracts.find(c => c.id === contractId);
            if (!contract) return;
            try {
                await saveAmcContract({
                    ...contract,
                    variations: contract.variations.filter(v => v.id !== variationId)
                });
            } catch (error) {
                console.error('Failed to delete AMC variation:', error);
                window.alert('Failed to delete AMC variation. Please try again.');
            }
        }
    };

    // Calculate total variations value for a contract
    const calculateVariationsTotal = (variations: AMCVariation[]) => {
        return variations.reduce((sum, variation) => {
            return variation.type === 'additional' 
                ? sum + variation.amount 
                : sum - variation.amount;
        }, 0);
    };





    // Get status color
    const getStatusColor = (status: string) => {
        switch (status) {
            case 'active': return 'bg-green-100 text-green-800';
            case 'expired': return 'bg-yellow-100 text-yellow-800';
            case 'stopped': return 'bg-red-100 text-red-800';
            case 'scheduled': return 'bg-blue-100 text-blue-800';
            case 'completed': return 'bg-green-100 text-green-800';
            case 'missed': return 'bg-red-100 text-red-800';
            case 'cancelled': return 'bg-gray-100 text-gray-800';
            case 'pending': return 'bg-yellow-100 text-yellow-800';
            case 'approved': return 'bg-green-100 text-green-800';
            case 'rejected': return 'bg-red-100 text-red-800';
            default: return 'bg-gray-100 text-gray-800';
        }
    };



    return (
        <div className="p-6">
            <div className="flex justify-between items-center mb-6">
                <h1 className={`text-2xl font-bold ${isDarkMode ? 'text-white' : 'text-gray-800'}`}>AMC Management</h1>
                <button
                    onClick={() => setShowContractForm(true)}
                    className="bg-blue-500 text-white px-4 py-2 rounded-lg hover:bg-blue-600 transition-colors flex items-center"
                >
                    <Plus size={18} className="mr-2" />
                    Add Contract
                </button>
            </div>

            {/* Summary Cards */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-6">
                <div className={`rounded-2xl shadow-lg border p-6 ${
                    isDarkMode 
                        ? 'bg-gray-800/80 backdrop-blur-sm border-gray-700/50' 
                        : 'bg-white/80 backdrop-blur-sm border-white/20'
                }`}>
                    <p className={`text-sm font-semibold mb-1 ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>Active Contracts</p>
                    <p className={`text-2xl font-bold ${isDarkMode ? 'text-gray-100' : 'text-gray-900'}`}>{activeContracts.length}</p>
                </div>
                
                <div className={`rounded-2xl shadow-lg border p-6 ${
                    isDarkMode 
                        ? 'bg-gray-800/80 backdrop-blur-sm border-gray-700/50' 
                        : 'bg-white/80 backdrop-blur-sm border-white/20'
                }`}>
                    <p className={`text-sm font-semibold mb-1 ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>Upcoming Visits</p>
                    <p className={`text-2xl font-bold ${isDarkMode ? 'text-gray-100' : 'text-gray-900'}`}>{upcomingVisits.length}</p>
                </div>
                
                <div className={`rounded-2xl shadow-lg border p-6 ${
                    isDarkMode 
                        ? 'bg-gray-800/80 backdrop-blur-sm border-gray-700/50' 
                        : 'bg-white/80 backdrop-blur-sm border-white/20'
                }`}>
                    <p className={`text-sm font-semibold mb-1 ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>Total Value</p>
                    <p className={`text-2xl font-bold ${isDarkMode ? 'text-gray-100' : 'text-gray-900'}`}>
                        <FontCurrency amount={amcContracts.reduce((sum, contract) => {
                            // Start with the base contract value
                            let contractTotal = contract.contractValue;
                            
                            // Add all variations (both approved and pending)
                            contract.variations.forEach(variation => {
                                if (variation.type === 'additional') {
                                    contractTotal += variation.amount;
                                } else if (variation.type === 'reduction') {
                                    contractTotal -= variation.amount;
                                }
                            });
                            
                            return sum + contractTotal;
                        }, 0)} />
                    </p>
                </div>
                
                <div className={`rounded-2xl shadow-lg border p-6 ${
                    isDarkMode 
                        ? 'bg-gray-800/80 backdrop-blur-sm border-gray-700/50' 
                        : 'bg-white/80 backdrop-blur-sm border-white/20'
                }`}>
                    <p className={`text-sm font-semibold mb-1 ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>Total Received</p>
                    <p className={`text-2xl font-bold ${isDarkMode ? 'text-gray-100' : 'text-gray-900'}`}>
                        <FontCurrency amount={amcContracts.reduce((sum, contract) => sum + (contract.paymentReceived || 0), 0)} />
                    </p>
                </div>
            </div>



            {/* Contract Form Modal */}
            {showContractForm && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
                    <div className={`rounded-lg w-full max-w-md max-h-[90vh] overflow-y-auto ${isDarkMode ? 'bg-gray-800' : 'bg-white'}`}>
                        <div className="p-6">
                            <h2 className={`text-xl font-bold mb-4 ${isDarkMode ? 'text-white' : 'text-gray-800'}`}>
                                {editingContract ? 'Edit AMC Contract' : 'Add AMC Contract'}
                            </h2>
                            <form onSubmit={handleContractSubmit} className="space-y-4">
                                <div>
                                    <label className="block text-sm font-medium mb-1 text-gray-700">Vendor</label>
                                    <select
                                        value={contractForm.vendorId}
                                        onChange={(e) => setContractForm({...contractForm, vendorId: e.target.value})}
                                        className="w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                                        required
                                    >
                                        <option value="">Select Vendor</option>
                                        {vendors.map(vendor => (
                                            <option key={vendor.id} value={vendor.id}>
                                                {vendor.company} ({vendor.type})
                                            </option>
                                        ))}
                                    </select>
                                </div>
                                
                                <div>
                                    <label className="block text-sm font-medium mb-1 text-gray-700">Contract Number</label>
                                    <input
                                        type="text"
                                        value={contractForm.contractNumber}
                                        onChange={(e) => setContractForm({...contractForm, contractNumber: e.target.value})}
                                        className="w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                                        required
                                    />
                                </div>
                                
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-sm font-medium mb-1 text-gray-700">Start Date</label>
                                        <input
                                            type="date"
                                            value={contractForm.startDate}
                                            onChange={(e) => setContractForm({...contractForm, startDate: e.target.value})}
                                            className="w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                                            required
                                        />
                                    </div>
                                    
                                    <div>
                                        <label className="block text-sm font-medium mb-1 text-gray-700">End Date</label>
                                        <input
                                            type="date"
                                            value={contractForm.endDate}
                                            onChange={(e) => {
                                                setContractForm({...contractForm, endDate: e.target.value});
                                                // Auto-update renewal date if it matches the previous end date or if it's not set
                                                if (!contractForm.renewalDate || contractForm.renewalDate === contractForm.endDate) {
                                                    setContractForm(prev => ({
                                                        ...prev,
                                                        renewalDate: e.target.value
                                                    }));
                                                }
                                            }}
                                            className="w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                                            required
                                        />
                                    </div>
                                </div>
                                
                                <div>
                                    <label className="block text-sm font-medium mb-1 text-gray-700">Renewal Date</label>
                                    <input
                                        type="date"
                                        value={contractForm.renewalDate}
                                        onChange={(e) => setContractForm({...contractForm, renewalDate: e.target.value})}
                                        className="w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                                        required
                                    />
                                </div>
                                
                                <div className="grid grid-cols-1 gap-4">
                                    <div>
                                        <label className="block text-sm font-medium mb-1 text-gray-700">Contract Value</label>
                                        <div className="relative">
                                            <span
                                                className="saudi-riyal-icon absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 pointer-events-none"
                                                style={{
                                                    fontFamily: 'saudi-riyal, Arial, sans-serif',
                                                    fontWeight: 'normal',
                                                    fontStyle: 'normal'
                                                }}
                                            ></span>
                                            <input
                                                type="number"
                                                value={contractForm.contractValue}
                                                onChange={(e) => setContractForm({...contractForm, contractValue: Number(e.target.value)})}
                                                className="w-full border rounded-lg pl-9 pr-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                                                required
                                            />
                                        </div>
                                    </div>
                                    
                                    <div>
                                        <label className="block text-sm font-medium mb-1 text-gray-700">Payment Received</label>
                                        <div className="relative">
                                            <span
                                                className="saudi-riyal-icon absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 pointer-events-none"
                                                style={{
                                                    fontFamily: 'saudi-riyal, Arial, sans-serif',
                                                    fontWeight: 'normal',
                                                    fontStyle: 'normal'
                                                }}
                                            ></span>
                                            <input
                                                type="number"
                                                value={contractForm.paymentReceived}
                                                onChange={(e) => setContractForm({...contractForm, paymentReceived: Number(e.target.value)})}
                                                className="w-full border rounded-lg pl-9 pr-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                                            />
                                        </div>
                                    </div>
                                    
                                    <div className="flex items-center">
                                        <input
                                            type="checkbox"
                                            id="includeVAT"
                                            checked={contractForm.includeVAT}
                                            onChange={(e) => setContractForm({...contractForm, includeVAT: e.target.checked})}
                                            className="h-4 w-4 text-blue-600 rounded focus:ring-blue-500"
                                        />
                                        <label htmlFor="includeVAT" className="ml-2 block text-sm text-gray-700">
                                            Include VAT in contract value
                                        </label>
                                    </div>
                                </div>
                                
                                <div>
                                    <label className="block text-sm font-medium mb-1 text-gray-700">Visit Frequency</label>
                                    <select
                                        value={contractForm.visitFrequency}
                                        onChange={(e) => setContractForm({...contractForm, visitFrequency: e.target.value as 'monthly' | 'quarterly' | 'half-yearly' | 'yearly'})}
                                        className="w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                                    >
                                        <option value="monthly">Monthly</option>
                                        <option value="quarterly">Quarterly</option>
                                        <option value="half-yearly">Half-Yearly</option>
                                        <option value="yearly">Yearly</option>
                                    </select>
                                </div>
                                
                                <div>
                                    <label className="block text-sm font-medium mb-1 text-gray-700">Status</label>
                                    <select
                                        value={contractForm.status}
                                        onChange={(e) => setContractForm({...contractForm, status: e.target.value as 'active' | 'expired' | 'stopped'})}
                                        className="w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                                    >
                                        <option value="active">Active</option>
                                        <option value="expired">Expired</option>
                                        <option value="stopped">Stopped</option>
                                    </select>
                                </div>
                                
                                {contractForm.status === 'stopped' && (
                                    <div>
                                        <label className="block text-sm font-medium mb-1 text-gray-700">Stopped Reason</label>
                                        <textarea
                                            value={contractForm.stoppedReason}
                                            onChange={(e) => setContractForm({...contractForm, stoppedReason: e.target.value})}
                                            className="w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                                            rows={3}
                                        />
                                    </div>
                                )}
                                
                                <div className="flex justify-end space-x-2">
                                    <button
                                        type="button"
                                        onClick={resetContractForm}
                                        className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        type="submit"
                                        className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors"
                                    >
                                        {editingContract ? 'Update' : 'Create'}
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            )}

            {/* Visit Form Modal */}
            {showVisitForm && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
                    <div className={`rounded-lg w-full max-w-md max-h-[90vh] overflow-y-auto ${isDarkMode ? 'bg-gray-800' : 'bg-white'}`}>
                        <div className="p-6">
                            <h2 className={`text-xl font-bold mb-4 ${isDarkMode ? 'text-white' : 'text-gray-800'}`}>
                                {editingVisit ? 'Assign Staff to Visit' : 'Assign Staff'}
                            </h2>
                            <form onSubmit={handleVisitSubmit} className="space-y-4">
                                <div>
                                    <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Scheduled Date</label>
                                    <input
                                        type="date"
                                        value={visitForm.scheduledDate}
                                        onChange={(e) => setVisitForm({...visitForm, scheduledDate: e.target.value})}
                                        className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                                        required
                                        disabled
                                    />
                                </div>
                                
                                <div>
                                    <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Assign Staff</label>
                                    <select
                                        value={visitForm.assignedStaffId}
                                        onChange={(e) => setVisitForm({...visitForm, assignedStaffId: e.target.value})}
                                        className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                                    >
                                        <option value="">Unassigned</option>
                                        {staffList.map(staff => (
                                            <option key={staff.id} value={staff.id}>
                                                {staff.name} ({staff.role})
                                            </option>
                                        ))}
                                    </select>
                                </div>
                                
                                <div>
                                    <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Notes</label>
                                    <textarea
                                        value={visitForm.notes}
                                        onChange={(e) => setVisitForm({...visitForm, notes: e.target.value})}
                                        className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                                        rows={3}
                                    />
                                </div>
                                
                                <div className="flex justify-end space-x-2">
                                    <button
                                        type="button"
                                        onClick={resetVisitForm}
                                        className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        type="submit"
                                        className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors"
                                    >
                                        Update Assignment
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            )}

            {/* Variation Form Modal */}
            {showVariationForm && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
                    <div className={`rounded-lg w-full max-w-md max-h-[90vh] overflow-y-auto ${isDarkMode ? 'bg-gray-800' : 'bg-white'}`}>
                        <div className="p-6">
                            <h2 className={`text-xl font-bold mb-4 ${isDarkMode ? 'text-white' : 'text-gray-800'}`}>
                                {editingVariation ? 'Edit Variation' : 'Add Variation'}
                            </h2>
                            <form onSubmit={handleVariationSubmit} className="space-y-4">
                                <div>
                                    <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Description</label>
                                    <textarea
                                        value={variationForm.description}
                                        onChange={(e) => setVariationForm({...variationForm, description: e.target.value})}
                                        className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                                        rows={3}
                                        required
                                    />
                                </div>
                                
                                <div className="grid grid-cols-1 gap-4">
                                    <div>
                                        <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Amount (<RiyalSymbol />)</label>
                                        <input
                                            type="number"
                                            value={variationForm.amount}
                                            onChange={(e) => setVariationForm({...variationForm, amount: Number(e.target.value)})
}
                                            className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                                            required
                                        />
                                    </div>
                                    
                                    <div className="flex items-center">
                                        <input
                                            type="checkbox"
                                            id="variationIncludeVAT"
                                            checked={variationForm.includeVAT}
                                            onChange={(e) => setVariationForm({...variationForm, includeVAT: e.target.checked})}
                                            className="h-4 w-4 text-blue-600 rounded focus:ring-blue-500"
                                        />
                                        <label htmlFor="variationIncludeVAT" className={`ml-2 block text-sm ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                                            Include VAT in variation amount
                                        </label>
                                    </div>
                                </div>
                                
                                <div>
                                    <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Type</label>
                                    <select
                                        value={variationForm.type}
                                        onChange={(e) => setVariationForm({...variationForm, type: e.target.value as 'additional' | 'reduction'})}
                                        className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                                    >
                                        <option value="additional">Additional Work</option>
                                        <option value="reduction">Reduction</option>
                                    </select>
                                </div>
                                
                                <div>
                                    <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Status</label>
                                    <select
                                        value={variationForm.status}
                                        onChange={(e) => setVariationForm({...variationForm, status: e.target.value as 'pending' | 'approved' | 'rejected'})}
                                        className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                                    >
                                        <option value="pending">Pending</option>
                                        <option value="approved">Approved</option>
                                        <option value="rejected">Rejected</option>
                                    </select>
                                </div>
                                
                                <div className="flex justify-end space-x-2">
                                    <button
                                        type="button"
                                        onClick={resetVariationForm}
                                        className={`px-4 py-2 border rounded-lg transition-colors ${isDarkMode ? 'border-gray-600 text-gray-300 hover:bg-gray-700' : 'border-gray-300 text-gray-700 hover:bg-gray-50'}`}
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        type="submit"
                                        className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors"
                                    >
                                        {editingVariation ? 'Update' : 'Add'}
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            )}

            {/* Payment Form Modal */}
            {showPaymentForm && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
                    <div className={`rounded-lg w-full max-w-md max-h-[90vh] overflow-y-auto ${isDarkMode ? 'bg-gray-800' : 'bg-white'}`}>
                        <div className="p-6">
                            <h2 className={`text-xl font-bold mb-4 ${isDarkMode ? 'text-white' : 'text-gray-800'}`}>
                                {editingPayment ? 'Edit Payment' : 'Record Payment'}
                            </h2>
                            <form onSubmit={handlePaymentSubmit} className="space-y-4">
                                <div>
                                    <label className="block text-sm font-medium mb-1 text-gray-700">Payment Date</label>
                                    <input
                                        type="date"
                                        value={paymentForm.date}
                                        onChange={(e) => setPaymentForm({...paymentForm, date: e.target.value})}
                                        className="w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                                        required
                                    />
                                </div>
                                
                                <div>
                                    <label className="block text-sm font-medium mb-1 text-gray-700">
                                        {paymentForm.includeVAT ? <>Total Amount (Base + VAT) (<RiyalSymbol />)</> : <>Amount (<RiyalSymbol />)</>}
                                    </label>
                                    <input
                                        type="number"
                                        value={paymentForm.amount}
                                        onChange={(e) => setPaymentForm({...paymentForm, amount: Number(e.target.value)})}
                                        className="w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                                        required
                                    />
                                    {paymentForm.includeVAT && (
                                        <div className="mt-1 text-xs text-gray-500">
                                            Base Amount: <FontCurrency amount={paymentForm.amount / 1.15} />
                                            <br />
                                            VAT (15%): <FontCurrency amount={paymentForm.amount * 0.15 / 1.15} />
                                        </div>
                                    )}
                                </div>
                                
                                <div className="flex items-center">
                                    <input
                                        type="checkbox"
                                        id="paymentIncludeVAT"
                                        checked={paymentForm.includeVAT}
                                        onChange={(e) => setPaymentForm({...paymentForm, includeVAT: e.target.checked})}
                                        className="h-4 w-4 text-blue-600 rounded focus:ring-blue-500"
                                    />
                                    <label htmlFor="paymentIncludeVAT" className="ml-2 block text-sm text-gray-700">
                                        Include VAT in payment amount
                                    </label>
                                </div>
                                
                                <div className="flex justify-end space-x-2">
                                    <button
                                        type="button"
                                        onClick={resetPaymentForm}
                                        className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
                                    >
                                        Cancel
                                    </button>
                                    {editingPayment && (
                                        <button
                                            type="button"
                                            onClick={() => {
                                                if (selectedContractId && editingPayment) {
                                                    handleDeletePayment(editingPayment.id, selectedContractId);
                                                    resetPaymentForm();
                                                }
                                            }}
                                            className="px-4 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-colors"
                                        >
                                            Delete
                                        </button>
                                    )}
                                    <button
                                        type="submit"
                                        className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors"
                                    >
                                        {editingPayment ? 'Update' : 'Record'}
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            )}

            {/* Active Contracts Section */}
            <div className={`rounded-3xl shadow-xl border p-6 mb-8 ${
                isDarkMode 
                    ? 'bg-gray-800/80 backdrop-blur-sm border-gray-700/50' 
                    : 'bg-white/80 backdrop-blur-sm border-white/20'
            }`}>
                <div className="flex justify-between items-center mb-4">
                    <h2 className={`text-xl font-bold ${isDarkMode ? 'text-gray-100' : 'text-gray-900'}`}>
                        Active AMC Contracts
                    </h2>
                </div>
                
                {groupedContracts.length > 0 ? (
                    <div className="space-y-6">
                        {groupedContracts.map(({ monthYear, contracts }) => (
                            <div key={monthYear}>
                                <h3 className={`text-lg font-semibold mb-3 ${isDarkMode ? 'text-gray-200' : 'text-gray-700'}`}>
                                    {monthYear}
                                </h3>
                                <div className="space-y-4 ml-4">
                                    {contracts.map(contract => {
                                        const vendorName = getVendorName(contract.vendorId);
                                        const variationsTotal = calculateVariationsTotal(contract.variations);
                                        const totalValue = contract.contractValue + variationsTotal;
                                        const contractInvoices = linkedInvoices.filter((inv) => {
                                            const refId = String(inv.projectId ?? inv.project_id ?? '').trim();
                                            return refId === contract.id;
                                        });
                                        
                                        return (
                                            <div 
                                                key={contract.id} 
                                                className={`rounded-2xl border p-5 transition-all duration-300 hover:shadow-lg ${
                                                    isDarkMode 
                                                        ? 'bg-gray-700/50 border-gray-600/50' 
                                                        : 'bg-white border-gray-200'
                                                }`}
                                                onClick={() => toggleContractExpansion(contract.id)}
                                            >
                                                <div className="flex justify-between items-start mb-3">
                                                    <div>
                                                        <h4 className={`text-lg font-bold ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
                                                            {contract.contractNumber}
                                                        </h4>
                                                        <p className={`text-sm ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>
                                                            {vendorName}
                                                        </p>
                                                    </div>
                                                    <div className="flex space-x-2">
                                                        <span className={`px-2 py-1 rounded-full text-xs font-semibold ${getStatusColor(contract.status)}`}>
                                                            {contract.status}
                                                        </span>
                                                        {contract.status === 'active' && (
                                                            <span className={`px-2 py-1 rounded-full text-xs font-semibold ${getRenewalStatus(contract.renewalDate).color}`}>
                                                                {getRenewalStatus(contract.renewalDate).status === 'urgent' ? 'Renewal Due Soon' : 
                                                                 getRenewalStatus(contract.renewalDate).status === 'warning' ? 'Renewal Approaching' : 
                                                                 getRenewalStatus(contract.renewalDate).status === 'expired' ? 'Expired' : 'Next Month'}
                                                            </span>
                                                        )}
                                                        <button
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                handleEditContract(contract);
                                                            }}
                                                            className="p-1 text-blue-600 hover:text-blue-800"
                                                        >
                                                            <Edit3 size={16} />
                                                        </button>
                                                        <button
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                handleDeleteContract(contract.id);
                                                            }}
                                                            className="p-1 text-red-600 hover:text-red-800"
                                                        >
                                                            <Trash2 size={16} />
                                                        </button>
                                                    </div>
                                                </div>
                                                
                                                {expandedContracts[contract.id] && (
                                                    <>
                                                        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 mb-4">
                                                            <div>
                                                                <p className={`text-xs ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>Start Date</p>
                                                                <p className={`text-sm font-medium ${isDarkMode ? 'text-gray-200' : 'text-gray-700'}`}>
                                                                    {contract.startDate}
                                                                </p>
                                                            </div>
                                                            <div>
                                                                <p className={`text-xs ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>End Date</p>
                                                                <p className={`text-sm font-medium ${isDarkMode ? 'text-gray-200' : 'text-gray-700'}`}>
                                                                    {contract.endDate}
                                                                </p>
                                                            </div>
                                                            <div>
                                                                <p className={`text-xs ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>Renewal Date</p>
                                                                <p className={`text-sm font-medium ${isDarkMode ? 'text-gray-200' : 'text-gray-700'}`}>
                                                                    {contract.renewalDate}
                                                                </p>
                                                            </div>
                                                            <div>
                                                                <p className={`text-xs ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>Frequency</p>
                                                                <p className={`text-sm font-medium ${isDarkMode ? 'text-gray-200' : 'text-gray-700'}`}>
                                                                    {contract.visitFrequency}
                                                                </p>
                                                            </div>
                                                        </div>
                                                        
                                                        <div className="flex justify-between items-center mb-4">
                                                            <div>
                                                                <p className={`text-xs ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>Contract Value</p>
                                                                <p className={`text-lg font-bold ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
                                                                    <FontCurrency amount={contract.contractValue} />
                                                                    {contract.includeVAT && <span className="text-xs ml-2 bg-blue-100 text-blue-800 px-2 py-1 rounded-full">VAT Included</span>}
                                                                </p>
                                                            </div>
                                                            <div>
                                                                <p className={`text-xs ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>Total Value</p>
                                                                <p className={`text-lg font-bold ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
                                                                    <FontCurrency amount={totalValue} />
                                                                    {contract.includeVAT && <span className="text-xs ml-2 bg-blue-100 text-blue-800 px-2 py-1 rounded-full">VAT Included</span>}
                                                                </p>
                                                            </div>
                                                            <div>
                                                                <p className={`text-xs ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>Payment Received</p>
                                                                <p className={`text-lg font-bold ${contract.paymentReceived && contract.paymentReceived > 0 ? 'text-green-600' : 'text-gray-500'}`}>
                                                                    <FontCurrency amount={contract.paymentReceived || 0} />
                                                                </p>
                                                            </div>
                                                            <div>
                                                                <p className={`text-xs ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>Balance</p>
                                                                <p className={`text-lg font-bold ${totalValue - (contract.paymentReceived || 0) > 0 ? 'text-red-600' : 'text-green-600'}`}>
                                                                    <FontCurrency amount={totalValue - (contract.paymentReceived || 0)} />
                                                                </p>
                                                            </div>
                                                        </div>
                                                        
                                                        {/* Action Buttons */}
                                                        <div className="flex space-x-2 mb-4">
                                                            <button
                                                                onClick={(e) => {
                                                                    e.stopPropagation();
                                                                    handleAutoScheduleVisits(contract.id);
                                                                }}
                                                                className="flex items-center px-3 py-1 bg-indigo-500 text-white rounded-lg hover:bg-indigo-600 text-sm"
                                                            >
                                                                <Calendar size={14} className="mr-1" />
                                                                Auto Schedule Visits
                                                            </button>
                                                            <button
                                                                onClick={(e) => {
                                                                    e.stopPropagation();
                                                                    setSelectedContractId(contract.id);
                                                                    setShowPaymentForm(true);
                                                                }}
                                                                className="flex items-center px-3 py-1 bg-purple-500 text-white rounded-lg hover:bg-purple-600 text-sm"
                                                            >
                                                                <FileText size={14} className="mr-1" />
                                                                Record Payment
                                                            </button>
                                                            <button
                                                                onClick={(e) => {
                                                                    e.stopPropagation();
                                                                    setSelectedContractId(contract.id);
                                                                    setShowVariationForm(true);
                                                                }}
                                                                className="flex items-center px-3 py-1 bg-green-500 text-white rounded-lg hover:bg-green-600 text-sm"
                                                            >
                                                                <FileText size={14} className="mr-1" />
                                                                Add Variation
                                                            </button>
                                                        </div>
                                                        
                                                        {/* Expanded Content */}
                                                        <div className="border-t pt-4 mt-4">
                                                            {/* Visits Section */}
                                                            <div className="mb-4">
                                                                <div className="flex justify-between items-center mb-2">
                                                                    <h5 className={`font-medium ${isDarkMode ? 'text-gray-200' : 'text-gray-700'}`}>
                                                                        Scheduled Visits ({contract.visits.length})
                                                                    </h5>
                                                                </div>
                                                                
                                                                {contract.visits.length > 0 ? (
                                                                    <div className="space-y-2 max-h-40 overflow-y-auto">
                                                                        {contract.visits.map((visit: AMCVisit) => (
                                                                            <div 
                                                                                key={visit.id} 
                                                                                className={`flex justify-between items-center p-2 rounded-lg ${
                                                                                    isDarkMode ? 'bg-gray-600/50' : 'bg-gray-100'
                                                                                }`}
                                                                            >
                                                                                <div>
                                                                                    <p className={`text-sm font-medium ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
                                                                                        {visit.scheduledDate}
                                                                                    </p>
                                                                                    <p className={`text-xs ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>
                                                                                        {visit.assignedStaffId ? getStaffName(visit.assignedStaffId) : 'Unassigned'}
                                                                                    </p>
                                                                                </div>
                                                                                <div className="flex items-center space-x-2">
                                                                                    <span className={`px-2 py-1 rounded-full text-xs ${getStatusColor(visit.status)}`}>
                                                                                        {visit.status}
                                                                                    </span>
                                                                                    <button
                                                                                        onClick={(e) => {
                                                                                            e.stopPropagation();
                                                                                            handleEditVisit(visit, contract.id);
                                                                                        }}
                                                                                        className="p-1 text-blue-600 hover:text-blue-800"
                                                                                    >
                                                                                        <Edit3 size={14} />
                                                                                    </button>
                                                                                    <button
                                                                                        onClick={(e) => {
                                                                                            e.stopPropagation();
                                                                                            handleDeleteVisit(visit.id, contract.id);
                                                                                        }}
                                                                                        className="p-1 text-red-600 hover:text-red-800"
                                                                                    >
                                                                                        <Trash2 size={14} />
                                                                                    </button>
                                                                                </div>
                                                                            </div>
                                                                        ))}
                                                                    </div>
                                                                ) : (
                                                                    <p className={`text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>
                                                                        No visits scheduled
                                                                    </p>
                                                                )}
                                                            </div>
                                                            
                                                            {/* Variations Section */}
                                                            <div className="mb-4">
                                                                <div className="flex justify-between items-center mb-2">
                                                                    <h5 className={`font-medium ${isDarkMode ? 'text-gray-200' : 'text-gray-700'}`}>
                                                                        Variations ({contract.variations.length})
                                                                    </h5>
                                                                </div>
                                                                
                                                                {contract.variations.length > 0 ? (
                                                                    <div className="space-y-2 max-h-40 overflow-y-auto">
                                                                        {contract.variations.map((variation: AMCVariation) => (
                                                                            <div 
                                                                                key={variation.id} 
                                                                                className={`flex justify-between items-center p-2 rounded-lg ${
                                                                                    isDarkMode ? 'bg-gray-600/50' : 'bg-gray-100'
                                                                                }`}
                                                                            >
                                                                                <div>
                                                                                    <p className={`text-sm font-medium ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
                                                                                        {variation.description}
                                                                                    </p>
                                                                                    <p className={`text-xs ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>
                                                                                        {variation.date}
                                                                                    </p>
                                                                                </div>
                                                                                <div className="flex items-center space-x-2">
                                                                                    <span className={`px-2 py-1 rounded-full text-xs ${getStatusColor(variation.status)}`}>
                                                                                        {variation.status}
                                                                                    </span>
                                                                                    <span className={`text-sm font-medium ${
                                                                                        variation.type === 'additional' 
                                                                                            ? 'text-green-600' 
                                                                                            : 'text-red-600'
                                                                                    }`}>
                                                                                        <FontCurrency amount={variation.amount} />
                                                                                        {variation.includeVAT && <span className="text-xs ml-1 bg-blue-100 text-blue-800 px-1 py-0.5 rounded-full">VAT</span>}
                                                                                    </span>
                                                                                    <button
                                                                                        onClick={(e) => {
                                                                                            e.stopPropagation();
                                                                                            handleEditVariation(variation, contract.id);
                                                                                        }}
                                                                                        className="p-1 text-blue-600 hover:text-blue-800"
                                                                                    >
                                                                                        <Edit3 size={14} />
                                                                                    </button>
                                                                                    <button
                                                                                        onClick={(e) => {
                                                                                            e.stopPropagation();
                                                                                            handleDeleteVariation(variation.id, contract.id);
                                                                                        }}
                                                                                        className="p-1 text-red-600 hover:text-red-800"
                                                                                    >
                                                                                        <Trash2 size={14} />
                                                                                    </button>
                                                                                </div>
                                                                            </div>
                                                                        ))}
                                                                    </div>
                                                                ) : (
                                                                    <p className={`text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>
                                                                        No variations added
                                                                    </p>
                                                                )}
                                                            </div>

                                                            {/* AMC Invoices Section */}
                                                            <div className="mb-4">
                                                                <div className="flex justify-between items-center mb-2">
                                                                    <h5 className={`font-medium ${isDarkMode ? 'text-gray-200' : 'text-gray-700'}`}>
                                                                        AMC Invoices ({contractInvoices.length})
                                                                    </h5>
                                                                </div>

                                                                {contractInvoices.length > 0 ? (
                                                                    <div className="space-y-2 max-h-44 overflow-y-auto">
                                                                        {contractInvoices.map((inv) => {
                                                                            const amount = Number(inv.netTotal ?? inv.net_total ?? 0);
                                                                            const status = String(inv.status || 'draft').toLowerCase();
                                                                            const canMarkPaid = status !== 'paid' && status !== 'cancelled';
                                                                            const statusClass =
                                                                                status === 'paid'
                                                                                    ? 'bg-green-100 text-green-800'
                                                                                    : status === 'cancelled'
                                                                                        ? 'bg-gray-100 text-gray-700'
                                                                                        : status === 'issued'
                                                                                            ? 'bg-amber-100 text-amber-800'
                                                                                            : 'bg-blue-100 text-blue-800';
                                                                            return (
                                                                                <div
                                                                                    key={inv.id}
                                                                                    className={`flex justify-between items-center p-2 rounded-lg ${isDarkMode ? 'bg-gray-600/50' : 'bg-gray-100'}`}
                                                                                >
                                                                                    <div>
                                                                                        <p className={`text-sm font-medium ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
                                                                                            {inv.invoiceNo || inv.id} - <FontCurrency amount={amount} />
                                                                                        </p>
                                                                                        <p className={`text-xs ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>
                                                                                            {inv.invoiceDate || '-'}
                                                                                        </p>
                                                                                    </div>
                                                                                    <div className="flex items-center space-x-2">
                                                                                        <span className={`px-2 py-1 rounded-full text-xs ${statusClass}`}>
                                                                                            {status}
                                                                                        </span>
                                                                                        <button
                                                                                            onClick={(e) => {
                                                                                                e.stopPropagation();
                                                                                                void handleMarkInvoicePaid(inv, contract.id);
                                                                                            }}
                                                                                            disabled={!canMarkPaid}
                                                                                            className={`px-2 py-1 rounded text-xs ${
                                                                                                canMarkPaid
                                                                                                    ? 'bg-blue-500 text-white hover:bg-blue-600'
                                                                                                    : 'bg-gray-300 text-gray-600 cursor-not-allowed'
                                                                                            }`}
                                                                                        >
                                                                                            Mark Paid
                                                                                        </button>
                                                                                    </div>
                                                                                </div>
                                                                            );
                                                                        })}
                                                                    </div>
                                                                ) : (
                                                                    <p className={`text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>
                                                                        No linked AMC invoices
                                                                    </p>
                                                                )}
                                                            </div>

                                                            {/* Payments Section */}
                                                            <div>
                                                                <div className="flex justify-between items-center mb-2">
                                                                    <h5 className={`font-medium ${isDarkMode ? 'text-gray-200' : 'text-gray-700'}`}>
                                                                        Payment History ({contract.payments?.length || 0})
                                                                    </h5>
                                                                </div>
                                                                
                                                                {contract.payments && contract.payments.length > 0 ? (
                                                                    <div className="space-y-2 max-h-40 overflow-y-auto">
                                                                        {contract.payments.map((payment: AMCPayment) => (
                                                                            <div 
                                                                                key={payment.id} 
                                                                                className={`flex justify-between items-center p-2 rounded-lg ${
                                                                                    isDarkMode ? 'bg-gray-600/50' : 'bg-gray-100'
                                                                                }`}
                                                                            >
                                                                                <div>
                                                                                    <p className={`text-sm font-medium ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
                                                                                        <FontCurrency amount={payment.amount} />
                                                                                        {payment.includeVAT && payment.baseAmount && payment.vatAmount && (
                                                                                            <span className="text-xs ml-1 bg-blue-100 text-blue-800 px-1 py-0.5 rounded-full">
                                                                                                {`(${payment.baseAmount.toFixed(2)} + ${payment.vatAmount.toFixed(2)} VAT)`}
                                                                                            </span>
                                                                                        )}
                                                                                    </p>
                                                                                    <p className={`text-xs ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>
                                                                                        {payment.date} - {payment.receiptNumber || 'No receipt'}
                                                                                    </p>
                                                                                </div>
                                                                                <div className="flex items-center space-x-2">
                                                                                    <span className={`text-sm ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>
                                                                                        {payment.description || 'No description'}
                                                                                    </span>
                                                                                    {payment.includeVAT && (
                                                                                        <span className="text-xs bg-blue-100 text-blue-800 px-1 py-0.5 rounded-full">
                                                                                            VAT
                                                                                        </span>
                                                                                    )}
                                                                                    <button
                                                                                        onClick={(e) => {
                                                                                            e.stopPropagation();
                                                                                            handleEditPayment(payment, contract.id);
                                                                                        }}
                                                                                        className="p-1 text-blue-600 hover:text-blue-800"
                                                                                    >
                                                                                        <Edit3 size={14} />
                                                                                    </button>
                                                                                    <button
                                                                                        onClick={(e) => {
                                                                                            e.stopPropagation();
                                                                                            handleDeletePayment(payment.id, contract.id);
                                                                                        }}
                                                                                        className="p-1 text-red-600 hover:text-red-800"
                                                                                    >
                                                                                        <Trash2 size={14} />
                                                                                    </button>
                                                                                </div>
                                                                            </div>
                                                                        ))}
                                                                    </div>
                                                                ) : (
                                                                    <p className={`text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>
                                                                        No payments recorded
                                                                    </p>
                                                                )}
                                                            </div>
                                                        </div>
                                                    </>
                                                )}
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        ))}
                    </div>
                ) : (
                    <div className="text-center py-8">
                        <AlertCircle size={48} className={`mx-auto mb-3 ${isDarkMode ? 'text-gray-600' : 'text-gray-300'}`} />
                        <p className={`text-lg ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>
                            No active AMC contracts found
                        </p>
                        <button
                            onClick={() => setShowContractForm(true)}
                            className="mt-4 bg-blue-500 text-white px-4 py-2 rounded-lg hover:bg-blue-600 transition-colors"
                        >
                            Add your first AMC contract
                        </button>
                    </div>
                )}
            </div>

            {/* Upcoming Visits Section */}
            <div className={`rounded-3xl shadow-xl border p-6 ${
                isDarkMode 
                    ? 'bg-gray-800/80 backdrop-blur-sm border-gray-700/50' 
                    : 'bg-white/80 backdrop-blur-sm border-white/20'
            }`}>
                <h2 className={`text-xl font-bold mb-4 ${isDarkMode ? 'text-gray-100' : 'text-gray-900'}`}>
                    Upcoming Visits
                </h2>
                
                {upcomingVisits.length > 0 ? (
                    <div className="space-y-3">
                        {upcomingVisits.map(visit => (
                            <div 
                                key={visit.id} 
                                className={`flex justify-between items-center p-4 rounded-lg ${
                                    isDarkMode ? 'bg-gray-700/50' : 'bg-gray-100'
                                }`}
                            >
                                <div>
                                    <p className={`font-medium ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
                                        {visit.vendorName} - {visit.contractNumber}
                                    </p>
                                    <p className={`text-sm ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>
                                        {visit.scheduledDate} - {visit.assignedStaffId ? getStaffName(visit.assignedStaffId) : 'Unassigned'}
                                    </p>
                                </div>
                                <div className="flex items-center space-x-2">
                                    <span className={`px-2 py-1 rounded-full text-xs ${getStatusColor(visit.status)}`}>
                                        {visit.status}
                                    </span>
                                    <button
                                        onClick={() => {
                                            // Find the contract for this visit
                                            const contract = amcContracts.find(c => c.id === visit.contractId);
                                            if (contract) {
                                                handleEditVisit(
                                                    contract.visits.find(v => v.id === visit.id)!, 
                                                    visit.contractId
                                                );
                                            }
                                        }}
                                        className="p-1 text-blue-600 hover:text-blue-800"
                                    >
                                        <Edit3 size={16} />
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                ) : (
                    <div className="text-center py-4">
                        <Calendar size={48} className={`mx-auto mb-3 ${isDarkMode ? 'text-gray-600' : 'text-gray-300'}`} />
                        <p className={`text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>
                            No upcoming visits scheduled
                        </p>
                    </div>
                )}
            </div>

            {/* Upcoming Contract Renewals Section */}
            <div className={`rounded-3xl shadow-xl border p-6 mt-8 ${
                isDarkMode 
                    ? 'bg-gray-800/80 backdrop-blur-sm border-gray-700/50' 
                    : 'bg-white/80 backdrop-blur-sm border-white/20'
            }`}>
                <h2 className={`text-xl font-bold mb-4 ${isDarkMode ? 'text-gray-100' : 'text-gray-900'}`}>
                    Upcoming Contract Renewals
                </h2>
                
                {upcomingRenewals.length > 0 ? (
                    <div className="space-y-3">
                        {upcomingRenewals.map(contract => {
                            const vendorName = getVendorName(contract.vendorId);
                            const renewalDate = new Date(contract.renewalDate);
                            const today = new Date();
                            const diffTime = renewalDate.getTime() - today.getTime();
                            const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
                            
                            return (
                                <div 
                                    key={contract.id} 
                                    className={`flex justify-between items-center p-4 rounded-lg ${
                                        isDarkMode ? 'bg-gray-700/50' : 'bg-gray-100'
                                    }`}
                                >
                                    <div>
                                        <p className={`font-medium ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
                                            {contract.contractNumber} - {vendorName}
                                        </p>
                                        <p className={`text-sm ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>
                                            Renewal Date: {contract.renewalDate} - {diffDays} days remaining
                                        </p>
                                    </div>
                                    <div className="flex items-center space-x-2">
                                        <span className={`px-2 py-1 rounded-full text-xs font-semibold ${getRenewalStatusColor(contract.renewalDate)}`}>
                                            {diffDays <= 0 ? 'Expired' : 
                                             diffDays <= 10 ? 'Urgent' : 
                                             diffDays <= 30 ? 'Soon' : 'Upcoming'}
                                        </span>
                                        <button
                                            onClick={() => handleEditContract(contract)}
                                            className="p-1 text-blue-600 hover:text-blue-800"
                                        >
                                            <Edit3 size={16} />
                                        </button>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                ) : (
                    <div className="text-center py-4">
                        <Calendar size={48} className={`mx-auto mb-3 ${isDarkMode ? 'text-gray-600' : 'text-gray-300'}`} />
                        <p className={`text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>
                            No upcoming contract renewals in the next 60 days
                        </p>
                    </div>
                )}
            </div>



            {/* Expired Contracts Section */}
            <div className={`rounded-3xl shadow-xl border p-6 mt-8 ${
                isDarkMode 
                    ? 'bg-gray-800/80 backdrop-blur-sm border-gray-700/50' 
                    : 'bg-white/80 backdrop-blur-sm border-white/20'
            }`}>
                <h2 className={`text-xl font-bold mb-4 ${isDarkMode ? 'text-gray-100' : 'text-gray-900'}`}>
                    Expired Contracts
                </h2>
                
                {expiredContracts.length > 0 ? (
                    <div className="space-y-3">
                        {expiredContracts.map(contract => {
                            const vendorName = getVendorName(contract.vendorId);
                            const renewalDate = new Date(contract.renewalDate);
                            const today = new Date();
                            const diffTime = today.getTime() - renewalDate.getTime();
                            const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
                            
                            return (
                                <div 
                                    key={contract.id} 
                                    className={`flex justify-between items-center p-4 rounded-lg ${
                                        isDarkMode ? 'bg-gray-700/50' : 'bg-red-50'
                                    }`}
                                >
                                    <div>
                                        <p className={`font-medium ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
                                            {contract.contractNumber} - {vendorName}
                                        </p>
                                        <p className={`text-sm ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>
                                            Expired: {contract.renewalDate} - {diffDays} days ago
                                        </p>
                                    </div>
                                    <div className="flex items-center space-x-2">
                                        <span className={`px-2 py-1 rounded-full text-xs font-semibold bg-red-100 text-red-800`}>
                                            Expired
                                        </span>
                                        <button
                                            onClick={() => handleEditContract(contract)}
                                            className="p-1 text-blue-600 hover:text-blue-800"
                                        >
                                            <Edit3 size={16} />
                                        </button>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                ) : (
                    <div className="text-center py-4">
                        <Calendar size={48} className={`mx-auto mb-3 ${isDarkMode ? 'text-gray-600' : 'text-gray-300'}`} />
                        <p className={`text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>
                            No expired contracts
                        </p>
                    </div>
                )}
            </div>
        </div>
    );
};

export default AMC;

