import React, { useState } from 'react';
import { 
  X, 
  Printer, 
  Share2, 
  Check, 
  Copy, 
  AlertTriangle, 
  Plus, 
  Package, 
  Calendar, 
  DollarSign, 
  Building2, 
  MapPin, 
  Phone, 
  User, 
  CreditCard,
  Send,
  QrCode,
  UserCheck,
  ShieldAlert,
  Tag,
  Lock,
  Eye,
  EyeOff,
  Key
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { 
  SaleTransaction, 
  StoreProfile, 
  ProductItem, 
  ProductCategory, 
  Customer,
  OnboarderProfile
} from '../types';
import { 
  formatINR, 
  generateWhatsAppReceiptMessage, 
  generateWholesalePOMessage 
} from '../utils/calculations';

// -------------------------------------------------------------
// 1. THERMAL RECEIPT MODAL
// -------------------------------------------------------------
interface ThermalReceiptModalProps {
  isOpen: boolean;
  onClose: () => void;
  transaction: SaleTransaction | null;
  store: StoreProfile;
}

export const ThermalReceiptModal: React.FC<ThermalReceiptModalProps> = ({
  isOpen,
  onClose,
  transaction,
  store,
}) => {
  const [copied, setCopied] = useState(false);

  if (!isOpen || !transaction) return null;

  const cleanPhone = (transaction.customerPhone || '').replace(/\D/g, '');
  const receiptText = generateWhatsAppReceiptMessage(transaction, store);
  const whatsappUrl = `https://wa.me/91${cleanPhone}?text=${encodeURIComponent(receiptText)}`;

  const handleCopy = () => {
    navigator.clipboard.writeText(receiptText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="relative w-full max-w-lg bg-[#111a2e] border border-[#1e293b] rounded-xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#1e293b] bg-[#0c1322]">
          <div className="flex items-center gap-2">
            <Printer className="w-5 h-5 text-cyan-400" />
            <h3 className="text-base font-semibold text-slate-100">Thermal Receipt & WhatsApp Slip</h3>
          </div>
          <button 
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-100 hover:bg-[#1e293b] rounded-lg transition-colors"
            aria-label="Close receipt modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Receipt Body */}
        <div className="flex-1 overflow-y-auto p-6 bg-[#080d1a]">
          {/* Simulated 80mm Thermal Paper Slip */}
          <div 
            id="thermal-receipt-printable"
            className="w-full max-w-sm mx-auto bg-white text-slate-900 p-6 rounded shadow font-mono text-xs leading-relaxed border border-slate-300"
          >
            <div className="text-center pb-3 border-b border-dashed border-slate-400">
              <h2 className="text-sm font-bold uppercase tracking-wider">{store.name}</h2>
              <p className="text-[11px] text-slate-600 mt-0.5">{store.address}, {store.city}</p>
              <p className="text-[10px] text-slate-500">Ph: +91 {store.phone} | GSTIN: {store.gstin}</p>
              <p className="text-[10px] text-slate-500">FSSAI: {store.fssai}</p>
            </div>

            <div className="py-2.5 border-b border-dashed border-slate-400 text-[11px]">
              <div className="flex justify-between">
                <span>Bill: {transaction.invoiceNumber}</span>
                <span>{transaction.timestamp}</span>
              </div>
              <div className="flex justify-between mt-1">
                <span className="font-semibold">Cust: {transaction.customerName || 'Cash Customer'}</span>
                <span>Ph: {transaction.customerPhone || 'N/A'}</span>
              </div>
            </div>

            {/* Items Table */}
            <div className="py-2.5 border-b border-dashed border-slate-400">
              <div className="flex justify-between font-bold pb-1 text-[11px] border-b border-slate-300">
                <span className="w-1/2">Item</span>
                <span className="w-1/4 text-center">Qty x Rate</span>
                <span className="w-1/4 text-right">Amount</span>
              </div>
              <div className="pt-1.5 space-y-1.5">
                {transaction.items.map((item, idx) => (
                  <div key={idx} className="flex justify-between items-start text-[11px]">
                    <div className="w-1/2">
                      <div className="font-medium text-slate-900 truncate">{item.name}</div>
                      <div className="text-[9px] text-slate-500">{item.unit}</div>
                    </div>
                    <div className="w-1/4 text-center text-slate-600">
                      {item.quantity} x ₹{item.mrp}
                      {item.discountPercent > 0 && <span className="block text-[9px] text-emerald-600">(-{item.discountPercent}%)</span>}
                    </div>
                    <div className="w-1/4 text-right font-medium text-slate-900">
                      ₹{item.lineTotal}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Calculations & Summary */}
            <div className="py-2.5 border-b border-dashed border-slate-400 text-[11px] space-y-1">
              <div className="flex justify-between">
                <span>Subtotal MRP:</span>
                <span>₹{transaction.subtotal}</span>
              </div>
              {transaction.discountTotal > 0 && (
                <div className="flex justify-between text-emerald-700 font-medium">
                  <span>Store Discount Savings:</span>
                  <span>-₹{transaction.discountTotal}</span>
                </div>
              )}
              <div className="flex justify-between text-sm font-bold border-t border-slate-400 pt-1 mt-1">
                <span>NET TOTAL:</span>
                <span>₹{transaction.netTotal}</span>
              </div>
            </div>

            {/* Payment Method Details */}
            <div className="py-2.5 border-b border-dashed border-slate-400 text-[11px]">
              <div className="flex justify-between items-center">
                <span className="font-semibold">Payment Mode:</span>
                <span className={`px-2 py-0.5 rounded font-bold text-[10px] ${
                  transaction.paymentMode === 'CASH'
                    ? 'bg-emerald-100 text-emerald-800'
                    : transaction.paymentMode === 'UPI'
                    ? 'bg-cyan-100 text-cyan-800'
                    : 'bg-amber-100 text-amber-800'
                }`}>
                  {transaction.paymentMode === 'CASH' ? 'CASH COMPLETED' : transaction.paymentMode === 'UPI' ? 'UPI ONLINE' : 'UDHAR (KHATA)'}
                </span>
              </div>

              {transaction.paymentMode === 'UDHAR' && (
                <div className="mt-2 p-2 bg-amber-50 rounded border border-amber-200 text-[10px] space-y-0.5">
                  <div className="flex justify-between text-amber-900">
                    <span>Previous Outstanding:</span>
                    <span>₹{transaction.previousKhata}</span>
                  </div>
                  <div className="flex justify-between text-amber-900 font-bold border-t border-amber-200 pt-0.5">
                    <span>Total Khata Due:</span>
                    <span>₹{transaction.newKhataBalance}</span>
                  </div>
                </div>
              )}

              {/* UPI Merchant Verification QR Code on Receipt (SVG or custom uploaded standee) */}
              {transaction.paymentMode === 'UPI' && (
                <div className="mt-2.5 pt-2 border-t border-dashed border-slate-300 flex flex-col items-center justify-center text-center">
                  <div className="bg-white p-1.5 rounded border border-slate-300 shadow-xs mb-1 flex items-center justify-center">
                    {store.qrImageUrl ? (
                      <img
                        src={store.qrImageUrl}
                        alt="Store Merchant QR Standee"
                        className="w-20 h-20 object-contain"
                      />
                    ) : (
                      <QRCodeSVG 
                        value={`upi://pay?pa=${encodeURIComponent(store.upiId)}&pn=${encodeURIComponent(store.name)}&am=${transaction.netTotal}&cu=INR&tn=${encodeURIComponent(transaction.invoiceNumber)}`}
                        size={76}
                        level="M"
                        includeMargin={false}
                      />
                    )}
                  </div>
                  <div className="text-[9px] font-mono font-semibold text-slate-800">UPI VPA: {store.upiId}</div>
                  <div className="text-[8px] text-slate-500">
                    {store.qrImageUrl ? 'Store Counter Standee QR · Scan to Pay' : 'Scan via PhonePe / GPay / Paytm to verify digital payment'}
                  </div>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="pt-3 text-center text-[10px] text-slate-500 space-y-1">
              <p className="font-medium text-slate-700">Thank you for visiting {store.name}!</p>
              <p>📍 Google Maps: {store.mapsUrl}</p>
              <p className="text-[9px] text-slate-400">Powered by KiranaFlow Pro Retail OS</p>
            </div>
          </div>
        </div>

        {/* Modal Action Controls */}
        <div className="px-6 py-4 bg-[#0c1322] border-t border-[#1e293b] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-200 bg-[#1e293b] hover:bg-[#2e3b52] rounded-lg transition-colors"
            >
              <Printer className="w-4 h-4 text-cyan-400" />
              <span>Print Slip</span>
            </button>
            <button
              onClick={handleCopy}
              className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-200 bg-[#1e293b] hover:bg-[#2e3b52] rounded-lg transition-colors"
            >
              {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4 text-slate-400" />}
              <span>{copied ? 'Copied!' : 'Copy Text'}</span>
            </button>
          </div>

          <div className="flex items-center gap-2">
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-500 rounded-lg transition-colors shadow-sm"
            >
              <Share2 className="w-4 h-4" />
              <span>Share WhatsApp Invoice</span>
            </a>
            <button
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-slate-300 hover:text-white bg-[#162238] hover:bg-[#1e2d4a] rounded-lg transition-colors"
            >
              Done & New Sale
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

// -------------------------------------------------------------
// 2. WHOLESALER REORDER PURCHASE ORDER MODAL
// -------------------------------------------------------------
interface WholesalerPOModalProps {
  isOpen: boolean;
  onClose: () => void;
  store: StoreProfile;
  lowStockItems: ProductItem[];
}

export const WholesalerPOModal: React.FC<WholesalerPOModalProps> = ({
  isOpen,
  onClose,
  store,
  lowStockItems,
}) => {
  const [copied, setCopied] = useState(false);
  const [distributorPhone, setDistributorPhone] = useState('9811002233');

  if (!isOpen) return null;

  const poText = generateWholesalePOMessage(
    store.name,
    store.ownerName,
    store.phone,
    lowStockItems
  );

  const cleanDistPhone = distributorPhone.replace(/\D/g, '');
  const whatsappUrl = `https://wa.me/91${cleanDistPhone}?text=${encodeURIComponent(poText)}`;

  const handleCopy = () => {
    navigator.clipboard.writeText(poText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="relative w-full max-w-xl bg-[#111a2e] border border-[#1e293b] rounded-xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#1e293b] bg-[#0c1322]">
          <div className="flex items-center gap-2">
            <Package className="w-5 h-5 text-amber-400" />
            <h3 className="text-base font-semibold text-slate-100">B2B Wholesaler Reorder PO</h3>
          </div>
          <button 
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-100 hover:bg-[#1e293b] rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-4">
          <div className="p-3 bg-amber-500/10 border border-amber-500/20 rounded-lg text-xs text-amber-300 flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-400" />
            <div>
              <span className="font-semibold">{lowStockItems.length} SKUs</span> are currently below the critical threshold of 5 units. A structured purchase order has been formatted for Mandi wholesale dispatch.
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1">
              Wholesaler / Mandi Distributor WhatsApp Number
            </label>
            <div className="flex items-center gap-2">
              <span className="text-xs text-slate-500 font-mono">+91</span>
              <input
                type="text"
                value={distributorPhone}
                onChange={(e) => setDistributorPhone(e.target.value)}
                placeholder="10 digit number"
                className="flex-1 bg-[#080d1a] border border-[#1e293b] rounded-lg px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-cyan-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1">
              Formatted Purchase Order Draft
            </label>
            <textarea
              readOnly
              rows={11}
              value={poText}
              className="w-full bg-[#080d1a] border border-[#1e293b] rounded-lg p-3 text-xs font-mono text-slate-300 resize-none focus:outline-none"
            />
          </div>
        </div>

        <div className="px-6 py-4 bg-[#0c1322] border-t border-[#1e293b] flex items-center justify-between gap-3">
          <button
            onClick={handleCopy}
            className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-200 bg-[#1e293b] hover:bg-[#2e3b52] rounded-lg transition-colors"
          >
            {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4 text-slate-400" />}
            <span>{copied ? 'Copied PO!' : 'Copy PO Text'}</span>
          </button>

          <div className="flex items-center gap-2">
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-500 rounded-lg transition-colors"
            >
              <Send className="w-4 h-4" />
              <span>Send PO to Wholesaler</span>
            </a>
            <button
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-slate-300 hover:text-white bg-[#162238] rounded-lg transition-colors"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

// -------------------------------------------------------------
// 3. ADD NEW PRODUCT MODAL
// -------------------------------------------------------------
interface AddItemModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAdd: (product: Omit<ProductItem, 'id'>) => void;
}

export const AddItemModal: React.FC<AddItemModalProps> = ({
  isOpen,
  onClose,
  onAdd,
}) => {
  const [name, setName] = useState('');
  const [category, setCategory] = useState<ProductCategory>('Staples');
  const [unit, setUnit] = useState('1 kg');
  const [stock, setStock] = useState('10');
  const [costPrice, setCostPrice] = useState('80');
  const [mrp, setMrp] = useState('100');
  const [discountPercent, setDiscountPercent] = useState('0');
  const [expiryDate, setExpiryDate] = useState('2027-12-31');
  const [barcode, setBarcode] = useState('');

  if (!isOpen) return null;

  const costNum = parseFloat(costPrice) || 0;
  const mrpNum = parseFloat(mrp) || 0;
  const discountNum = Math.min(100, Math.max(0, parseFloat(discountPercent) || 0));
  const effectiveSellingPrice = Math.max(0, mrpNum - (mrpNum * discountNum) / 100);
  const profitPerUnit = effectiveSellingPrice - costNum;
  const marginPct = effectiveSellingPrice > 0 ? ((profitPerUnit / effectiveSellingPrice) * 100).toFixed(1) : '0.0';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    onAdd({
      name: name.trim(),
      category,
      unit: unit.trim() || '1 Unit',
      stock: parseInt(stock, 10) || 0,
      costPrice: parseFloat(costPrice) || 0,
      mrp: parseFloat(mrp) || 0,
      discountPercent: discountNum,
      expiryDate: expiryDate || '2027-12-31',
      barcode: barcode.trim() || undefined,
      imageEmoji: '📦',
    });

    setName('');
    setDiscountPercent('0');
    onClose();
  };

  const categories: ProductCategory[] = [
    'Staples',
    'Oils & Ghee',
    'Dairy & Eggs',
    'Packaged Foods',
    'Spices & Masala',
    'Snacks & Biscuits',
    'Hygiene & Cleaning',
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="relative w-full max-w-lg bg-[#111a2e] border border-[#1e293b] rounded-xl shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#1e293b] bg-[#0c1322]">
          <div className="flex items-center gap-2">
            <Plus className="w-5 h-5 text-cyan-400" />
            <h3 className="text-base font-semibold text-slate-100">Add New Inventory SKU</h3>
          </div>
          <button 
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-100 hover:bg-[#1e293b] rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">
              Item Name *
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Rajdhani Besan, Haldiram Gulab Jamun"
              className="w-full bg-[#080d1a] border border-[#1e293b] rounded-lg px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-cyan-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as ProductCategory)}
                className="w-full bg-[#080d1a] border border-[#1e293b] rounded-lg px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-cyan-500"
              >
                {categories.map((cat) => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Packaging Unit
              </label>
              <input
                type="text"
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                placeholder="e.g. 500g, 1L, 4-Pack"
                className="w-full bg-[#080d1a] border border-[#1e293b] rounded-lg px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-cyan-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Initial Stock
              </label>
              <input
                type="number"
                min="0"
                value={stock}
                onChange={(e) => setStock(e.target.value)}
                className="w-full bg-[#080d1a] border border-[#1e293b] rounded-lg px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-cyan-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Cost Price (₹)
              </label>
              <input
                type="number"
                min="0"
                step="any"
                value={costPrice}
                onChange={(e) => setCostPrice(e.target.value)}
                className="w-full bg-[#080d1a] border border-[#1e293b] rounded-lg px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-cyan-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                MRP (₹)
              </label>
              <input
                type="number"
                min="0"
                step="any"
                value={mrp}
                onChange={(e) => setMrp(e.target.value)}
                className="w-full bg-[#080d1a] border border-[#1e293b] rounded-lg px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-cyan-500"
              />
            </div>
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-medium text-slate-300">
                  Discount (%)
                </label>
                <span className="text-[10px] text-emerald-400 font-mono">Offer</span>
              </div>
              <input
                type="number"
                min="0"
                max="100"
                step="1"
                value={discountPercent}
                onChange={(e) => setDiscountPercent(e.target.value)}
                placeholder="0"
                className="w-full bg-[#080d1a] border border-[#1e293b] rounded-lg px-3 py-2 text-xs text-slate-100 font-mono focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          {/* Quick Discount Shortcuts */}
          <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
            <span className="text-[11px] text-slate-400">Quick discount:</span>
            {[0, 5, 10, 15, 20, 25].map((pct) => (
              <button
                key={pct}
                type="button"
                onClick={() => setDiscountPercent(pct.toString())}
                className={`px-2 py-0.5 text-[11px] rounded transition-colors ${
                  discountNum === pct && discountPercent !== ''
                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 font-semibold'
                    : 'bg-[#080d1a] text-slate-400 hover:text-slate-200 border border-[#1e293b]'
                }`}
              >
                {pct === 0 ? '0% (None)' : `${pct}%`}
              </button>
            ))}
          </div>

          {/* Dynamic Pricing & Profit Margin Preview Box */}
          <div className="p-3 bg-[#080d1a] border border-[#1e293b] rounded-lg text-xs space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-slate-400 font-medium text-[11px]">Pricing & Margin Preview</span>
              {discountNum > 0 ? (
                <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                  🏷️ {discountNum}% Store Discount Active
                </span>
              ) : (
                <span className="text-[10px] text-slate-500">Full MRP Selling</span>
              )}
            </div>

            <div className="grid grid-cols-3 gap-2 pt-1 border-t border-[#1e293b]">
              <div>
                <span className="text-[10px] text-slate-500 block">Selling Price</span>
                <div className="font-mono font-bold text-slate-100 flex items-center gap-1.5">
                  <span className="text-emerald-400">₹{Math.round(effectiveSellingPrice)}</span>
                  {discountNum > 0 && (
                    <span className="text-[10px] line-through text-slate-500 font-normal">₹{mrpNum}</span>
                  )}
                </div>
              </div>
              <div>
                <span className="text-[10px] text-slate-500 block">Unit Profit</span>
                <span className={`font-mono font-bold ${profitPerUnit >= 0 ? 'text-cyan-400' : 'text-rose-400'}`}>
                  {profitPerUnit >= 0 ? `+₹${Math.round(profitPerUnit)}` : `-₹${Math.round(Math.abs(profitPerUnit))}`}
                </span>
              </div>
              <div>
                <span className="text-[10px] text-slate-500 block">Profit Margin</span>
                <span className={`font-mono font-bold ${Number(marginPct) >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                  {marginPct}%
                </span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Expiry Date
              </label>
              <input
                type="date"
                value={expiryDate}
                onChange={(e) => setExpiryDate(e.target.value)}
                className="w-full bg-[#080d1a] border border-[#1e293b] rounded-lg px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-cyan-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Barcode / EAN (Optional)
              </label>
              <input
                type="text"
                value={barcode}
                onChange={(e) => setBarcode(e.target.value)}
                placeholder="e.g. 890123456789"
                className="w-full bg-[#080d1a] border border-[#1e293b] rounded-lg px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-cyan-500"
              />
            </div>
          </div>

          <div className="pt-2 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-slate-400 hover:text-slate-200 bg-[#162238] rounded-lg transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-semibold text-white bg-cyan-600 hover:bg-cyan-500 rounded-lg transition-colors shadow-sm"
            >
              Save SKU to Ledger
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// -------------------------------------------------------------
// 4. ONBOARD NEW STORE MODAL (VIKRAM ADMIN)
// -------------------------------------------------------------
interface OnboardStoreModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOnboard: (newStore: StoreProfile) => void;
}

export const OnboardStoreModal: React.FC<OnboardStoreModalProps> = ({
  isOpen,
  onClose,
  onOnboard,
}) => {
  const [name, setName] = useState('');
  const [ownerName, setOwnerName] = useState('');
  const [phone, setPhone] = useState('');
  const [upiId, setUpiId] = useState('');
  const [loginId, setLoginId] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [city, setCity] = useState('Ghaziabad');
  const [address, setAddress] = useState('');
  const [tier, setTier] = useState<'Starter' | 'Pro' | 'Enterprise'>('Pro');
  const [validityDays, setValidityDays] = useState('30');

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !ownerName.trim()) return;

    const days = parseInt(validityDays, 10) || 30;
    const futureDate = new Date();
    futureDate.setDate(futureDate.getDate() + days);
    const expiryDateString = futureDate.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });

    const finalUpi = upiId.trim() || `${name.toLowerCase().replace(/[^a-z0-9]/g, '')}@icici`;
    const defaultLogin = name.toLowerCase().replace(/[^a-z0-9]/g, '') + '.store';
    const finalLoginId = loginId.trim() || defaultLogin;
    const finalPassword = password.trim() || 'kirana@123';

    const store: StoreProfile = {
      id: `store-${Date.now().toString(36)}`,
      loginId: finalLoginId,
      password: finalPassword,
      name: name.trim(),
      ownerName: ownerName.trim(),
      phone: phone.trim() || '9811223344',
      city: city.trim(),
      address: address.trim() || 'Main Bazaar',
      gstin: '07' + Math.random().toString(36).substring(2, 7).toUpperCase() + '1Z5',
      fssai: '100' + Math.floor(100000000 + Math.random() * 900000000),
      upiId: finalUpi,
      mapsUrl: `https://maps.google.com/?q=${encodeURIComponent(city)}`,
      tier,
      status: 'ACTIVE',
      licenseDaysLeft: days,
      expiryDateString,
      monthlyRevenue: 0,
      totalInvoices: 0,
      outstandingKhata: 0,
    };

    onOnboard(store);
    setName('');
    setOwnerName('');
    setPhone('');
    setUpiId('');
    setLoginId('');
    setPassword('');
    setAddress('');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="relative w-full max-w-md bg-[#111a2e] border border-[#1e293b] rounded-xl shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#1e293b] bg-[#0c1322]">
          <div className="flex items-center gap-2">
            <Building2 className="w-5 h-5 text-emerald-400" />
            <h3 className="text-base font-semibold text-slate-100">Onboard New Kirana Store</h3>
          </div>
          <button 
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-100 hover:bg-[#1e293b] rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">
              Store / Business Name *
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => {
                const newName = e.target.value;
                setName(newName);
                if (!upiId || upiId.endsWith('@icici')) {
                  setUpiId(`${newName.toLowerCase().replace(/[^a-z0-9]/g, '')}@icici`);
                }
              }}
              placeholder="e.g. Mahalakshmi Provision Store"
              className="w-full bg-[#080d1a] border border-[#1e293b] rounded-lg px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Owner Full Name *
              </label>
              <input
                type="text"
                required
                value={ownerName}
                onChange={(e) => setOwnerName(e.target.value)}
                placeholder="e.g. Satish Agrawal"
                className="w-full bg-[#080d1a] border border-[#1e293b] rounded-lg px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-emerald-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                WhatsApp Phone
              </label>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="10 digit number"
                className="w-full bg-[#080d1a] border border-[#1e293b] rounded-lg px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-medium text-slate-300">
                Merchant UPI ID / VPA *
              </label>
              <span className="text-[10px] text-cyan-400">Used for Dynamic QR codes</span>
            </div>
            <input
              type="text"
              value={upiId}
              onChange={(e) => setUpiId(e.target.value)}
              placeholder="e.g. karnistore@icici, 9829011223@paytm"
              className="w-full bg-[#080d1a] border border-[#1e293b] rounded-lg px-3 py-2 text-xs text-slate-100 font-mono focus:outline-none focus:border-emerald-500"
            />
            <p className="text-[10px] text-slate-500 mt-1">
              Supports any bank VPA (GPay, PhonePe, Paytm, BHIM, HDFC, ICICI, SBI).
            </p>
          </div>

          {/* Shopkeeper Login Credentials */}
          <div className="p-3.5 bg-[#080d1a] border border-cyan-500/30 rounded-xl space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-xs font-bold text-cyan-300">
                <Key className="w-4 h-4 text-cyan-400" />
                <span>Shopkeeper Login Credentials *</span>
              </div>
              <span className="text-[10px] text-slate-500 font-mono">Displayed to Admin Only</span>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-medium text-slate-300 mb-1">
                  Shop Login ID (Username) *
                </label>
                <input
                  type="text"
                  value={loginId}
                  onChange={(e) => setLoginId(e.target.value)}
                  placeholder={name ? `${name.toLowerCase().replace(/[^a-z0-9]/g, '')}.store` : 'e.g. karni.store'}
                  className="w-full bg-[#111a2e] border border-[#1e293b] rounded-lg px-2.5 py-1.5 text-xs text-slate-100 font-mono focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-300 mb-1">
                  Account Password *
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="e.g. karni@123"
                    className="w-full bg-[#111a2e] border border-[#1e293b] rounded-lg pl-2.5 pr-8 py-1.5 text-xs text-slate-100 font-mono focus:outline-none focus:border-cyan-500"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-2 top-2 text-slate-400 hover:text-slate-200 transition-colors"
                  >
                    {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>
            </div>
            <p className="text-[10px] text-slate-400 leading-normal">
              🔒 When this shopkeeper logs in, they will only see their own store. Other shops are strictly hidden.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                City / Region
              </label>
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="e.g. Noida, Delhi"
                className="w-full bg-[#080d1a] border border-[#1e293b] rounded-lg px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-emerald-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Plan Tier
              </label>
              <select
                value={tier}
                onChange={(e) => setTier(e.target.value as any)}
                className="w-full bg-[#080d1a] border border-[#1e293b] rounded-lg px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-emerald-500"
              >
                <option value="Starter">Starter (₹499/mo)</option>
                <option value="Pro">Kirana Pro (₹999/mo)</option>
                <option value="Enterprise">Enterprise (₹1,999/mo)</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Initial License Duration
              </label>
              <select
                value={validityDays}
                onChange={(e) => setValidityDays(e.target.value)}
                className="w-full bg-[#080d1a] border border-[#1e293b] rounded-lg px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-emerald-500"
              >
                <option value="30">30 Days Trial / Monthly</option>
                <option value="90">90 Days Quarterly</option>
                <option value="365">365 Days Annual</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Market / Area Address
              </label>
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Shop No., Market name"
                className="w-full bg-[#080d1a] border border-[#1e293b] rounded-lg px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          <div className="pt-2 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-slate-400 hover:text-slate-200 bg-[#162238] rounded-lg transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-500 rounded-lg transition-colors shadow-sm"
            >
              Provision Store Account
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// -------------------------------------------------------------
// 5. SETTLE KHATA PAYMENT MODAL
// -------------------------------------------------------------
interface SettleKhataModalProps {
  isOpen: boolean;
  onClose: () => void;
  customer: Customer | null;
  onSettle: (customerId: string, amountPaid: number) => void;
}

export const SettleKhataModal: React.FC<SettleKhataModalProps> = ({
  isOpen,
  onClose,
  customer,
  onSettle,
}) => {
  const [amount, setAmount] = useState('');

  if (!isOpen || !customer) return null;

  const handleSettle = (e: React.FormEvent) => {
    e.preventDefault();
    const paid = parseFloat(amount) || 0;
    if (paid <= 0) return;
    onSettle(customer.id, paid);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="relative w-full max-w-sm bg-[#111a2e] border border-[#1e293b] rounded-xl shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#1e293b] bg-[#0c1322]">
          <div className="flex items-center gap-2">
            <CreditCard className="w-5 h-5 text-amber-400" />
            <h3 className="text-base font-semibold text-slate-100">Record Khata Repayment</h3>
          </div>
          <button 
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-100 hover:bg-[#1e293b] rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSettle} className="p-6 space-y-4">
          <div className="p-3 bg-[#080d1a] border border-[#1e293b] rounded-lg text-xs space-y-1">
            <div className="flex justify-between text-slate-400">
              <span>Customer:</span>
              <span className="font-semibold text-slate-200">{customer.name}</span>
            </div>
            <div className="flex justify-between text-slate-400">
              <span>Phone:</span>
              <span className="text-slate-200">+91 {customer.phone}</span>
            </div>
            <div className="flex justify-between text-slate-400 pt-1 border-t border-[#1e293b]">
              <span>Current Outstanding:</span>
              <span className="font-bold text-amber-400">{formatINR(customer.khataBalance)}</span>
            </div>
          </div>

          <div>
            <div className="flex justify-between items-center mb-1">
              <label className="text-xs font-medium text-slate-300">
                Amount Received (₹) *
              </label>
              <button
                type="button"
                onClick={() => setAmount(customer.khataBalance.toString())}
                className="text-[11px] text-cyan-400 hover:underline"
              >
                Clear Full Balance
              </button>
            </div>
            <input
              type="number"
              required
              min="1"
              max={customer.khataBalance}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="e.g. 500"
              className="w-full bg-[#080d1a] border border-[#1e293b] rounded-lg px-3 py-2 text-sm text-slate-100 font-mono focus:outline-none focus:border-amber-500"
            />
          </div>

          <div className="pt-2 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-slate-400 hover:text-slate-200 bg-[#162238] rounded-lg transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-semibold text-white bg-amber-600 hover:bg-amber-500 rounded-lg transition-colors shadow-sm"
            >
              Confirm Received
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// -------------------------------------------------------------
// 6. ONBOARD NEW REGIONAL ONBOARDER MODAL (PARTNER AGENT)
// -------------------------------------------------------------
interface OnboardOnboarderModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOnboard: (newOnboarder: OnboarderProfile) => void;
}

export const OnboardOnboarderModal: React.FC<OnboardOnboarderModalProps> = ({
  isOpen,
  onClose,
  onOnboard,
}) => {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [loginId, setLoginId] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [zone, setZone] = useState('Rajasthan & Jaipur Cluster');
  const [role, setRole] = useState('Regional Franchise Partner');
  const [commissionRate, setCommissionRate] = useState('0.30');

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    const rate = parseFloat(commissionRate) || 0.25;
    const now = new Date();
    const joinedDate = now.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });

    const defaultLogin = name.toLowerCase().replace(/[^a-z0-9]/g, '') + '.partner';
    const finalLoginId = loginId.trim() || defaultLogin;
    const finalPassword = password.trim() || 'partner@123';

    const newAgent: OnboarderProfile = {
      id: `onboarder-${Date.now().toString(36)}`,
      loginId: finalLoginId,
      password: finalPassword,
      name: name.trim(),
      phone: phone.trim() || '9899001122',
      zone: zone.trim() || 'Regional Territory',
      role,
      commissionRate: rate,
      storesManagedCount: 0,
      joinedDate,
      status: 'ACTIVE',
    };

    onOnboard(newAgent);
    setName('');
    setPhone('');
    setLoginId('');
    setPassword('');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="relative w-full max-w-md bg-[#111a2e] border border-[#1e293b] rounded-xl shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#1e293b] bg-[#0c1322]">
          <div className="flex items-center gap-2">
            <UserCheck className="w-5 h-5 text-cyan-400" />
            <h3 className="text-base font-semibold text-slate-100">Onboard Regional Onboarder / Agent</h3>
          </div>
          <button 
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-100 hover:bg-[#1e293b] rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">
              Agent / Onboarder Full Name *
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Rajesh Shekhawat, Amit Deshmukh"
              className="w-full bg-[#080d1a] border border-[#1e293b] rounded-lg px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-cyan-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                WhatsApp Phone *
              </label>
              <div className="flex items-center gap-1">
                <span className="text-xs text-slate-500 font-mono">+91</span>
                <input
                  type="text"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="10 digit number"
                  className="w-full bg-[#080d1a] border border-[#1e293b] rounded-lg px-2.5 py-2 text-xs text-slate-100 font-mono focus:outline-none focus:border-cyan-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Designation / Role
              </label>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value)}
                className="w-full bg-[#080d1a] border border-[#1e293b] rounded-lg px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-cyan-500"
              >
                <option value="Regional Franchise Partner">Regional Franchise Partner</option>
                <option value="Territory Growth Lead">Territory Growth Lead</option>
                <option value="Zonal Field Executive">Zonal Field Executive</option>
                <option value="Area Onboarding Specialist">Area Onboarding Specialist</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">
              Assigned Territory / Cluster Zone *
            </label>
            <input
              type="text"
              required
              value={zone}
              onChange={(e) => setZone(e.target.value)}
              placeholder="e.g. Rajasthan & Jaipur Cluster, South Delhi & Noida"
              className="w-full bg-[#080d1a] border border-[#1e293b] rounded-lg px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-cyan-500"
            />
          </div>

          {/* Onboarder / Admin Login Credentials */}
          <div className="p-3.5 bg-[#080d1a] border border-cyan-500/30 rounded-xl space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-xs font-bold text-cyan-300">
                <Key className="w-4 h-4 text-cyan-400" />
                <span>Onboarder Console Credentials *</span>
              </div>
              <span className="text-[10px] text-slate-500 font-mono">Protected</span>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-medium text-slate-300 mb-1">
                  Partner Login ID *
                </label>
                <input
                  type="text"
                  required
                  value={loginId}
                  onChange={(e) => setLoginId(e.target.value)}
                  placeholder={name ? `${name.toLowerCase().replace(/[^a-z0-9]/g, '')}.partner` : 'e.g. rajesh.partner'}
                  className="w-full bg-[#111a2e] border border-[#1e293b] rounded-lg px-2.5 py-1.5 text-xs text-slate-100 font-mono focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-300 mb-1">
                  Console Password *
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="e.g. partner@123"
                    className="w-full bg-[#111a2e] border border-[#1e293b] rounded-lg pl-2.5 pr-8 py-1.5 text-xs text-slate-100 font-mono focus:outline-none focus:border-cyan-500"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-2 top-2 text-slate-400 hover:text-slate-200 transition-colors"
                  >
                    {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                GMV Commission Share (%)
              </label>
              <select
                value={commissionRate}
                onChange={(e) => setCommissionRate(e.target.value)}
                className="w-full bg-[#080d1a] border border-[#1e293b] rounded-lg px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-cyan-500 font-mono"
              >
                <option value="0.25">0.25% (Standard)</option>
                <option value="0.30">0.30% (Growth Hub)</option>
                <option value="0.40">0.40% (High Volume)</option>
                <option value="0.50">0.50% (Senior Partner)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Monthly Store Retainer
              </label>
              <div className="px-3 py-2 rounded-lg bg-[#080d1a] border border-[#1e293b] text-xs font-mono text-emerald-400 font-bold">
                ₹200 / Active Store
              </div>
            </div>
          </div>

          <div className="p-3 bg-cyan-500/10 border border-cyan-500/20 rounded-lg text-[11px] text-cyan-300">
            💡 Once onboarded, this regional partner will appear immediately in the top Persona Switcher dropdown for instant administration access.
          </div>

          <div className="pt-2 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-slate-400 hover:text-slate-200 bg-[#162238] rounded-lg transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-semibold text-white bg-cyan-600 hover:bg-cyan-500 rounded-lg transition-colors shadow-sm"
            >
              Provision Regional Agent
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// -------------------------------------------------------------
// 7. EDIT SKU PROMOTIONAL DISCOUNT MODAL
// -------------------------------------------------------------
export interface EditDiscountModalProps {
  isOpen: boolean;
  onClose: () => void;
  product: ProductItem | null;
  onSaveDiscount: (productId: string, discountPercent: number) => void;
}

export const EditDiscountModal: React.FC<EditDiscountModalProps> = ({
  isOpen,
  onClose,
  product,
  onSaveDiscount,
}) => {
  const [discountInput, setDiscountInput] = useState('0');

  // Sync state whenever the product changes or modal opens
  React.useEffect(() => {
    if (product) {
      setDiscountInput(product.discountPercent?.toString() || '0');
    }
  }, [product, isOpen]);

  if (!isOpen || !product) return null;

  const currentDiscount = product.discountPercent || 0;
  const newDiscount = Math.min(100, Math.max(0, parseFloat(discountInput) || 0));
  const effectivePrice = Math.round(product.mrp * (1 - newDiscount / 100));
  const unitProfit = effectivePrice - product.costPrice;
  const marginPct = effectivePrice > 0 ? ((unitProfit / effectivePrice) * 100).toFixed(1) : '0.0';
  const isLossMaking = effectivePrice < product.costPrice;
  const unitSavings = product.mrp - effectivePrice;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveDiscount(product.id, newDiscount);
    onClose();
  };

  const handleClearDiscount = () => {
    onSaveDiscount(product.id, 0);
    onClose();
  };

  const presetDiscounts = [0, 5, 8, 10, 12, 15, 20, 25, 30];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="relative w-full max-w-md bg-[#111a2e] border border-[#1e293b] rounded-xl shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#1e293b] bg-[#0c1322]">
          <div className="flex items-center gap-2">
            <Tag className="w-5 h-5 text-emerald-400" />
            <h3 className="text-base font-semibold text-slate-100">Set SKU Discount Offer</h3>
          </div>
          <button 
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-100 hover:bg-[#1e293b] rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {/* Product Header Card */}
          <div className="p-3.5 bg-[#080d1a] border border-[#1e293b] rounded-lg">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="text-2xl">{product.imageEmoji || '📦'}</span>
                <div>
                  <div className="font-semibold text-slate-100 text-sm">{product.name}</div>
                  <div className="text-xs text-slate-400">{product.unit} · {product.category}</div>
                </div>
              </div>
              <span className="text-xs font-mono px-2 py-0.5 rounded bg-[#162238] text-slate-300 border border-[#1e293b]">
                {product.stock} in stock
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2 mt-3 pt-3 border-t border-[#1e293b]/70 text-xs">
              <div className="text-slate-400">
                Cost Price: <span className="font-mono font-bold text-slate-200">₹{product.costPrice}</span>
              </div>
              <div className="text-right text-slate-400">
                Printed MRP: <span className="font-mono font-bold text-slate-200">₹{product.mrp}</span>
              </div>
            </div>
          </div>

          {/* Discount Percentage Input & Slider */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-medium text-slate-300 flex items-center gap-1.5">
                <span>Promotional Discount Percentage</span>
              </label>
              <div className="flex items-center gap-1">
                <span className="text-xs font-mono font-bold text-emerald-400 text-sm">
                  {newDiscount}%
                </span>
                <span className="text-xs text-slate-400">OFF</span>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <input
                type="number"
                min="0"
                max="100"
                step="1"
                value={discountInput}
                onChange={(e) => setDiscountInput(e.target.value)}
                className="w-24 bg-[#080d1a] border border-[#1e293b] focus:border-emerald-500 rounded-lg px-3 py-2 text-center text-sm font-mono font-bold text-emerald-400 focus:outline-none"
              />
              <input
                type="range"
                min="0"
                max="50"
                step="1"
                value={newDiscount > 50 ? 50 : newDiscount}
                onChange={(e) => setDiscountInput(e.target.value)}
                className="flex-1 accent-emerald-500 cursor-pointer"
              />
            </div>

            {/* Quick 1-Click Preset Buttons */}
            <div className="flex items-center gap-1.5 flex-wrap mt-2.5">
              <span className="text-[11px] text-slate-400">Presets:</span>
              {presetDiscounts.map((pct) => (
                <button
                  key={pct}
                  type="button"
                  onClick={() => setDiscountInput(pct.toString())}
                  className={`px-2 py-0.5 text-xs rounded transition-colors ${
                    newDiscount === pct && discountInput !== ''
                      ? 'bg-emerald-500/25 text-emerald-300 border border-emerald-500/50 font-bold'
                      : 'bg-[#080d1a] text-slate-400 hover:text-slate-200 border border-[#1e293b]'
                  }`}
                >
                  {pct === 0 ? '0% (Full MRP)' : `${pct}%`}
                </button>
              ))}
            </div>
          </div>

          {/* Pricing & Margin Intelligence Card */}
          <div className="p-3.5 bg-[#080d1a] border border-[#1e293b] rounded-lg text-xs space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-slate-400 font-medium">Customer & Profit Impact</span>
              {newDiscount > 0 ? (
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                  🏷️ ₹{unitSavings} Savings per Unit
                </span>
              ) : (
                <span className="text-[11px] text-slate-500">Regular Non-Discounted Price</span>
              )}
            </div>

            <div className="grid grid-cols-3 gap-2 pt-1 border-t border-[#1e293b]">
              <div>
                <span className="text-[10px] text-slate-500 block">Selling Price</span>
                <div className="font-mono font-bold text-sm text-slate-100 flex items-center gap-1.5">
                  <span className="text-emerald-400">₹{effectivePrice}</span>
                  {newDiscount > 0 && (
                    <span className="text-[10px] line-through text-slate-500 font-normal">₹{product.mrp}</span>
                  )}
                </div>
              </div>
              <div>
                <span className="text-[10px] text-slate-500 block">Unit Gross Profit</span>
                <span className={`font-mono font-bold text-sm ${unitProfit >= 0 ? 'text-cyan-400' : 'text-rose-400'}`}>
                  {unitProfit >= 0 ? `+₹${unitProfit}` : `-₹${Math.abs(unitProfit)}`}
                </span>
              </div>
              <div>
                <span className="text-[10px] text-slate-500 block">Gross Margin</span>
                <span className={`font-mono font-bold text-sm ${Number(marginPct) >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                  {marginPct}%
                </span>
              </div>
            </div>

            {isLossMaking && (
              <div className="p-2 bg-rose-500/10 border border-rose-500/20 rounded text-[11px] text-rose-300 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
                <span>
                  Warning: Discount reduces price below cost price (₹{product.costPrice}). You will incur a loss of ₹{product.costPrice - effectivePrice} per unit sold!
                </span>
              </div>
            )}
          </div>

          <div className="pt-2 flex items-center justify-between gap-2">
            {currentDiscount > 0 ? (
              <button
                type="button"
                onClick={handleClearDiscount}
                className="px-3 py-2 text-xs font-medium text-rose-400 hover:text-rose-300 hover:bg-rose-500/10 rounded-lg transition-colors border border-rose-500/20"
              >
                Clear Discount (0%)
              </button>
            ) : <div />}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs font-medium text-slate-400 hover:text-slate-200 bg-[#162238] rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-500 rounded-lg transition-colors shadow-sm"
              >
                Apply Discount Offer
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
