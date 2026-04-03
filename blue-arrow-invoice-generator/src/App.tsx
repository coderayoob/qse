import React, { useState, useMemo } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { 
  Plus, 
  Trash2, 
  Printer, 
  Building2, 
  MapPin, 
  Hash, 
  FileText,
  Settings,
  History,
  Layout
} from 'lucide-react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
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

// --- Types ---
interface InvoiceItem {
  id: string;
  code: string;
  description: string;
  uom: string;
  quantity: number;
  unitPrice: number;
  vatRate: number;
}

interface InvoiceData {
  invoiceNo: string;
  invoiceDate: string;
  customerPoNo: string;
  agreementNo: string;
  vendorNo: string;
  bankAccountNo: string;
  bankName: string;
  esvNo: string;
  periodFrom: string;
  periodTo: string;
  orderNo: string;
  shippingDate: string;
  deliveryDate: string;
  paymentTerm: string;
  deliveryNoteNo: string;
  salesPerson: string;
  
  customerNo: string;
  customerName: string;
  customerAddress: string;
  customerVat: string;
  
  items: InvoiceItem[];
  discount: number;
  advancedRecovery: number;
  vatAmountRecovery: number;
}

const COMPANY_DETAILS = {
  nameEn: "Blue Arrow Ventures",
  nameAr: "بلو آرو فنتشرز",
  typeEn: "A Limited Liability Company",
  typeAr: "شركة ذات مسؤولية محدودة",
  vatNumber: "310123456700003",
  addressEn: "7854 Al Fawwaz St, Irqah Dist, Riyadh 12543, KSA",
  addressAr: "٧٨٥٤ شارع الفواز، حي عرقة، الرياض ١٢٥٤٣، المملكة العربية السعودية",
  crNo: "7053350497",
  poBox: "79800",
  email: "info@bluearrowglobal.com",
  website: "www.bluearrowglobal.com"
};

export default function App() {
  const [invoice, setInvoice] = useState<InvoiceData>({
    invoiceNo: `INV-${new Date().getFullYear()}-${Math.floor(Math.random() * 10000).toString().padStart(4, '0')}`,
    invoiceDate: new Date().toISOString().split('T')[0],
    customerPoNo: '',
    agreementNo: '',
    vendorNo: '',
    bankAccountNo: '',
    bankName: '',
    esvNo: '',
    periodFrom: '',
    periodTo: '',
    orderNo: '',
    shippingDate: '',
    deliveryDate: '',
    paymentTerm: 'ADV',
    deliveryNoteNo: '',
    salesPerson: '',
    
    customerNo: '10356',
    customerName: '',
    customerAddress: '',
    customerVat: '',
    
    items: [
      { id: '1', code: 'SRV-01', description: 'Consultancy Services', uom: 'Job', quantity: 1, unitPrice: 5000, vatRate: 15 }
    ],
    discount: 0,
    advancedRecovery: 0,
    vatAmountRecovery: 0
  });

  const totals = useMemo(() => {
    const rawSubtotal = invoice.items.reduce((acc, item) => acc + (item.quantity * item.unitPrice), 0);
    const discountedSubtotal = rawSubtotal - invoice.discount;
    
    // VAT is calculated after discount
    const vatTotal = discountedSubtotal * (15 / 100); 
    
    const netTotal = discountedSubtotal + vatTotal - invoice.advancedRecovery - invoice.vatAmountRecovery;
    
    return {
      subtotal: rawSubtotal,
      discount: invoice.discount,
      discountedSubtotal,
      vatTotal,
      netTotal
    };
  }, [invoice]);

  const qrValue = useMemo(() => {
    const timestamp = `${invoice.invoiceDate}T12:00:00Z`;
    return generateZatcaQR(
      COMPANY_DETAILS.nameEn,
      COMPANY_DETAILS.vatNumber,
      timestamp,
      totals.netTotal.toFixed(2),
      totals.vatTotal.toFixed(2)
    );
  }, [invoice.invoiceDate, totals]);

  const addItem = () => {
    setInvoice(prev => ({
      ...prev,
      items: [...prev.items, { id: Date.now().toString(), code: '', description: '', uom: 'pcs', quantity: 1, unitPrice: 0, vatRate: 15 }]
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
      items: prev.items.map(item => item.id === id ? { ...item, [field]: value } : item)
    }));
  };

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
            onClick={() => window.print()}
            className="flex items-center gap-2 px-4 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-bold transition-all active:scale-95 shadow-md shadow-blue-100 cursor-pointer"
          >
            <Printer size={16} />
            <span>Print / Export PDF</span>
          </button>
        </div>
      </header>

      <main className="max-w-[1400px] mx-auto p-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Editor */}
        <aside className="lg:col-span-4 space-y-4 print:hidden">
          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-5">
            <div className="flex items-center gap-2 text-blue-600 font-bold uppercase text-[10px] tracking-widest">
              <Settings size={12} />
              <span>General Information</span>
            </div>
            
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase">Invoice No</label>
                <input type="text" value={invoice.invoiceNo} onChange={e => setInvoice({...invoice, invoiceNo: e.target.value})} className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium outline-none focus:border-blue-500" />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase">Date</label>
                <input type="date" value={invoice.invoiceDate} onChange={e => setInvoice({...invoice, invoiceDate: e.target.value})} className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium outline-none focus:border-blue-500" />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase">Customer PO No</label>
                <input type="text" value={invoice.customerPoNo} onChange={e => setInvoice({...invoice, customerPoNo: e.target.value})} className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium outline-none focus:border-blue-500" />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase">Agreement No</label>
                <input type="text" value={invoice.agreementNo} onChange={e => setInvoice({...invoice, agreementNo: e.target.value})} className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium outline-none focus:border-blue-500" />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase">Vendor No</label>
                <input type="text" value={invoice.vendorNo} onChange={e => setInvoice({...invoice, vendorNo: e.target.value})} className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium outline-none focus:border-blue-500" />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase">ESV#</label>
                <input type="text" value={invoice.esvNo} onChange={e => setInvoice({...invoice, esvNo: e.target.value})} className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium outline-none focus:border-blue-500" />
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
                <input type="text" value={invoice.orderNo} onChange={e => setInvoice({...invoice, orderNo: e.target.value})} className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium outline-none focus:border-blue-500" />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase">Shipping Date</label>
                <input type="date" value={invoice.shippingDate} onChange={e => setInvoice({...invoice, shippingDate: e.target.value})} className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium outline-none focus:border-blue-500" />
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
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase">Sales Person</label>
                <input type="text" value={invoice.salesPerson} onChange={e => setInvoice({...invoice, salesPerson: e.target.value})} className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium outline-none focus:border-blue-500" />
              </div>
            </div>

            <div className="space-y-4 pt-4 border-t border-slate-100">
              <div className="flex items-center gap-2 text-slate-400 font-bold uppercase text-[10px] tracking-widest">
                <Building2 size={12} />
                <span>Bank Details</span>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase">Bank Name</label>
                  <input type="text" value={invoice.bankName} onChange={e => setInvoice({...invoice, bankName: e.target.value})} className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium outline-none focus:border-blue-500" />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase">Account No</label>
                  <input type="text" value={invoice.bankAccountNo} onChange={e => setInvoice({...invoice, bankAccountNo: e.target.value})} className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium outline-none focus:border-blue-500" />
                </div>
              </div>
            </div>

            <div className="space-y-4 pt-4 border-t border-slate-100">
              <div className="flex items-center gap-2 text-slate-400 font-bold uppercase text-[10px] tracking-widest">
                <Building2 size={12} />
                <span>Customer Info</span>
              </div>
              <div className="space-y-2">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase">Customer No</label>
                  <input type="text" placeholder="Customer No" value={invoice.customerNo} onChange={e => setInvoice({...invoice, customerNo: e.target.value})} className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium outline-none focus:border-blue-500" />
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
                <button onClick={addItem} className="p-1 text-blue-600 hover:bg-blue-50 rounded cursor-pointer"><Plus size={16} /></button>
              </div>
              <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                {invoice.items.map(item => (
                  <div key={item.id} className="p-3 bg-slate-50 rounded-lg border border-slate-200 relative group">
                    <button onClick={() => removeItem(item.id)} className="absolute top-1 right-1 text-slate-300 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"><Trash2 size={12} /></button>
                    <input type="text" placeholder="Description" value={item.description} onChange={e => updateItem(item.id, 'description', e.target.value)} className="w-full bg-transparent border-none p-0 text-xs font-bold outline-none mb-2" />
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
                <span>Totals & Adjustments</span>
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase">Discount</label>
                <input type="number" value={invoice.discount} onChange={e => setInvoice({...invoice, discount: parseFloat(e.target.value) || 0})} className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium outline-none focus:border-blue-500" />
              </div>
            </div>
          </div>
        </aside>

        {/* Invoice Preview */}
        <section className="lg:col-span-8">
          <div className="bg-white shadow-2xl min-h-[1100px] p-10 md:p-16 flex flex-col print:shadow-none print:p-8 print:m-0">
            {/* Bilingual Header */}
            <div className="flex justify-between items-start mb-10">
              <div className="w-1/3 text-[10px] leading-relaxed text-slate-600">
                <p className="font-bold text-slate-900">{COMPANY_DETAILS.nameEn}</p>
                <p>{COMPANY_DETAILS.typeEn}</p>
                <p>C.R. No. {COMPANY_DETAILS.crNo}</p>
                <p>{COMPANY_DETAILS.addressEn}</p>
                <p>Kingdom of Saudi Arabia</p>
              </div>
              
              <div className="w-1/3 flex flex-col items-center">
                <div className="w-24 h-24 bg-blue-600 rounded-2xl flex items-center justify-center text-white shadow-xl mb-3">
                  <FileText size={48} />
                </div>
                <h2 className="text-xl font-black tracking-tighter text-blue-900 uppercase">BLUE ARROW</h2>
                <p className="text-[10px] font-bold text-blue-600 tracking-[0.3em] uppercase">Ventures</p>
              </div>

              <div className="w-1/3 text-right text-[10px] leading-relaxed text-slate-600" dir="rtl">
                <p className="font-bold text-slate-900">{COMPANY_DETAILS.nameAr}</p>
                <p>{COMPANY_DETAILS.typeAr}</p>
                <p>رقم السجل التجاري {COMPANY_DETAILS.crNo}</p>
                <p>{COMPANY_DETAILS.addressAr}</p>
                <p>المملكة العربية السعودية</p>
              </div>
            </div>

            <div className="text-center mb-8">
              <h1 className="text-2xl font-black uppercase tracking-widest border-y border-slate-900 py-2 inline-block px-12">
                TAX Invoice فاتورة ضريبية
              </h1>
              <div className="mt-2 text-[10px] font-bold text-slate-500">
                VAT Number \ الرقم الضريبي: {COMPANY_DETAILS.vatNumber}
              </div>
            </div>

            {/* Info Grid */}
            <div className="grid grid-cols-2 gap-x-12 gap-y-1 mb-8 border-b border-slate-100 pb-8">
              <div className="space-y-1">
                <InfoRow labelEn="Customer PO. No." labelAr="طلب شراء العميل" value={invoice.customerPoNo} />
                <InfoRow labelEn="Agreement No." labelAr="رقم الاتفاقية" value={invoice.agreementNo} />
                <InfoRow labelEn="Vendor No." labelAr="رقم التسجيل" value={invoice.vendorNo} />
                <InfoRow labelEn="Bank Account No." labelAr="رقم حساب البنك" value={invoice.bankAccountNo} />
                <InfoRow labelEn="Bank Name" labelAr="اسم البنك" value={invoice.bankName} />
                <InfoRow labelEn="ESV#" labelAr="رقم الفاتورة الإلكتروني" value={invoice.esvNo} />
                <InfoRow labelEn="Invoice Currency" labelAr="عملة الفاتورة" value="SAR" />
              </div>
              <div className="space-y-1">
                <InfoRow labelEn="Invoice No." labelAr="رقم الفاتورة" value={invoice.invoiceNo} highlight />
                <InfoRow labelEn="Invoice Date" labelAr="تاريخ الفاتورة" value={invoice.invoiceDate} />
                <InfoRow labelEn="Period From" labelAr="الفترة من" value={invoice.periodFrom} />
                <InfoRow labelEn="Period To" labelAr="الفترة إلى" value={invoice.periodTo} />
                <InfoRow labelEn="Order No." labelAr="رقم أمر التوريد" value={invoice.orderNo} />
                <InfoRow labelEn="Shipping Date" labelAr="تاريخ الشحن" value={invoice.shippingDate} />
                <InfoRow labelEn="Delivery Date" labelAr="تاريخ التوصيل" value={invoice.deliveryDate} />
                <InfoRow labelEn="Payment Term" labelAr="شروط الدفع" value={invoice.paymentTerm} />
                <InfoRow labelEn="Delivery Note #" labelAr="مذكرة التسليم" value={invoice.deliveryNoteNo} />
                <InfoRow labelEn="Sales Person" labelAr="مندوب المبيعات" value={invoice.salesPerson} />
              </div>
            </div>

            {/* Customer Section */}
            <div className="bg-slate-50 p-4 rounded-lg mb-8 border border-slate-100">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <div className="flex justify-between text-[10px]">
                    <span className="font-bold text-slate-400 uppercase">Customer No.</span>
                    <span className="font-bold text-slate-400" dir="rtl">رقم العميل</span>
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

            {/* Table */}
            <div className="flex-grow overflow-x-auto">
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
                    <TableHead en="VAT Amount" ar="ضريبة القيمة" />
                    <TableHead en="Total Amount" ar="الإجمالي" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {invoice.items.map((item, idx) => {
                    const lineTotal = item.quantity * item.unitPrice;
                    const lineVat = lineTotal * (item.vatRate / 100);
                    return (
                      <tr key={item.id} className="text-[10px]">
                        <td className="py-3 px-1 font-bold">{idx + 1}</td>
                        <td className="py-3 px-1">{item.code}</td>
                        <td className="py-3 px-1 font-bold">{item.description}</td>
                        <td className="py-3 px-1">{item.uom}</td>
                        <td className="py-3 px-1 text-center">{item.quantity}</td>
                        <td className="py-3 px-1 text-right">{item.unitPrice.toLocaleString()}</td>
                        <td className="py-3 px-1 text-right">{lineTotal.toLocaleString()}</td>
                        <td className="py-3 px-1 text-center">{item.vatRate}%</td>
                        <td className="py-3 px-1 text-right">{lineVat.toLocaleString()}</td>
                        <td className="py-3 px-1 text-right font-bold">{(lineTotal + lineVat).toLocaleString()}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Footer / Totals */}
            <div className="mt-10 grid grid-cols-12 gap-8 items-end">
              <div className="col-span-4 space-y-4">
                <div className="p-3 bg-slate-50 rounded border border-slate-100">
                  <p className="text-[10px] font-bold text-slate-400 uppercase mb-2">Bank Details</p>
                  <div className="text-[9px] space-y-1 text-slate-600">
                    <p className="font-bold text-slate-900">Blue Arrow Ventures Co.</p>
                    <p>{invoice.bankName || '---'}</p>
                    <p>Account No: {invoice.bankAccountNo || '---'}</p>
                    <p>Swift Code: GULFSARI</p>
                  </div>
                </div>
                <div className="flex flex-col items-center">
                  <div className="p-2 border border-slate-200 rounded-lg shadow-sm">
                    <QRCodeSVG value={qrValue} size={100} level="M" />
                  </div>
                  <p className="text-[8px] font-bold text-slate-400 uppercase mt-2 tracking-widest">ZATCA E-INVOICE QR</p>
                </div>
              </div>

              <div className="col-span-8">
                <table className="w-full text-[10px] border-collapse">
                  <tbody>
                    <TotalRow labelEn="Total Excluding VAT" labelAr="المجموع بدون ضريبة القيمة المضافة" value={totals.subtotal} />
                    <TotalRow labelEn="Discount" labelAr="الخصم" value={totals.discount} />
                    <TotalRow labelEn="Total After Discount" labelAr="المجموع بعد الخصم" value={totals.discountedSubtotal} />
                    <TotalRow labelEn="VAT Amount (15%)" labelAr="ضريبة القيمة المضافة" value={totals.vatTotal} />
                    <TotalRow labelEn="Advanced Recovery" labelAr="مدفوعات مسبقة" value={invoice.advancedRecovery} />
                    <TotalRow labelEn="VAT Amount Recovery" labelAr="إسترداد القيمة المضافة" value={invoice.vatAmountRecovery} />
                    <tr className="bg-slate-900 text-white font-bold">
                      <td className="py-2 px-3">Net Total</td>
                      <td className="py-2 px-3 text-right">{totals.netTotal.toLocaleString()}</td>
                      <td className="py-2 px-3 text-right" dir="rtl">صافي الفاتورة</td>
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
                <p>{COMPANY_DETAILS.email}</p>
                <p>{COMPANY_DETAILS.website}</p>
              </div>
            </div>
          </div>
        </section>
      </main>

      <style dangerouslySetInnerHTML={{ __html: `
        @media print {
          body { background: white; }
          main { display: block; padding: 0; margin: 0; max-width: none; }
          section { display: block; width: 100%; margin: 0; padding: 0; }
          .print\\:hidden { display: none !important; }
          @page { margin: 1cm; size: A4; }
        }
      `}} />
    </div>
  );
}

function InfoRow({ labelEn, labelAr, value, highlight = false }: { labelEn: string, labelAr: string, value: string, highlight?: boolean }) {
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
      <td className="py-1.5 px-3 text-right font-bold">{value.toLocaleString()}</td>
      <td className="py-1.5 px-3 text-right text-slate-400 font-bold" dir="rtl">{labelAr}</td>
    </tr>
  );
}
