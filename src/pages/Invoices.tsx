import React, { useState, useMemo, useEffect } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { 
  Plus, 
  Trash2, 
  Printer, 
  Building2, 
  Hash, 
  Settings,
  History,
  Layout
} from 'lucide-react';
import { clsx, type ClassValue } from 'clsx';
import { useAppContext } from '../contexts/AppContext';
import { RiyalSymbol } from '../components/Currency';

function cn(...inputs: ClassValue[]) {
  return clsx(inputs);
}

function formatAmount(value: number) {
  return value.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
}

function formatRiyal(value: string) {
  const num = Number.parseFloat(String(value || '').replace(/,/g, ''));
  if (!Number.isFinite(num)) return '---';
  return formatAmount(num);
}

// --- ZATCA QR Logic ---
function toTLV(tag: number, value: string) {
  const encoder = new TextEncoder();
  const valBytes = encoder.encode(value);
  const tagBytes = new Uint8Array([tag]);
  const lenBytes = new Uint8Array([valBytes.length]);
  const combined = new Uint8Array(tagBytes.length + lenBytes.length + valBytes.length);
  combined.set(tagBytes);
  combined.set(lenBytes, tagBytes.length);
  combined.set(valBytes, tagBytes.length + lenBytes.length);
  return combined;
}

function generateZatcaQR(sellerName: string, vatNumber: string, timestamp: string, total: string, vatTotal: string) {
  try {
    const tlv1 = toTLV(1, sellerName);
    const tlv2 = toTLV(2, vatNumber);
    const tlv3 = toTLV(3, timestamp);
    const tlv4 = toTLV(4, total);
    const tlv5 = toTLV(5, vatTotal);
    
    const totalLen = tlv1.length + tlv2.length + tlv3.length + tlv4.length + tlv5.length;
    const combined = new Uint8Array(totalLen);
    let offset = 0;
    [tlv1, tlv2, tlv3, tlv4, tlv5].forEach(tlv => {
      combined.set(tlv, offset);
      offset += tlv.length;
    });
    
    const binaryString = Array.from(combined).map(b => String.fromCharCode(b)).join('');
    return btoa(binaryString);
  } catch (e) {
    console.error('QR Generation Error:', e);
    return '';
  }
}

interface InvoicesProps {
  isDarkMode?: boolean;
}

// --- Types ---
interface InvoiceItem {
  id: string;
  code: string;
  description: string;
  descriptionAr?: string;
  uom: string;
  quantity: number;
  unitPrice: number;
  vatRate: number;
}

interface InvoiceData {
  projectId: string;
  documentType: 'invoice' | 'credit_note' | 'debit_note';
  invoiceNo: string;
  invoiceDate: string;
  invoiceTime: string;
  invoiceType: 'tax' | 'proforma';
  customerPoNo: string;
  referenceInvoiceNo: string;
  noteReason: string;
  agreementNo: string;
  vendorNo: string;
  periodFrom: string;
  periodTo: string;
  orderNo: string;
  deliveryDate: string;
  paymentTerm: string;
  deliveryNoteNo: string;
    
  customerNo: string;
  customerName: string;
  customerAddress: string;
  customerVat: string;
  
  items: InvoiceItem[];
  status?: 'draft' | 'issued' | 'paid' | 'cancelled';
}

interface StoredInvoice extends InvoiceData {
  id: string;
  subtotal?: number;
  vatTotal?: number;
  netTotal?: number;
}

function getDocumentPrefix(documentType: InvoiceData['documentType'], dateStr: string) {
  const d = dateStr ? new Date(dateStr) : new Date();
  const basePrefix = documentType === 'credit_note'
    ? 'CN'
    : documentType === 'debit_note'
      ? 'DN'
      : 'INV';
  if (Number.isNaN(d.getTime())) return `${basePrefix}-0000`;
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yy = String(d.getFullYear()).slice(-2);
  return `${basePrefix}-${mm}${yy}`;
}

function nextInvoiceSequence(saved: StoredInvoice[], prefix: string) {
  let maxSeq = 0;
  const prefixWithDash = `${prefix}-`;
  for (const inv of saved) {
    const no = String(inv.invoiceNo || '');
    if (!no.startsWith(prefixWithDash)) continue;
    const tail = no.slice(prefixWithDash.length);
    const num = parseInt(tail, 10);
    if (Number.isFinite(num) && num > maxSeq) maxSeq = num;
  }
  const next = Math.max(maxSeq + 1, 501);
  return String(next).padStart(4, '0');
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

const COMPANY_DETAILS = {
  nameEn: "Quick Safety Est.",
  nameAr: "البيانات الأساسية للسجل التجاري",
  typeEn: "A Limited Liability Company",
  typeAr: "شركة ذات مسؤولية محدودة",
  vatNumber: "314558501500003",
  addressEn: "7854 Al Fawwaz St, Irqah Dist\nRiyadh, Kingdom of Saudi Arabia",
  addressAr: "٧٨٥٤ شارع الفواز، حي عرقة\nالرياض، المملكة العربية السعودية",
  crNo: "7053350497",
  poBox: "12543",
  TIN: "3145585015",
  email: "info@bluearrowglobal.com",
  website: "www.bluearrowglobal.com",
  bankName: "Al Rajhi",
  branchName: "Al Rawdah",
  accountName: "AYOOB NADUKKANCHIRA",
  accountNo: "077020010006083268186",
  iban: "SA44 8000 0857 6080 1326 8186",
  swiftCode: "RJHISARI"
};

const DOCUMENT_TYPE_META: Record<InvoiceData['documentType'], { label: string; shortLabel: string; labelAr: string }> = {
  invoice: { label: 'Invoice', shortLabel: 'Invoice', labelAr: 'فاتورة' },
  credit_note: { label: 'Credit Note', shortLabel: 'Credit', labelAr: 'إشعار دائن' },
  debit_note: { label: 'Debit Note', shortLabel: 'Debit', labelAr: 'إشعار مدين' }
};

const Invoices: React.FC<InvoicesProps> = ({ isDarkMode = false }) => {
  const { projects, amcContracts, vendors } = useAppContext();
  const [billingType, setBillingType] = useState<'project' | 'amc'>('project');
  const [savedInvoices, setSavedInvoices] = useState<StoredInvoice[]>([]);
  const [reviewQuery, setReviewQuery] = useState('');
  const lastAutoInvoiceNoRef = React.useRef<string>('');
  const [autoTranslateItems, setAutoTranslateItems] = useState(true);
  const [invoice, setInvoice] = useState<InvoiceData>({
    projectId: '',
    documentType: 'invoice',
    invoiceNo: '',
    invoiceDate: new Date().toISOString().split('T')[0],
    invoiceTime: new Date().toTimeString().slice(0, 5),
    invoiceType: 'tax',
    customerPoNo: '',
    referenceInvoiceNo: '',
    noteReason: '',
    agreementNo: '',
    vendorNo: '',
    periodFrom: '',
    periodTo: '',
    orderNo: '',
    deliveryDate: '',
    paymentTerm: '',
    deliveryNoteNo: '',
        
    customerNo: '',
    customerName: '',
    customerAddress: '',
    customerVat: '',
    
    items: [
      { id: '1', code: 'SRV-01', description: 'Consultancy Services', uom: 'Job', quantity: 1, unitPrice: 5000, vatRate: 15 }
    ],
    status: 'draft'
  });

  const loadSavedInvoices = async () => {
    for (const base of API_CANDIDATES) {
      try {
        const res = await fetch(`${base}/invoices.php`);
        const raw = await res.text().catch(() => '');
        const ct = String(res.headers.get('content-type') || '').toLowerCase();
        const looksHtml = ct.includes('text/html') || /^\s*<!doctype html/i.test(raw) || /^\s*<html/i.test(raw);
        if (!res.ok || looksHtml) continue;
        const rows: StoredInvoice[] = raw ? JSON.parse(raw) : [];
        setSavedInvoices(Array.isArray(rows) ? rows : []);
        return;
      } catch {
        // try next endpoint
      }
    }
    setSavedInvoices([]);
  };

  useEffect(() => {
    void loadSavedInvoices();
  }, []);

  useEffect(() => {
    const prefix = getDocumentPrefix(invoice.documentType, invoice.invoiceDate);
    const nextSeq = nextInvoiceSequence(savedInvoices, prefix);
    const nextNo = `${prefix}-${nextSeq}`;
    const current = String(invoice.invoiceNo || '');
    if (current === '' || current === lastAutoInvoiceNoRef.current) {
      lastAutoInvoiceNoRef.current = nextNo;
      setInvoice((prev) => ({ ...prev, invoiceNo: nextNo }));
    }
  }, [invoice.documentType, invoice.invoiceDate, savedInvoices]);

  const selectedProject = billingType === 'project'
    ? projects.find((p) => p.id === invoice.projectId)
    : null;
  const selectedAmc = billingType === 'amc'
    ? amcContracts.find((a) => a.id === invoice.projectId)
    : null;
  const selectedReferenceDisplay = billingType === 'project'
    ? String(selectedProject?.id || invoice.projectId || '---')
    : String(selectedAmc?.contractNumber || selectedAmc?.id || invoice.projectId || '---');

  useEffect(() => {
    const vendorId = selectedProject?.clientId || selectedAmc?.vendorId || '';
    const vendor = vendors.find((v) => String(v.id) === String(vendorId));
    if (!vendor) return;

    setInvoice((prev) => ({
      ...prev,
      customerNo: String((vendor as any).commercialRegistration || prev.customerNo || ''),
      vendorNo: String(vendor.id || ''),
      customerName: String(vendor.company || ''),
      customerAddress: String(vendor.address || ''),
      customerVat: String(vendor.vatNumber || ''),
      customerPoNo: billingType === 'project'
        ? String((selectedProject as any)?.poNumber || prev.customerPoNo || '')
        : String(selectedAmc?.contractNumber || selectedAmc?.id || prev.customerPoNo || '')
    }));
  }, [billingType, invoice.projectId, projects, amcContracts, vendors]);

  const totals = useMemo(() => {
    const sign = invoice.documentType === 'credit_note' ? -1 : 1;
    const rawSubtotal = invoice.items.reduce((acc, item) => acc + (item.quantity * item.unitPrice), 0) * sign;
    const vatTotal = invoice.items.reduce((acc, item) => acc + ((item.quantity * item.unitPrice) * (item.vatRate / 100)), 0) * sign;
    const netTotal = rawSubtotal + vatTotal;
    
    return {
      subtotal: rawSubtotal,
      vatTotal,
      netTotal
    };
  }, [invoice]);

  const qrValue = useMemo(() => {
    if (invoice.invoiceType === 'proforma') return '';
    const safeTime = invoice.invoiceTime ? `${invoice.invoiceTime}:00` : '12:00:00';
    const timestamp = `${invoice.invoiceDate}T${safeTime}+03:00`;
    return generateZatcaQR(
      COMPANY_DETAILS.nameEn,
      COMPANY_DETAILS.vatNumber,
      timestamp,
      totals.netTotal.toFixed(2),
      totals.vatTotal.toFixed(2)
    );
  }, [invoice.invoiceDate, invoice.invoiceTime, invoice.invoiceType, totals]);

  const invoiceDateTimeDisplay = useMemo(() => {
    if (!invoice.invoiceDate) return '---';
    if (!invoice.invoiceTime) return invoice.invoiceDate;
    return `${invoice.invoiceDate} ${invoice.invoiceTime}`;
  }, [invoice.invoiceDate, invoice.invoiceTime]);

  const documentMeta = DOCUMENT_TYPE_META[invoice.documentType];
  const documentHeading = invoice.invoiceType === 'proforma'
    ? `Proforma ${documentMeta.label} ${documentMeta.labelAr}`
    : `Tax ${documentMeta.label} ${documentMeta.labelAr}`;
  const savedDocumentLabel = (documentType?: string) =>
    DOCUMENT_TYPE_META[(documentType as InvoiceData['documentType']) || 'invoice']?.shortLabel || 'Invoice';

  const addItem = () => {
    setInvoice(prev => ({
      ...prev,
      items: [...prev.items, { id: Date.now().toString(), code: '', description: '', descriptionAr: '', uom: 'pcs', quantity: 1, unitPrice: 0, vatRate: 15 }]
    }));
  };

  const removeItem = (id: string) => {
    setInvoice(prev => ({
      ...prev,
      items: prev.items.filter(item => item.id !== id)
    }));
  };

  const updateItem = (id: string, field: keyof InvoiceItem, value: string | number) => {
    setInvoice(prev => ({
      ...prev,
      items: prev.items.map(item => {
        if (item.id !== id) return item;
        const next: InvoiceItem = { ...item, [field]: value } as InvoiceItem;
        if (field === 'description' && autoTranslateItems) {
          next.descriptionAr = translateToArabic(String(value || ''));
        }
        return next;
      })
    }));
  };

  const translateToArabic = (text: string) => {
    if (!text) return '';
    const glossary: Record<string, string> = {
      "consultancy": "استشارات",
      "services": "خدمات",
      "service": "خدمة",
      "maintenance": "صيانة",
      "repair": "إصلاح",
      "installation": "تركيب",
      "supply": "توريد",
      "equipment": "معدات",
      "materials": "مواد",
      "software": "برمجيات",
      "support": "دعم",
      "training": "تدريب",
      "design": "تصميم",
      "project": "مشروع",
      "work": "أعمال",
      "job": "عمل",
      "contract": "عقد",
      "monthly": "شهري",
      "annual": "سنوي",
      "report": "تقرير",
      "invoice": "فاتورة"
    };
    const tokens = text.split(/(\s+|[.,;:/()-])/);
    const translated = tokens.map((t) => {
      const key = t.toLowerCase();
      return glossary[key] ? glossary[key] : t;
    }).join('');
    return translated;
  };

  useEffect(() => {
    if (!autoTranslateItems) return;
    setInvoice((prev) => ({
      ...prev,
      items: prev.items.map((item) => ({
        ...item,
        descriptionAr: item.descriptionAr || translateToArabic(item.description || '')
      }))
    }));
  }, [autoTranslateItems]);

  const saveInvoice = async (status: 'draft' | 'issued' | 'paid' | 'cancelled' = 'draft') => {
    if (!invoice.projectId) {
      throw new Error('Please select project or AMC before generating invoice');
    }

    const payload = {
      ...invoice,
      status,
      subtotal: totals.subtotal,
      vatTotal: totals.vatTotal,
      netTotal: totals.netTotal
    };

    let lastErr = '';
    for (const base of API_CANDIDATES) {
      try {
        const res = await fetch(`${base}/invoices.php`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        const raw = await res.text().catch(() => '');
        if (!res.ok) {
          lastErr = raw || `HTTP ${res.status}`;
          continue;
        }
        await loadSavedInvoices();
        return;
      } catch (e: any) {
        lastErr = e?.message || String(e);
      }
    }
    throw new Error(lastErr || 'Failed to save invoice');
  };

  const handleGenerateInvoice = async () => {
    try {
      await saveInvoice('issued');
      if (window.electronAPI?.printPage) {
        await window.electronAPI.printPage();
      } else {
        window.print();
      }
    } catch (e: any) {
      window.alert(e?.message || String(e));
    }
  };

  const handlePrintInvoice = async () => {
    if (window.electronAPI?.printPage) {
      const result = await window.electronAPI.printPage();
      if (!result?.success && result?.error) {
        window.alert(result.error);
      }
      return;
    }
    window.print();
  };

  const loadInvoiceForReview = (inv: StoredInvoice) => {
    const maybeProject = projects.some((p) => p.id === inv.projectId);
    const maybeAmc = amcContracts.some((a) => a.id === inv.projectId);
    if (maybeProject) setBillingType('project');
    if (!maybeProject && maybeAmc) setBillingType('amc');
    lastAutoInvoiceNoRef.current = '';

    setInvoice({
      projectId: inv.projectId || '',
      documentType: (inv as any).documentType === 'credit_note' || (inv as any).documentType === 'debit_note'
        ? (inv as any).documentType
        : 'invoice',
      invoiceNo: inv.invoiceNo || '',
      invoiceDate: inv.invoiceDate || new Date().toISOString().split('T')[0],
      invoiceTime: inv.invoiceTime || new Date().toTimeString().slice(0, 5),
      invoiceType: (inv as any).invoiceType === 'proforma' ? 'proforma' : 'tax',
      customerPoNo: inv.customerPoNo || '',
      referenceInvoiceNo: (inv as any).referenceInvoiceNo || '',
      noteReason: (inv as any).noteReason || '',
      agreementNo: inv.agreementNo || '',
      vendorNo: inv.vendorNo || '',
      periodFrom: inv.periodFrom || '',
      periodTo: inv.periodTo || '',
      orderNo: inv.orderNo || '',
      deliveryDate: inv.deliveryDate || '',
      paymentTerm: inv.paymentTerm || 'ADV',
      deliveryNoteNo: inv.deliveryNoteNo || '',
      customerNo: inv.customerNo || '',
      customerName: inv.customerName || '',
      customerAddress: inv.customerAddress || '',
      customerVat: inv.customerVat || '',
      items: Array.isArray(inv.items) && inv.items.length > 0 ? inv.items : [
        { id: '1', code: 'SRV-01', description: 'Consultancy Services', uom: 'Job', quantity: 1, unitPrice: 5000, vatRate: 15 }
      ],
      status: inv.status || 'draft'
    });
  };

  const handleDeleteInvoice = async (id: string) => {
    const invoiceId = String(id || '').trim();
    if (!invoiceId) return;
    if (!window.confirm('Delete this invoice? This cannot be undone.')) return;
    let lastErr = '';
    for (const base of API_CANDIDATES) {
      try {
        const res = await fetch(`${base}/invoices.php?id=${encodeURIComponent(invoiceId)}`, {
          method: 'DELETE'
        });
        const raw = await res.text().catch(() => '');
        if (!res.ok) {
          lastErr = raw || `HTTP ${res.status}`;
          continue;
        }
        await loadSavedInvoices();
        return;
      } catch (e: any) {
        lastErr = e?.message || String(e);
      }
    }
    window.alert(lastErr || 'Failed to delete invoice');
  };

  const filteredSavedInvoices = savedInvoices.filter((inv) => {
    const q = reviewQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      String(inv.invoiceNo || '').toLowerCase().includes(q) ||
      String(inv.customerName || '').toLowerCase().includes(q) ||
      String(inv.projectId || '').toLowerCase().includes(q) ||
      String((inv as any).documentType || '').toLowerCase().includes(q) ||
      String((inv as any).referenceInvoiceNo || '').toLowerCase().includes(q) ||
      String(inv.status || '').toLowerCase().includes(q)
    );
  });

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans selection:bg-blue-100">
      {/* Control Panel */}
      <header className="sticky top-0 z-50 bg-white/80 backdrop-blur-md border-b border-slate-200 px-6 py-3 print:hidden">
        <div className="max-w-[1400px] mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 bg-blue-600 rounded-lg flex items-center justify-center text-white shadow-lg shadow-blue-200">
              <Layout size={20} />
            </div>
            <div>
              <h1 className="font-bold text-sm tracking-tight">Invoice Designer</h1>
              <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest">Bilingual ZATCA System</p>
            </div>
          </div>
          <button 
            onClick={() => { void saveInvoice('draft'); }}
            className="flex items-center gap-2 px-4 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-sm font-bold transition-all active:scale-95 shadow-md shadow-emerald-100 cursor-pointer"
          >
            <span>Save Draft</span>
          </button>
          <button 
            onClick={() => { void handleGenerateInvoice(); }}
            className="flex items-center gap-2 px-4 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-bold transition-all active:scale-95 shadow-md shadow-blue-100 cursor-pointer"
          >
            <Printer size={16} />
            <span>Generate</span>
          </button>
          <button 
            onClick={() => { void handlePrintInvoice(); }}
            className="flex items-center gap-2 px-4 py-1.5 bg-slate-700 hover:bg-slate-800 text-white rounded-lg text-sm font-bold transition-all active:scale-95 shadow-md cursor-pointer"
          >
            <Printer size={16} />
            <span>Print</span>
          </button>
        </div>
      </header>

      <main className="max-w-[1400px] mx-auto p-6 grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Editor */}
        <aside className="lg:col-span-4 space-y-4 print:hidden">
          <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-[11px] font-bold text-slate-500 uppercase tracking-widest">Saved Invoices</p>
              <button
                onClick={() => { void loadSavedInvoices(); }}
                className="px-2 py-1 text-[10px] font-semibold bg-slate-100 hover:bg-slate-200 rounded"
              >
                Refresh
              </button>
            </div>
            <input
              type="text"
              value={reviewQuery}
              onChange={(e) => setReviewQuery(e.target.value)}
              placeholder="Search invoice/customer/status"
              className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium outline-none focus:border-blue-500"
            />
            <div className="max-h-48 overflow-y-auto space-y-2">
              {filteredSavedInvoices.length > 0 ? filteredSavedInvoices.map((inv) => (
                <div
                  key={inv.id}
                  className="w-full text-left p-2 rounded-lg border border-slate-200 hover:bg-slate-50"
                >
                  <div className="flex justify-between items-center">
                    <button
                      onClick={() => loadInvoiceForReview(inv)}
                      className="text-xs font-bold text-slate-900"
                    >
                      {inv.invoiceNo || inv.id}
                    </button>
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-blue-50 text-blue-700">
                        {savedDocumentLabel((inv as any).documentType)}
                      </span>
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">{inv.status || 'draft'}</span>
                      <button
                        onClick={() => handleDeleteInvoice(inv.id)}
                        className="text-[10px] px-2 py-0.5 rounded-full bg-red-50 text-red-600 hover:bg-red-100"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                  <button onClick={() => loadInvoiceForReview(inv)} className="text-left w-full">
                    <p className="text-[11px] text-slate-600">{inv.invoiceDate || '-'} | {inv.projectId || '-'}</p>
                    <p className="text-[11px] text-slate-500">{inv.customerName || 'No customer'}</p>
                  </button>
                </div>
              )) : (
                <p className="text-xs text-slate-500">No saved invoices.</p>
              )}
            </div>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-6">
            <div className="flex items-center gap-2 text-blue-600 font-bold uppercase text-[10px] tracking-widest">
              <Settings size={12} />
              <span>General Information</span>
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase">Invoice No</label>
                <input type="text" value={invoice.invoiceNo} onChange={e => setInvoice({...invoice, invoiceNo: e.target.value})} className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium outline-none focus:border-blue-500" />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase">Document Type</label>
                <select
                  value={invoice.documentType}
                  onChange={(e) => setInvoice({ ...invoice, documentType: e.target.value as InvoiceData['documentType'] })}
                  className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium outline-none focus:border-blue-500"
                >
                  <option value="invoice">Invoice</option>
                  <option value="credit_note">Credit Note</option>
                  <option value="debit_note">Debit Note</option>
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase">Invoice Type</label>
                <select
                  value={invoice.invoiceType}
                  onChange={(e) => setInvoice({ ...invoice, invoiceType: e.target.value as InvoiceData['invoiceType'] })}
                  className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium outline-none focus:border-blue-500"
                >
                  <option value="tax">Tax Invoice</option>
                  <option value="proforma">Proforma Invoice</option>
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase">Invoice Date & Time</label>
                <input type="date" value={invoice.invoiceDate} onChange={e => setInvoice({...invoice, invoiceDate: e.target.value})} className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium outline-none focus:border-blue-500" />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase">Time</label>
                <input type="time" value={invoice.invoiceTime} onChange={e => setInvoice({...invoice, invoiceTime: e.target.value})} className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium outline-none focus:border-blue-500" />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase">Customer PO No</label>
                <input type="text" value={invoice.customerPoNo} onChange={e => setInvoice({...invoice, customerPoNo: e.target.value})} className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium outline-none focus:border-blue-500" />
              </div>
              {invoice.documentType !== 'invoice' && (
                <>
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-400 uppercase">Reference Invoice No</label>
                    <input type="text" value={invoice.referenceInvoiceNo} onChange={e => setInvoice({...invoice, referenceInvoiceNo: e.target.value})} className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium outline-none focus:border-blue-500" />
                  </div>
                  <div className="space-y-1 col-span-2">
                    <label className="text-[10px] font-bold text-slate-400 uppercase">Note Reason</label>
                    <textarea value={invoice.noteReason} onChange={e => setInvoice({...invoice, noteReason: e.target.value})} rows={3} className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium outline-none focus:border-blue-500 resize-y" />
                  </div>
                </>
              )}
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase">Type</label>
                <select
                  value={billingType}
                  onChange={e => {
                    const nextType = e.target.value as 'project' | 'amc';
                    setBillingType(nextType);
                    setInvoice({ ...invoice, projectId: '' });
                  }}
                  className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium outline-none focus:border-blue-500"
                >
                  <option value="project">Project</option>
                  <option value="amc">AMC</option>
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase">{billingType === 'project' ? 'Project' : 'AMC Contract'}</label>
                <select
                  value={invoice.projectId}
                  onChange={e => setInvoice({ ...invoice, projectId: e.target.value })}
                  className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium outline-none focus:border-blue-500"
                >
                  <option value="">{billingType === 'project' ? 'Select Project' : 'Select AMC'}</option>
                  {billingType === 'project'
                    ? projects.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.id} - {p.name}
                        </option>
                      ))
                    : amcContracts.map((a) => (
                        <option key={a.id} value={a.id}>
                          {a.contractNumber || a.id}
                        </option>
                      ))}
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase">Agreement No</label>
                <input type="number" step="0.01" value={invoice.agreementNo} onChange={e => setInvoice({...invoice, agreementNo: e.target.value})} className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium outline-none focus:border-blue-500" />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase">Vendor No</label>
                <input type="text" value={invoice.vendorNo} onChange={e => setInvoice({...invoice, vendorNo: e.target.value})} className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium outline-none focus:border-blue-500" />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase">Period From</label>
                <input type="date" value={invoice.periodFrom} onChange={e => setInvoice({...invoice, periodFrom: e.target.value})} className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium outline-none focus:border-blue-500" />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase">Period To</label>
                <input type="date" value={invoice.periodTo} onChange={e => setInvoice({...invoice, periodTo: e.target.value})} className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium outline-none focus:border-blue-500" />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase">Order No</label>
                <input type="number" step="0.01" value={invoice.orderNo} onChange={e => setInvoice({...invoice, orderNo: e.target.value})} className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium outline-none focus:border-blue-500" />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase">Delivery Date</label>
                <input type="date" value={invoice.deliveryDate} onChange={e => setInvoice({...invoice, deliveryDate: e.target.value})} className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium outline-none focus:border-blue-500" />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase">Payment Term</label>
                <input type="text" value={invoice.paymentTerm} onChange={e => setInvoice({...invoice, paymentTerm: e.target.value})} className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium outline-none focus:border-blue-500" />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase">Delivery Note #</label>
                <input type="text" value={invoice.deliveryNoteNo} onChange={e => setInvoice({...invoice, deliveryNoteNo: e.target.value})} className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium outline-none focus:border-blue-500" />
              </div>
            </div>

            <div className="space-y-4 pt-4 border-t border-slate-100">
              <div className="flex items-center gap-2 text-slate-400 font-bold uppercase text-[10px] tracking-widest">
                <Building2 size={12} />
                <span>Customer Info</span>
              </div>
              <div className="space-y-2">
                <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase">Customer CR No</label>
                <input type="text" placeholder="Customer CR No" value={invoice.customerNo} onChange={e => setInvoice({...invoice, customerNo: e.target.value})} className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium outline-none focus:border-blue-500" />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase">Customer Name</label>
                  <input type="text" placeholder="Customer Name" value={invoice.customerName} onChange={e => setInvoice({...invoice, customerName: e.target.value})} className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium outline-none focus:border-blue-500" />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase">Customer VAT</label>
                  <input type="text" placeholder="Customer VAT" value={invoice.customerVat} onChange={e => setInvoice({...invoice, customerVat: e.target.value})} className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium outline-none focus:border-blue-500" />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase">Customer Address</label>
                  <textarea placeholder="Customer Address" value={invoice.customerAddress} onChange={e => setInvoice({...invoice, customerAddress: e.target.value})} className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium outline-none focus:border-blue-500 resize-none h-16" />
                </div>
              </div>
            </div>

            <div className="space-y-4 pt-4 border-t border-slate-100">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-slate-400 font-bold uppercase text-[10px] tracking-widest">
                  <History size={12} />
                  <span>Items</span>
                </div>
                <label className="flex items-center gap-2 text-[10px] text-slate-500 font-semibold">
                  <input
                    type="checkbox"
                    checked={autoTranslateItems}
                    onChange={(e) => setAutoTranslateItems(e.target.checked)}
                  />
                  Auto translate to Arabic
                </label>
                <button onClick={addItem} className="p-1 text-blue-600 hover:bg-blue-50 rounded cursor-pointer"><Plus size={16} /></button>
              </div>
              <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                {invoice.items.map(item => (
                  <div key={item.id} className="p-3 bg-slate-50 rounded-lg border border-slate-200 relative group">
                    <button onClick={() => removeItem(item.id)} className="absolute top-1 right-1 text-slate-300 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"><Trash2 size={12} /></button>
                    <input type="text" placeholder="Description" value={item.description} onChange={e => updateItem(item.id, 'description', e.target.value)} className="w-full bg-transparent border-none p-0 text-xs font-bold outline-none mb-1" />
                    {autoTranslateItems && (
                      <div className="text-[9px] text-slate-500 mb-2" dir="rtl">
                        {translateToArabic(item.description || '')}
                      </div>
                    )}
                    <div className="grid grid-cols-2 gap-2 mb-2">
                      <div className="space-y-1">
                        <label className="text-[10px] font-bold text-slate-400 uppercase">Item Code</label>
                        <input type="text" placeholder="Code" value={item.code} onChange={e => updateItem(item.id, 'code', e.target.value)} className="w-full px-2 py-1 bg-white border border-slate-200 rounded text-[10px]" />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[10px] font-bold text-slate-400 uppercase">UOM</label>
                        <select 
                          value={item.uom} 
                          onChange={e => updateItem(item.id, 'uom', e.target.value)}
                          className="w-full px-2 py-1 bg-white border border-slate-200 rounded text-[10px] outline-none"
                        >
                          {['Nos', 'Pcs', 'Job', 'Ls', 'M', 'Kg'].map(opt => (
                            <option key={opt} value={opt}>{opt}</option>
                          ))}
                        </select>
                      </div>
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      <input type="number" placeholder="Qty" value={item.quantity} onChange={e => updateItem(item.id, 'quantity', parseFloat(e.target.value) || 0)} className="px-2 py-1 bg-white border border-slate-200 rounded text-[10px]" />
                      <input type="number" placeholder="Price" value={item.unitPrice} onChange={e => updateItem(item.id, 'unitPrice', parseFloat(e.target.value) || 0)} className="px-2 py-1 bg-white border border-slate-200 rounded text-[10px]" />
                      <input type="number" placeholder="VAT %" value={item.vatRate} onChange={e => updateItem(item.id, 'vatRate', parseFloat(e.target.value) || 0)} className="px-2 py-1 bg-white border border-slate-200 rounded text-[10px]" />
                    </div>
                  </div>
                ))}
              </div>
            </div>
              <div className="space-y-4 pt-4 border-t border-slate-100">
                <div className="flex items-center gap-2 text-slate-400 font-bold uppercase text-[10px] tracking-widest">
                  <Hash size={12} />
                  <span>Totals</span>
                </div>
              </div>
          </div>
        </aside>

        {/* Invoice Preview */}
        <section className="lg:col-span-8 invoice-print-area">
          <div className="bg-white shadow-2xl min-h-[1100px] print:min-h-0 p-7 md:p-10 flex flex-col print:shadow-none print:p-0 print:m-0">
            {/* Bilingual Header */}
            <div className="invoice-header-row flex justify-between items-start mb-7">
              <div className="invoice-company-left w-1/3 text-[10px] leading-relaxed text-slate-600">
                <p className="font-bold text-slate-900">{COMPANY_DETAILS.nameEn}</p>
                <p>{COMPANY_DETAILS.typeEn}</p>
                <p>C.R. No. {COMPANY_DETAILS.crNo}</p>
                {COMPANY_DETAILS.addressEn.split('\n').map((line, idx) => (
                  <p key={`addr-en-${idx}`}>{line}</p>
                ))}
              </div>
              
              <div className="invoice-company-center w-1/3 flex flex-col items-center">
                <div className="invoice-logo-wrap w-32 h-32 bg-white rounded-2xl border border-slate-200 flex items-center justify-center shadow-xl mb-1 overflow-hidden">
                  <img
                    src="/images/BA Logo bg.png"
                    alt="Quick Safety Logo"
                    className="invoice-logo w-28 h-28 object-contain"
                    loading="eager"
                    onError={(e) => {
                      (e.currentTarget as HTMLImageElement).src = '/images/BA.png';
                    }}
                  />
                </div>
              </div>

              <div className="invoice-company-right w-1/3 text-right text-[10px] leading-relaxed text-slate-600" dir="rtl">
                <p className="font-bold text-slate-900">{COMPANY_DETAILS.nameAr}</p>
                <p>{COMPANY_DETAILS.typeAr}</p>
                <p>رقم السجل التجاري {COMPANY_DETAILS.crNo}</p>
                {COMPANY_DETAILS.addressAr.split('\n').map((line, idx) => (
                  <p key={`addr-ar-${idx}`}>{line}</p>
                ))}
              </div>
            </div>

            <div className="text-center mb-6">
              <h1 className="text-2xl font-black uppercase tracking-widest border-y border-slate-900 py-2 inline-block px-12">
                {documentHeading}
              </h1>
              <div className="mt-2 text-[10px] font-bold text-slate-500">
                {invoice.invoiceType === 'proforma'
                  ? `Proforma ${documentMeta.label} - QR not required`
                  : `VAT Number \\ الرقم الضريبي: ${COMPANY_DETAILS.vatNumber}`}
              </div>
            </div>

            {/* Info Grid */}
            <div className="grid grid-cols-2 gap-x-8 gap-y-2 mb-7 border-b border-slate-100 pb-6">
              <div className="space-y-1">
                <InfoRow labelEn="Customer PO. No." labelAr="طلب شراء العميل" value={invoice.customerPoNo} />
                {invoice.documentType !== 'invoice' && (
                  <>
                    <InfoRow labelEn="Reference Invoice No." labelAr="رقم الفاتورة المرجعية" value={invoice.referenceInvoiceNo} />
                    <InfoRow labelEn="Reason" labelAr="السبب" value={invoice.noteReason} />
                  </>
                )}
                <InfoRow labelEn="Project/AMC" labelAr="المرجع" value={selectedReferenceDisplay} />
                <InfoRow
                  labelEn="Agreement No./Order Number"
                  labelAr="رقم الاتفاقية / رقم أمر التوريد"
                  value={`${invoice.agreementNo || '---'} / ${invoice.orderNo || '---'}`}
                />
                <InfoRow labelEn="Vendor No." labelAr="رقم التسجيل" value={invoice.vendorNo} />
                <InfoRow labelEn="Invoice Currency" labelAr="عملة الفاتورة" value="SAR" />
                <InfoRow labelEn="Payment Term" labelAr="شروط الدفع" value={invoice.paymentTerm} />
              </div>
              <div className="space-y-1">
                <InfoRow labelEn={`${documentMeta.shortLabel} No.`} labelAr="رقم المستند" value={invoice.invoiceNo} highlight />
                <InfoRow labelEn={`${documentMeta.shortLabel} Date & Time`} labelAr="تاريخ ووقت المستند" value={invoiceDateTimeDisplay} />
                <InfoRow labelEn="Period From" labelAr="الفترة من" value={invoice.periodFrom} />
                <InfoRow labelEn="Period To" labelAr="الفترة إلى" value={invoice.periodTo} />
                <InfoRow labelEn="Delivery Date" labelAr="تاريخ التوصيل" value={invoice.deliveryDate} />
                <InfoRow labelEn="Delivery Note #" labelAr="مذكرة التسليم" value={invoice.deliveryNoteNo} />
              </div>
            </div>

            {/* Customer + Bank Details */}
            <div className="grid grid-cols-3 gap-6 mb-8">
              <div className="col-span-1 bg-slate-50 p-4 rounded-lg border border-slate-100 flex items-center justify-start text-left">
                <div className="w-full">
                  <p className="text-[10px] font-bold text-slate-400 uppercase mb-2">Bank Account Details</p>
                  <div className="text-[9px] space-y-1 text-slate-600">
                    <p className="font-bold text-slate-900">{COMPANY_DETAILS.bankName}</p>
                    <p>Branch: {COMPANY_DETAILS.branchName}</p>
                    <p>Account Name: {COMPANY_DETAILS.accountName}</p>
                    <p>Account No: {COMPANY_DETAILS.accountNo}</p>
                    <p>IBAN: {COMPANY_DETAILS.iban}</p>
                    <p>Swift Code: {COMPANY_DETAILS.swiftCode}</p>
                  </div>
                </div>
              </div>
              <div className="col-span-2 bg-slate-50 p-4 rounded-lg border border-slate-100">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <div className="flex justify-between text-[10px]">
                      <span className="font-bold text-slate-400 uppercase">Customer CR No.</span>
                      <span className="font-bold text-slate-400" dir="rtl">رقم السجل التجاري للعميل</span>
                    </div>
                    <p className="text-xs font-bold">{invoice.customerNo}</p>
                  </div>
                  <div className="space-y-2">
                    <div className="flex justify-between text-[10px]">
                      <span className="font-bold text-slate-400 uppercase">Customer Name</span>
                      <span className="font-bold text-slate-400" dir="rtl">اسم العميل</span>
                    </div>
                    <p className="text-xs font-bold">{invoice.customerName || '---'}</p>
                  </div>
                  <div className="space-y-2">
                    <div className="flex justify-between text-[10px]">
                      <span className="font-bold text-slate-400 uppercase">Customer Address</span>
                      <span className="font-bold text-slate-400" dir="rtl">عنوان العميل</span>
                    </div>
                    <p className="text-xs font-medium">{invoice.customerAddress || '---'}</p>
                  </div>
                  <div className="space-y-2">
                    <div className="flex justify-between text-[10px]">
                      <span className="font-bold text-slate-400 uppercase">Customer VAT No.</span>
                      <span className="font-bold text-slate-400" dir="rtl">رقم ضريبة القيمة المضافة للعميل</span>
                    </div>
                    <p className="text-xs font-bold">{invoice.customerVat || '---'}</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Table */}
            <div className="overflow-x-auto invoice-items-block">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-y-2 border-slate-900 bg-slate-50">
                    <TableHead en="SN" ar="#" />
                    <TableHead en="Item Code" ar="رمز الصنف" />
                    <TableHead en="Item Description" ar="البيان / وصف البند" />
                    <TableHead en="UOM" ar="وحدة القياس" />
                    <TableHead en="Quantity" ar="كمية" />
                    <TableHead en="Unit Price" ar="سعر الوحدة" />
                    <TableHead en="Total excl. VAT" ar="المجموع قبل الضريبة" />
                    <TableHead en="VAT %" ar="نسبة الضريبة" />
                    <TableHead en="VAT Amount" ar="(15%) ضريبة القيمة المضافة" />
                    <TableHead en="Total Amount" ar="الإجمالي" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {invoice.items.map((item, idx) => {
                    const sign = invoice.documentType === 'credit_note' ? -1 : 1;
                    const lineTotal = item.quantity * item.unitPrice * sign;
                    const lineVat = lineTotal * (item.vatRate / 100);
                    return (
                      <tr key={item.id} className="text-[10px]">
                        <td className="py-3 px-1 font-bold">{idx + 1}</td>
                        <td className="py-3 px-1">{item.code}</td>
                        <td className="py-3 px-1">
                          <div className="font-bold">{item.description}</div>
                          {(item.descriptionAr || autoTranslateItems) && (
                            <div className="text-[9px] text-slate-500" dir="rtl">
                              {item.descriptionAr || translateToArabic(item.description || '')}
                            </div>
                          )}
                        </td>
                        <td className="py-3 px-1">{item.uom}</td>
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

            {/* Footer / Totals */}
            <div className="mt-10 grid grid-cols-12 gap-8 items-end invoice-totals-block">
              <div className="col-span-4 space-y-4">
                <div className="flex flex-col items-center">
                  {invoice.invoiceType !== 'proforma' ? (
                    <>
                      <div className="p-2 border border-slate-200 rounded-lg shadow-sm">
                        <QRCodeSVG value={qrValue} size={100} level="M" />
                      </div>
                      <p className="text-[8px] font-bold text-slate-400 uppercase mt-2 tracking-widest">ZATCA E-INVOICE QR</p>
                    </>
                  ) : (
                    <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">QR not required</p>
                  )}
                </div>
              </div>

              <div className="col-span-8">
                <table className="w-full text-[10px] border-collapse">
                  <tbody>
                    <TotalRow labelEn="Total Excluding VAT" labelAr="المجموع بدون ضريبة القيمة المضافة" value={totals.subtotal} />
                    <TotalRow labelEn="VAT Amount (15%)" labelAr="(15%)ضريبة القيمة المضافة" value={totals.vatTotal} />
                    <tr className="bg-slate-900 text-white font-bold">
                      <td className="py-2 px-3">TOTAL INCLUDING VAT (15%)</td>
                      <td className="py-2 px-3 text-right"><RiyalSymbol /> {formatAmount(totals.netTotal)}</td>
                      <td className="py-2 px-3 text-right" dir="rtl">المجموع مع الضريبة (15)%</td>
                    </tr>
                  </tbody>
                </table>
                <div className="mt-4 text-right" dir="rtl">
                  <p className="text-[10px] font-bold text-slate-400 mb-1">صافي قيمة الفاتورة بالحروف:</p>
                  <p className="text-xs font-bold text-blue-600">فقط ستة الاف و تسعمائة ريال لاغير</p>
                </div>
              </div>
            </div>

            <div className="mt-auto pt-12 text-center space-y-4">
              <p className="text-[10px] text-slate-400 font-medium">
                This is an electronic invoice that does not need stamp or signature<br/>
                هذه فاتورة ضريبية ولا تحتاج الى توقيع أو ختم
              </p>
              <div className="flex justify-between items-center pt-6 border-t border-slate-100 text-[9px] font-bold text-slate-400 uppercase tracking-widest">
                <p>C.R. {COMPANY_DETAILS.crNo}</p>
                <p>P.O Box {COMPANY_DETAILS.poBox}</p>
                <p>TIN {COMPANY_DETAILS.TIN}</p>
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
          main {
            max-width: none !important;
            width: 100% !important;
            margin: 0 !important;
            padding: 0 !important;
          }
          body * { visibility: hidden !important; }
          .invoice-print-area, .invoice-print-area * { visibility: visible !important; }
          .invoice-print-area {
            position: static !important;
            width: 100% !important;
            margin: 0 !important;
            padding: 0 !important;
          }
          .invoice-print-area > div {
            margin: 0 !important;
            padding: 0 1cm !important;
            box-shadow: none !important;
          }
          @page { margin: 0; size: A4; }
          .print\\:hidden { display: none !important; }
        }
      `}} />
    </div>
  );
}

function InfoRow({ labelEn, labelAr, value, highlight = false }: { labelEn: string, labelAr: string, value: React.ReactNode, highlight?: boolean }) {
  return (
    <div className={cn("flex items-center justify-between text-[9px] py-0.5", highlight && "bg-slate-50 font-bold")}>
      <span className="w-24 text-slate-400 uppercase">{labelEn}</span>
      <span className="flex-grow text-center text-slate-900">{value || '---'}</span>
      <span className="w-24 text-right text-slate-400" dir="rtl">{labelAr}</span>
    </div>
  );
}

function TableHead({ en, ar }: { en: string, ar: string }) {
  return (
    <th className="py-3 px-1 text-[9px] font-black uppercase tracking-tighter">
      <div className="flex flex-col">
        <span>{en}</span>
        <span dir="rtl" className="text-slate-400">{ar}</span>
      </div>
    </th>
  );
}

function TotalRow({ labelEn, labelAr, value }: { labelEn: string, labelAr: string, value: number }) {
  return (
    <tr className="border-b border-slate-100">
      <td className="py-1.5 px-3 text-slate-400 font-bold uppercase">{labelEn}</td>
      <td className="py-1.5 px-3 text-right font-bold"><RiyalSymbol /> {formatAmount(value)}</td>
      <td className="py-1.5 px-3 text-right text-slate-400 font-bold" dir="rtl">{labelAr}</td>
    </tr>
  );
}


export default Invoices;



