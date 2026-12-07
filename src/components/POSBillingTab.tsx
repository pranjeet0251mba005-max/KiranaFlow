import React, { useState, useMemo, useEffect } from 'react';
import { 
  Search, 
  Plus, 
  Minus, 
  Trash2, 
  QrCode, 
  DollarSign, 
  CreditCard, 
  BookOpen, 
  ShoppingBag, 
  User, 
  Phone, 
  MapPin, 
  AlertTriangle, 
  CheckCircle, 
  ScanLine,
  ArrowRight,
  TrendingUp,
  Percent,
  Edit3,
  Check,
  Copy,
  ExternalLink,
  ShieldCheck,
  Image as ImageIcon,
  Upload,
  X as XIcon,
  Sparkles
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { 
  ProductItem, 
  ProductCategory, 
  CartItem, 
  PaymentMode, 
  Customer, 
  StoreProfile, 
  SaleTransaction 
} from '../types';
import { 
  formatINR, 
  calculateCartTotals, 
  isLowStock, 
  generateInvoiceNumber,
  getMonthShortName,
  getPeriodLabel,
  getMonthlyBenchmark
} from '../utils/calculations';
import { MonthYearSelector } from './MonthYearSelector';

interface POSBillingTabProps {
  products: ProductItem[];
  customers: Customer[];
  store: StoreProfile;
  cart: CartItem[];
  selectedMonth: string;
  selectedYear: number;
  onSelectMonth: (month: string) => void;
  onSelectYear: (year: number) => void;
  onUpdateCart: (newCart: CartItem[]) => void;
  onCompleteSale: (transaction: SaleTransaction) => void;
  onUpdateStoreUPI?: (storeId: string, newUpiId: string) => void;
  onUpdateStoreQRImage?: (storeId: string, imageUrl: string | null) => void;
}

export const POSBillingTab: React.FC<POSBillingTabProps> = ({
  products,
  customers,
  store,
  cart,
  selectedMonth,
  selectedYear,
  onSelectMonth,
  onSelectYear,
  onUpdateCart,
  onCompleteSale,
  onUpdateStoreUPI,
  onUpdateStoreQRImage,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<ProductCategory>('All');
  const [barcodeInput, setBarcodeInput] = useState('');

  // Checkout inputs
  const [customerName, setCustomerName] = useState('Pooja Sharma');
  const [customerPhone, setCustomerPhone] = useState('9876543210');
  const [customerAddress, setCustomerAddress] = useState('Flat 402, Shipra Sun City');
  const [paymentMode, setPaymentMode] = useState<PaymentMode>('CASH');
  const [validationError, setValidationError] = useState<string | null>(null);

  // UPI VPA state & editing
  const [isEditingUpi, setIsEditingUpi] = useState(false);
  const [customUpiInput, setCustomUpiInput] = useState(store.upiId || '');
  const [copiedUpi, setCopiedUpi] = useState(false);

  // Custom QR Standee Image State
  const [qrDisplayMode, setQrDisplayMode] = useState<'DYNAMIC_AMOUNT' | 'CUSTOM_STANDEE'>(
    store.qrImageUrl ? 'CUSTOM_STANDEE' : 'DYNAMIC_AMOUNT'
  );
  const [isAddingQrImage, setIsAddingQrImage] = useState(false);
  const [qrImageUrlInput, setQrImageUrlInput] = useState('');
  const fileInputRef = React.useRef<HTMLInputElement | null>(null);

  // Synchronize when active store changes
  useEffect(() => {
    setCustomUpiInput(store.upiId || '');
    setIsEditingUpi(false);
    if (store.qrImageUrl) {
      setQrDisplayMode('CUSTOM_STANDEE');
    } else {
      setQrDisplayMode('DYNAMIC_AMOUNT');
    }
  }, [store.upiId, store.id, store.qrImageUrl]);

  // Handle local image file upload (PNG/JPG to DataURL)
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      alert('Please select a valid image file (PNG, JPG, SVG, WebP).');
      return;
    }

    const reader = new FileReader();
    reader.onload = (uploadEvent) => {
      const dataUrl = uploadEvent.target?.result as string;
      if (dataUrl) {
        onUpdateStoreQRImage?.(store.id, dataUrl);
        setQrDisplayMode('CUSTOM_STANDEE');
        setIsAddingQrImage(false);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = ''; // Reset input
  };

  const handleSaveQrImageUrl = (e: React.FormEvent) => {
    e.preventDefault();
    if (!qrImageUrlInput.trim()) return;
    onUpdateStoreQRImage?.(store.id, qrImageUrlInput.trim());
    setQrDisplayMode('CUSTOM_STANDEE');
    setIsAddingQrImage(false);
    setQrImageUrlInput('');
  };

  const handleRemoveQrImage = () => {
    if (window.confirm('Remove custom QR code image for this store?')) {
      onUpdateStoreQRImage?.(store.id, null);
      setQrDisplayMode('DYNAMIC_AMOUNT');
    }
  };

  const handleSaveUpi = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!customUpiInput.trim() || !customUpiInput.includes('@')) {
      alert('Please enter a valid UPI VPA address containing "@" (e.g. yourname@icici, 9829011223@paytm)');
      return;
    }
    onUpdateStoreUPI?.(store.id, customUpiInput.trim());
    setIsEditingUpi(false);
  };

  const handleCopyUpi = () => {
    navigator.clipboard.writeText(store.upiId);
    setCopiedUpi(true);
    setTimeout(() => setCopiedUpi(false), 2000);
  };

  // Match existing customer if phone or name aligns
  const matchingCustomer = useMemo(() => {
    return customers.find(
      (c) => c.phone === customerPhone || c.name.toLowerCase() === customerName.toLowerCase()
    );
  }, [customers, customerPhone, customerName]);

  const categories: ProductCategory[] = [
    'All',
    'Staples',
    'Oils & Ghee',
    'Dairy & Eggs',
    'Packaged Foods',
    'Spices & Masala',
    'Snacks & Biscuits',
    'Hygiene & Cleaning',
  ];

  // Filtered catalog
  const filteredProducts = useMemo(() => {
    return products.filter((prod) => {
      const matchCat = selectedCategory === 'All' || prod.category === selectedCategory;
      const matchQuery = 
        prod.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        prod.category.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (prod.barcode && prod.barcode.includes(searchQuery));
      return matchCat && matchQuery;
    });
  }, [products, selectedCategory, searchQuery]);

  // Cart operations
  const addToCart = (product: ProductItem) => {
    const existingIndex = cart.findIndex((item) => item.product.id === product.id);
    if (existingIndex > -1) {
      const updated = [...cart];
      updated[existingIndex].quantity += 1;
      onUpdateCart(updated);
    } else {
      onUpdateCart([...cart, { product, quantity: 1, discountPercent: product.discountPercent || 0 }]);
    }
  };

  const updateQuantity = (productId: string, delta: number) => {
    const updated = cart
      .map((item) => {
        if (item.product.id === productId) {
          const newQty = item.quantity + delta;
          return newQty > 0 ? { ...item, quantity: newQty } : null;
        }
        return item;
      })
      .filter(Boolean) as CartItem[];

    onUpdateCart(updated);
  };

  const updateDiscount = (productId: string, discount: number) => {
    const boundedDiscount = Math.max(0, Math.min(100, isNaN(discount) ? 0 : discount));
    const updated = cart.map((item) => {
      if (item.product.id === productId) {
        return { ...item, discountPercent: boundedDiscount };
      }
      return item;
    });
    onUpdateCart(updated);
  };

  const removeFromCart = (productId: string) => {
    onUpdateCart(cart.filter((item) => item.product.id !== productId));
  };

  const clearCart = () => {
    onUpdateCart([]);
  };

  // Barcode scanner simulation
  const handleBarcodeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!barcodeInput.trim()) return;

    const matched = products.find(
      (p) => p.barcode === barcodeInput.trim() || p.id === barcodeInput.trim()
    );

    if (matched) {
      addToCart(matched);
      setBarcodeInput('');
    } else {
      // If no exact barcode, try matching name start
      const byName = products.find((p) =>
        p.name.toLowerCase().includes(barcodeInput.toLowerCase())
      );
      if (byName) {
        addToCart(byName);
        setBarcodeInput('');
      } else {
        alert(`SKU/Barcode '${barcodeInput}' not found in inventory.`);
      }
    }
  };

  // Quick pick customer
  const selectCustomer = (cust: Customer) => {
    setCustomerName(cust.name);
    setCustomerPhone(cust.phone);
    setCustomerAddress(cust.address);
    setValidationError(null);
  };

  // Computed cart totals
  const totals = useMemo(() => calculateCartTotals(cart), [cart]);

  // Outstanding Khata calculation
  const previousKhataBalance = matchingCustomer ? matchingCustomer.khataBalance : 0;
  const newKhataBalance = paymentMode === 'UDHAR' 
    ? previousKhataBalance + totals.netTotal 
    : previousKhataBalance;

  // Checkout submission
  const handleCompleteSale = () => {
    if (cart.length === 0) {
      setValidationError('Please add at least one item to cart before checkout.');
      return;
    }

    if (paymentMode === 'UDHAR' && (!customerName.trim() || !customerPhone.trim())) {
      setValidationError('Customer Name and 10-digit Phone are mandatory for Credit/Udhar (Khata).');
      return;
    }

    setValidationError(null);

    const now = new Date();
    const day = String(now.getDate()).padStart(2, '0');
    const monthShort = selectedMonth === 'ALL'
      ? now.toLocaleDateString('en-IN', { month: 'short' })
      : getMonthShortName(selectedMonth);
    const timeStr = now.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
    const timestampStr = `${day} ${monthShort} ${selectedYear}, ${timeStr}`;

    const transaction: SaleTransaction = {
      id: `tx-${Date.now()}`,
      invoiceNumber: generateInvoiceNumber(store.totalInvoices),
      timestamp: timestampStr,
      customerName: customerName.trim() || 'Walk-in Cash Customer',
      customerPhone: customerPhone.trim(),
      customerAddress: customerAddress.trim() || 'Local Counter',
      items: cart.map((item) => {
        const itemSubtotal = item.product.mrp * item.quantity;
        const discountVal = (itemSubtotal * (item.discountPercent || 0)) / 100;
        const lineTotal = itemSubtotal - discountVal;
        const lineCost = item.product.costPrice * item.quantity;
        return {
          productId: item.product.id,
          name: item.product.name,
          quantity: item.quantity,
          unit: item.product.unit,
          costPrice: item.product.costPrice,
          mrp: item.product.mrp,
          discountPercent: item.discountPercent,
          lineTotal: Math.round(lineTotal),
          lineProfit: Math.round(lineTotal - lineCost),
        };
      }),
      subtotal: totals.subtotal,
      discountTotal: totals.discountTotal,
      netTotal: totals.netTotal,
      grossProfit: totals.grossProfit,
      paymentMode,
      previousKhata: previousKhataBalance,
      newKhataBalance,
    };

    onCompleteSale(transaction);
  };

  const periodLabel = getPeriodLabel(selectedMonth, selectedYear);
  const benchmark = getMonthlyBenchmark(store, selectedMonth, selectedYear);

  return (
    <div className="space-y-4 pb-12">
      {/* Accounting & Invoicing Period Selector */}
      <MonthYearSelector
        selectedMonth={selectedMonth}
        selectedYear={selectedYear}
        onChangeMonth={onSelectMonth}
        onChangeYear={onSelectYear}
        label="POS Billing & Invoicing Cycle:"
        badgeText={`Cycle: ${benchmark.totalInvoices} est. bills`}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* ------------------------------------------------------------- */}
      {/* LEFT PANEL: PRODUCT SEARCH, QUICK GRID & CART (Cols 1 to 7)  */}
      {/* ------------------------------------------------------------- */}
      <div className="lg:col-span-7 space-y-6">
        
        {/* Search, Barcode & Category Filters */}
        <div className="bg-[#111a2e] border border-[#1e293b] rounded-xl p-4 space-y-3 shadow-sm">
          <div className="flex flex-col sm:flex-row items-center gap-3">
            {/* Search Input */}
            <div className="relative flex-1 w-full">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by product name, category, or barcode..."
                className="w-full bg-[#080d1a] border border-[#1e293b] rounded-lg pl-9 pr-3 py-2 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-cyan-500"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="text-xs text-slate-500 hover:text-slate-300 absolute right-3 top-2.5"
                >
                  Clear
                </button>
              )}
            </div>

            {/* Quick Barcode Scanner Form */}
            <form onSubmit={handleBarcodeSubmit} className="flex items-center gap-1 w-full sm:w-auto">
              <div className="relative flex-1 sm:w-36">
                <ScanLine className="w-3.5 h-3.5 text-cyan-400 absolute left-2.5 top-2.5" />
                <input
                  type="text"
                  value={barcodeInput}
                  onChange={(e) => setBarcodeInput(e.target.value)}
                  placeholder="Scan barcode..."
                  className="w-full bg-[#080d1a] border border-[#1e293b] rounded-lg pl-8 pr-2 py-2 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-cyan-500 font-mono"
                />
              </div>
              <button
                type="submit"
                className="px-3 py-2 bg-cyan-600 hover:bg-cyan-500 text-white rounded-lg text-xs font-medium transition-colors shrink-0"
              >
                Scan Add
              </button>
            </form>
          </div>

          {/* Category Filter Buttons */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 pt-1 no-scrollbar text-xs">
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1.5 rounded-lg whitespace-nowrap font-medium transition-all ${
                  selectedCategory === cat
                    ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 shadow-sm'
                    : 'bg-[#080d1a] text-slate-400 hover:text-slate-200 border border-[#1e293b]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Quick-Add Product Cards Grid */}
        <div className="bg-[#111a2e] border border-[#1e293b] rounded-xl p-4 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-xs font-semibold text-slate-300 uppercase tracking-wider">
              Quick-Add Kirana Essentials ({filteredProducts.length})
            </h2>
            <span className="text-[11px] text-slate-500">Tap card to add to active cart</span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 max-h-[340px] overflow-y-auto pr-1">
            {filteredProducts.map((product) => {
              const low = isLowStock(product.stock);
              return (
                <button
                  key={product.id}
                  onClick={() => addToCart(product)}
                  className="flex flex-col text-left p-3 rounded-xl bg-[#080d1a] hover:bg-[#14213d] border border-[#1e293b] hover:border-cyan-500/50 transition-all group relative overflow-hidden focus:outline-none focus:ring-1 focus:ring-cyan-500"
                >
                  <div className="flex items-start justify-between gap-1 w-full mb-1.5">
                    <span className="text-xl group-hover:scale-110 transition-transform">{product.imageEmoji || '📦'}</span>
                    <span className={`text-[10px] font-mono px-1.5 py-0.5 rounded font-medium ${
                      product.stock <= 2 
                        ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                        : low
                        ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                        : 'bg-emerald-500/10 text-emerald-300'
                    }`}>
                      {product.stock} in stock
                    </span>
                  </div>

                  <div className="font-medium text-xs text-slate-100 line-clamp-1 group-hover:text-cyan-300 transition-colors">
                    {product.name}
                  </div>
                  <div className="text-[10px] text-slate-400 mb-2">{product.unit} · {product.category}</div>

                  <div className="mt-auto flex items-center justify-between w-full pt-1.5 border-t border-[#1e293b]/70">
                    <div>
                      {product.discountPercent && product.discountPercent > 0 ? (
                        <div>
                          <div className="flex items-center gap-1">
                            <span className="text-xs font-bold text-emerald-400 font-mono">
                              ₹{Math.round(product.mrp * (1 - product.discountPercent / 100))}
                            </span>
                            <span className="text-[10px] line-through text-slate-500 font-mono">
                              ₹{product.mrp}
                            </span>
                            <span className="text-[9px] bg-emerald-500/20 text-emerald-300 font-bold px-1 rounded">
                              {product.discountPercent}%
                            </span>
                          </div>
                          <span className="text-[10px] text-slate-500 block">Cost ₹{product.costPrice}</span>
                        </div>
                      ) : (
                        <div>
                          <span className="text-xs font-bold text-slate-100 font-mono">₹{product.mrp}</span>
                          <span className="text-[10px] text-slate-500 block">Cost ₹{product.costPrice}</span>
                        </div>
                      )}
                    </div>
                    <div className="w-6 h-6 rounded bg-[#1e293b] group-hover:bg-cyan-500 text-slate-300 group-hover:text-black flex items-center justify-center transition-colors">
                      <Plus className="w-3.5 h-3.5" />
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Dynamic Cart Table */}
        <div className="bg-[#111a2e] border border-[#1e293b] rounded-xl p-4 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <ShoppingBag className="w-4 h-4 text-cyan-400" />
              <h2 className="text-sm font-semibold text-slate-100">
                Active Invoicing Cart ({cart.length} items, {totals.totalUnits} units)
              </h2>
            </div>
            {cart.length > 0 && (
              <button
                onClick={clearCart}
                className="text-xs text-rose-400 hover:text-rose-300 transition-colors"
              >
                Clear Cart
              </button>
            )}
          </div>

          {cart.length === 0 ? (
            <div className="p-8 text-center bg-[#080d1a] border border-[#1e293b] rounded-lg">
              <ShoppingBag className="w-8 h-8 text-slate-600 mx-auto mb-2" />
              <p className="text-xs text-slate-400">Cart is empty.</p>
              <p className="text-[11px] text-slate-500 mt-0.5">Click any product in the essentials grid or scan barcode to add.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#1e293b] text-slate-400 text-[11px]">
                    <th className="py-2 px-2 font-medium">Item Details</th>
                    <th className="py-2 px-2 font-medium text-center">Qty</th>
                    <th className="py-2 px-2 font-medium text-right">MRP</th>
                    <th className="py-2 px-2 font-medium text-center">Disc %</th>
                    <th className="py-2 px-2 font-medium text-right">Line Total</th>
                    <th className="py-2 px-2 font-medium text-right text-emerald-400">Est. Profit</th>
                    <th className="py-2 px-1 text-center"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1e293b]">
                  {cart.map((item) => {
                    const lineSubtotal = item.product.mrp * item.quantity;
                    const lineDisc = (lineSubtotal * (item.discountPercent || 0)) / 100;
                    const lineNet = lineSubtotal - lineDisc;
                    const lineCost = item.product.costPrice * item.quantity;
                    const lineProfit = Math.round(lineNet - lineCost);

                    return (
                      <tr key={item.product.id} className="hover:bg-[#162238]/40 transition-colors">
                        <td className="py-2.5 px-2">
                          <div className="font-semibold text-slate-200">{item.product.name}</div>
                          <div className="text-[10px] text-slate-400">{item.product.unit}</div>
                        </td>
                        <td className="py-2.5 px-2">
                          <div className="flex items-center justify-center gap-1.5">
                            <button
                              onClick={() => updateQuantity(item.product.id, -1)}
                              className="w-5 h-5 rounded bg-[#1e293b] hover:bg-[#2e3b52] text-slate-300 flex items-center justify-center transition-colors"
                              aria-label={`Decrease ${item.product.name} quantity`}
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                            <span className="w-6 text-center font-bold text-slate-100 font-mono">{item.quantity}</span>
                            <button
                              onClick={() => updateQuantity(item.product.id, 1)}
                              className="w-5 h-5 rounded bg-[#1e293b] hover:bg-[#2e3b52] text-slate-300 flex items-center justify-center transition-colors"
                              aria-label={`Increase ${item.product.name} quantity`}
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                          </div>
                        </td>
                        <td className="py-2.5 px-2 text-right font-mono text-slate-300">
                          ₹{item.product.mrp}
                        </td>
                        <td className="py-2.5 px-2 text-center">
                          <input
                            type="number"
                            min="0"
                            max="100"
                            value={item.discountPercent}
                            onChange={(e) => updateDiscount(item.product.id, parseFloat(e.target.value))}
                            className="w-12 text-center bg-[#080d1a] border border-[#1e293b] rounded py-0.5 text-xs text-slate-100 font-mono focus:outline-none focus:border-cyan-500"
                          />
                        </td>
                        <td className="py-2.5 px-2 text-right font-bold text-slate-100 font-mono">
                          ₹{Math.round(lineNet)}
                        </td>
                        <td className="py-2.5 px-2 text-right font-semibold text-emerald-400 font-mono text-[11px]">
                          +₹{lineProfit}
                        </td>
                        <td className="py-2.5 px-1 text-center">
                          <button
                            onClick={() => removeFromCart(item.product.id)}
                            className="p-1 text-slate-500 hover:text-rose-400 transition-colors"
                            aria-label={`Remove ${item.product.name}`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* ------------------------------------------------------------- */}
      {/* RIGHT PANEL: CUSTOMER CHECKOUT & KHATA (Cols 8 to 12)        */}
      {/* ------------------------------------------------------------- */}
      <div className="lg:col-span-5 space-y-6">
        
        {/* Customer Information Card */}
        <div className="bg-[#111a2e] border border-[#1e293b] rounded-xl p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <User className="w-4 h-4 text-cyan-400" />
              <h2 className="text-sm font-semibold text-slate-100">Customer Details</h2>
            </div>
            <span className="text-[11px] text-slate-400">Neighborhood / Khata</span>
          </div>

          {/* Quick Frequent Customers Pick List */}
          <div>
            <div className="text-[11px] text-slate-400 mb-1.5">Quick Select Loyal Customer:</div>
            <div className="flex flex-wrap gap-1.5">
              {customers.slice(0, 4).map((c) => (
                <button
                  key={c.id}
                  onClick={() => selectCustomer(c)}
                  className={`text-[11px] px-2.5 py-1 rounded-md transition-all font-medium ${
                    customerPhone === c.phone
                      ? 'bg-cyan-500 text-[#080d1a] font-bold'
                      : 'bg-[#080d1a] hover:bg-[#14213d] text-slate-300 border border-[#1e293b]'
                  }`}
                >
                  {c.name} {c.khataBalance > 0 && <span className="text-amber-400 font-mono">(₹{c.khataBalance})</span>}
                </button>
              ))}
            </div>
          </div>

          {/* Customer Inputs */}
          <div className="space-y-3 pt-1">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Customer Name
              </label>
              <input
                type="text"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="e.g. Pooja Sharma, Tiwari Ji"
                className="w-full bg-[#080d1a] border border-[#1e293b] rounded-lg px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-cyan-500"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  WhatsApp Phone
                </label>
                <div className="flex items-center gap-1">
                  <span className="text-xs text-slate-500 font-mono">+91</span>
                  <input
                    type="text"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="10 digit number"
                    className="w-full bg-[#080d1a] border border-[#1e293b] rounded-lg px-2.5 py-2 text-xs text-slate-100 font-mono focus:outline-none focus:border-cyan-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Local Address / Flat No
                </label>
                <input
                  type="text"
                  value={customerAddress}
                  onChange={(e) => setCustomerAddress(e.target.value)}
                  placeholder="e.g. Flat 402, Shipra"
                  className="w-full bg-[#080d1a] border border-[#1e293b] rounded-lg px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-cyan-500"
                />
              </div>
            </div>

            {/* Existing Khata balance indicator */}
            {matchingCustomer && matchingCustomer.khataBalance > 0 && (
              <div className="p-2.5 rounded-lg bg-amber-500/10 border border-amber-500/25 flex items-center justify-between text-xs text-amber-300">
                <span className="flex items-center gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
                  <span>Existing Khata Udhar:</span>
                </span>
                <span className="font-bold font-mono text-amber-400">
                  {formatINR(matchingCustomer.khataBalance)}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Payment Mode Selector */}
        <div className="bg-[#111a2e] border border-[#1e293b] rounded-xl p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-100">Select Payment Mode</h2>
            <span className="text-[11px] text-slate-400">Instant vs Udhar</span>
          </div>

          <div className="grid grid-cols-3 gap-2">
            {/* CASH */}
            <button
              onClick={() => setPaymentMode('CASH')}
              className={`flex flex-col items-center justify-center p-3 rounded-xl border text-xs font-semibold transition-all ${
                paymentMode === 'CASH'
                  ? 'bg-emerald-500/20 border-emerald-500 text-emerald-300 shadow-md shadow-emerald-500/10 ring-1 ring-emerald-500'
                  : 'bg-[#080d1a] border-[#1e293b] text-slate-400 hover:text-slate-200'
              }`}
            >
              <DollarSign className="w-5 h-5 mb-1 text-emerald-400" />
              <span>1. Cash Sale</span>
              <span className="text-[9px] text-emerald-400 font-normal mt-0.5">Instant Paid</span>
            </button>

            {/* UDHAR / KHATA */}
            <button
              onClick={() => setPaymentMode('UDHAR')}
              className={`flex flex-col items-center justify-center p-3 rounded-xl border text-xs font-semibold transition-all ${
                paymentMode === 'UDHAR'
                  ? 'bg-amber-500/20 border-amber-500 text-amber-300 shadow-md shadow-amber-500/10 ring-1 ring-amber-500'
                  : 'bg-[#080d1a] border-[#1e293b] text-slate-400 hover:text-slate-200'
              }`}
            >
              <BookOpen className="w-5 h-5 mb-1 text-amber-400" />
              <span>2. Credit (Khata)</span>
              <span className="text-[9px] text-amber-400 font-normal mt-0.5">Ledger Udhar</span>
            </button>

            {/* UPI SCAN */}
            <button
              onClick={() => setPaymentMode('UPI')}
              className={`flex flex-col items-center justify-center p-3 rounded-xl border text-xs font-semibold transition-all ${
                paymentMode === 'UPI'
                  ? 'bg-cyan-500/20 border-cyan-500 text-cyan-300 shadow-md shadow-cyan-500/10 ring-1 ring-cyan-500'
                  : 'bg-[#080d1a] border-[#1e293b] text-slate-400 hover:text-slate-200'
              }`}
            >
              <QrCode className="w-5 h-5 mb-1 text-cyan-400" />
              <span>3. UPI Scan</span>
              <span className="text-[9px] text-cyan-400 font-normal mt-0.5">Dynamic QR</span>
            </button>
          </div>

          {/* Conditional Display: If UPI, render dynamic QR code based on cart total with QR Image Support */}
          {paymentMode === 'UPI' && (
            <div className="p-4 bg-[#080d1a] border border-[#1e293b] rounded-xl space-y-3.5">
              {/* Hidden file input for QR code standee image upload */}
              <input
                type="file"
                ref={fileInputRef}
                onChange={handleFileChange}
                accept="image/*"
                className="hidden"
                aria-label="Upload custom QR code image"
              />

              {/* Header with Mode Toggle & Upload Button */}
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#1e293b]">
                <div className="flex items-center gap-2">
                  <QrCode className="w-4 h-4 text-cyan-400" />
                  <span className="text-xs font-semibold text-slate-100">Merchant UPI Payment QR</span>
                </div>

                <div className="flex items-center gap-1.5 flex-wrap">
                  {/* Switch between Dynamic NPCI QR and Custom Standee Image if image exists */}
                  {store.qrImageUrl && (
                    <div className="flex items-center bg-[#111a2e] border border-[#1e293b] rounded-lg p-0.5 text-[10px]">
                      <button
                        type="button"
                        onClick={() => setQrDisplayMode('DYNAMIC_AMOUNT')}
                        className={`px-2 py-0.5 rounded font-medium transition-all ${
                          qrDisplayMode === 'DYNAMIC_AMOUNT'
                            ? 'bg-cyan-500 text-[#080d1a] font-bold'
                            : 'text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        ⚡ Dynamic (₹{totals.netTotal})
                      </button>
                      <button
                        type="button"
                        onClick={() => setQrDisplayMode('CUSTOM_STANDEE')}
                        className={`px-2 py-0.5 rounded font-medium transition-all ${
                          qrDisplayMode === 'CUSTOM_STANDEE'
                            ? 'bg-emerald-500 text-[#080d1a] font-bold'
                            : 'text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        🖼️ Standee Image
                      </button>
                    </div>
                  )}

                  {/* Button to Add/Upload QR Code Image */}
                  <button
                    type="button"
                    onClick={() => setIsAddingQrImage(!isAddingQrImage)}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-cyan-600/20 hover:bg-cyan-600/30 text-cyan-300 border border-cyan-500/30 text-[11px] font-semibold transition-all cursor-pointer"
                    title="Add or update custom QR code image (counter standee or sticker)"
                  >
                    <Upload className="w-3.5 h-3.5 text-cyan-400" />
                    <span>{store.qrImageUrl ? 'Change QR Image' : '+ Add QR Code Image'}</span>
                  </button>

                  {store.qrImageUrl && (
                    <button
                      type="button"
                      onClick={handleRemoveQrImage}
                      className="p-1 text-slate-500 hover:text-rose-400 rounded transition-colors"
                      title="Remove custom QR image"
                    >
                      <XIcon className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>

              {/* Expandable Add / Upload QR Image Form */}
              {isAddingQrImage && (
                <div className="p-3 bg-[#111a2e] border border-cyan-500/30 rounded-xl space-y-3 animate-in fade-in duration-150">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-cyan-300 flex items-center gap-1.5">
                      <ImageIcon className="w-3.5 h-3.5 text-cyan-400" />
                      <span>Upload Counter QR Standee / Sticker Image</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => setIsAddingQrImage(false)}
                      className="text-slate-500 hover:text-slate-300"
                    >
                      <XIcon className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <p className="text-[11px] text-slate-400 leading-normal">
                    Kirana stores often have physical Paytm, PhonePe, BharatPe, or GPay standees on their billing counter. Upload a photo or provide an image URL to display it here and on customer receipts.
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                    {/* Method 1: File Upload */}
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="p-3 rounded-lg border border-dashed border-cyan-500/50 hover:border-cyan-400 bg-[#080d1a] hover:bg-[#14213d] flex flex-col items-center justify-center gap-1.5 transition-colors cursor-pointer group"
                    >
                      <Upload className="w-5 h-5 text-cyan-400 group-hover:scale-110 transition-transform" />
                      <span className="text-xs font-semibold text-slate-200">Upload Image File</span>
                      <span className="text-[10px] text-slate-400">PNG, JPG, WebP from your device</span>
                    </button>

                    {/* Method 2: Image URL */}
                    <form onSubmit={handleSaveQrImageUrl} className="flex flex-col justify-between gap-2 p-2 bg-[#080d1a] border border-[#1e293b] rounded-lg">
                      <label className="text-[10px] font-medium text-slate-300">Or Paste Image URL:</label>
                      <input
                        type="url"
                        value={qrImageUrlInput}
                        onChange={(e) => setQrImageUrlInput(e.target.value)}
                        placeholder="https://example.com/my-standee-qr.png"
                        className="w-full bg-[#111a2e] border border-[#1e293b] rounded px-2 py-1 text-xs text-slate-100 focus:outline-none focus:border-cyan-500"
                      />
                      <button
                        type="submit"
                        disabled={!qrImageUrlInput.trim()}
                        className="w-full py-1 bg-cyan-600 hover:bg-cyan-500 disabled:bg-[#1e293b] disabled:text-slate-500 text-white rounded text-xs font-semibold transition-colors cursor-pointer"
                      >
                        Save Image URL
                      </button>
                    </form>
                  </div>
                </div>
              )}

              {/* Main Content: Info left, QR right */}
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                <div className="space-y-1 text-xs flex-1">
                  {/* VPA Display & Edit Toggle */}
                  <div className="flex items-center gap-2 pt-0.5 flex-wrap">
                    <span className="text-[11px] text-slate-400">Merchant VPA:</span>
                    <span className="font-mono text-xs font-semibold text-cyan-300 bg-cyan-950/40 px-2 py-0.5 rounded border border-cyan-500/30">
                      {store.upiId}
                    </span>
                    <button
                      type="button"
                      onClick={() => setIsEditingUpi(!isEditingUpi)}
                      className="inline-flex items-center gap-1 text-[11px] text-slate-400 hover:text-cyan-300 transition-colors underline cursor-pointer"
                      title="Edit store's UPI VPA / ID"
                    >
                      <Edit3 className="w-3 h-3" />
                      <span>{isEditingUpi ? 'Cancel' : 'Change VPA'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleCopyUpi}
                      className="inline-flex items-center gap-1 text-[11px] text-slate-400 hover:text-emerald-400 transition-colors cursor-pointer"
                      title="Copy UPI ID to clipboard"
                    >
                      {copiedUpi ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                      <span className={copiedUpi ? 'text-emerald-400 font-semibold' : ''}>
                        {copiedUpi ? 'Copied!' : 'Copy'}
                      </span>
                    </button>
                  </div>

                  {/* Inline VPA Edit Form */}
                  {isEditingUpi && (
                    <form onSubmit={handleSaveUpi} className="mt-2 p-2.5 bg-[#111a2e] border border-[#1e293b] rounded-lg space-y-2">
                      <div className="text-[11px] font-medium text-slate-300">
                        Update Merchant Virtual Payment Address (VPA):
                      </div>
                      <div className="flex items-center gap-1.5">
                        <input
                          type="text"
                          value={customUpiInput}
                          onChange={(e) => setCustomUpiInput(e.target.value)}
                          placeholder="e.g. karnistore@icici, 9829011223@paytm"
                          className="flex-1 bg-[#080d1a] border border-[#1e293b] rounded px-2.5 py-1 text-xs text-slate-100 font-mono focus:outline-none focus:border-cyan-500"
                        />
                        <button
                          type="submit"
                          className="px-3 py-1 bg-cyan-600 hover:bg-cyan-500 text-white rounded text-xs font-semibold transition-colors cursor-pointer"
                        >
                          Save VPA
                        </button>
                      </div>
                      {/* Popular Handle Shortcuts */}
                      <div className="flex items-center gap-1 text-[10px] text-slate-400 overflow-x-auto pb-0.5">
                        <span className="text-slate-500 shrink-0">Handles:</span>
                        {['@icici', '@paytm', '@ybl', '@okaxis', '@okhdfcbank', '@sbi'].map((handle) => (
                          <button
                            key={handle}
                            type="button"
                            onClick={() => {
                              const prefix = customUpiInput.split('@')[0] || store.name.toLowerCase().replace(/[^a-z0-9]/g, '');
                              setCustomUpiInput(`${prefix}${handle}`);
                            }}
                            className="px-1.5 py-0.5 bg-[#080d1a] hover:bg-cyan-500/20 hover:text-cyan-300 text-slate-400 border border-[#1e293b] rounded font-mono cursor-pointer"
                          >
                            {handle}
                          </button>
                        ))}
                      </div>
                    </form>
                  )}

                  <div className="text-[11px] text-slate-400 pt-1">
                    Billed Amount: <span className="font-bold text-slate-100 font-mono">₹{totals.netTotal}</span>
                  </div>
                  <div className="text-[10px] text-emerald-400 font-medium flex items-center gap-1">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Real-time NPCI standard UPI link</span>
                  </div>

                  {store.qrImageUrl && qrDisplayMode === 'CUSTOM_STANDEE' && (
                    <div className="text-[10px] text-cyan-300 font-medium flex items-center gap-1 pt-0.5">
                      <Sparkles className="w-3 h-3 text-cyan-400" />
                      <span>Showing uploaded store counter QR image</span>
                    </div>
                  )}
                </div>

                {/* QR Visual Display (Dynamic SVG OR Custom Standee Image) */}
                <div className="flex flex-col items-center justify-center shrink-0">
                  {qrDisplayMode === 'CUSTOM_STANDEE' && store.qrImageUrl ? (
                    <div className="relative p-1.5 bg-white rounded-xl shadow-lg border-2 border-emerald-500/50 flex flex-col items-center">
                      <img
                        src={store.qrImageUrl}
                        alt="Merchant Custom QR Standee"
                        className="w-28 h-28 object-contain rounded-lg bg-white"
                      />
                      <span className="text-[8px] font-bold text-emerald-800 bg-emerald-100 px-1.5 py-0.2 rounded mt-1">
                        Counter Standee
                      </span>
                    </div>
                  ) : (
                    <div className="p-2 bg-white rounded-xl shadow-md border border-slate-200">
                      <QRCodeSVG 
                        value={`upi://pay?pa=${encodeURIComponent(store.upiId)}&pn=${encodeURIComponent(store.name)}&am=${totals.netTotal}&cu=INR&tn=${encodeURIComponent(`Bill at ${store.name}`)}`}
                        size={104}
                        level="M"
                        includeMargin={false}
                      />
                    </div>
                  )}
                  <span className="text-[9px] text-slate-400 font-medium mt-1">
                    {qrDisplayMode === 'CUSTOM_STANDEE' && store.qrImageUrl ? 'Store Standee QR' : 'Scan to Pay'}
                  </span>
                </div>
              </div>

              {/* Supported payment apps strip & mobile pay link */}
              <div className="pt-2 border-t border-[#1e293b] flex flex-wrap items-center justify-between gap-2 text-[10px]">
                <div className="flex items-center gap-1.5 text-slate-400">
                  <span>Works with:</span>
                  <span className="px-1.5 py-0.5 rounded bg-[#111a2e] text-slate-300 font-semibold border border-[#1e293b]">GPay</span>
                  <span className="px-1.5 py-0.5 rounded bg-[#111a2e] text-slate-300 font-semibold border border-[#1e293b]">PhonePe</span>
                  <span className="px-1.5 py-0.5 rounded bg-[#111a2e] text-slate-300 font-semibold border border-[#1e293b]">Paytm</span>
                  <span className="px-1.5 py-0.5 rounded bg-[#111a2e] text-slate-300 font-semibold border border-[#1e293b]">BHIM</span>
                </div>

                <a
                  href={`upi://pay?pa=${encodeURIComponent(store.upiId)}&pn=${encodeURIComponent(store.name)}&am=${totals.netTotal}&cu=INR&tn=${encodeURIComponent(`Bill at ${store.name}`)}`}
                  className="inline-flex items-center gap-1 text-cyan-400 hover:text-cyan-300 font-medium underline"
                >
                  <ExternalLink className="w-3 h-3" />
                  <span>Launch UPI App Directly</span>
                </a>
              </div>
            </div>
          )}

          {/* Conditional Display: If UDHAR, show credit warning & ledger math */}
          {paymentMode === 'UDHAR' && (
            <div className="p-3.5 bg-amber-500/10 border border-amber-500/25 rounded-xl text-xs space-y-2">
              <div className="flex items-center gap-1.5 text-amber-300 font-semibold">
                <AlertTriangle className="w-4 h-4 text-amber-400" />
                <span>Credit Ledger Impact (Khata Sale)</span>
              </div>
              <div className="text-slate-300 space-y-1">
                <div className="flex justify-between">
                  <span>Current Outstanding Udhar:</span>
                  <span className="font-mono">{formatINR(previousKhataBalance)}</span>
                </div>
                <div className="flex justify-between text-amber-300 font-medium">
                  <span>This Invoiced Bill:</span>
                  <span className="font-mono">+{formatINR(totals.netTotal)}</span>
                </div>
                <div className="flex justify-between text-slate-100 font-bold border-t border-amber-500/20 pt-1">
                  <span>New Customer Balance:</span>
                  <span className="font-mono text-amber-400">{formatINR(newKhataBalance)}</span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Calculation Summary & Complete Sale Button */}
        <div className="bg-[#111a2e] border border-[#1e293b] rounded-xl p-5 shadow-sm space-y-4">
          <h2 className="text-sm font-semibold text-slate-100">Bill Calculation Summary</h2>

          <div className="space-y-2 text-xs">
            <div className="flex justify-between text-slate-400">
              <span>Gross MRP Subtotal:</span>
              <span className="font-mono text-slate-200">₹{totals.subtotal}</span>
            </div>
            {totals.discountTotal > 0 && (
              <div className="flex justify-between text-emerald-400">
                <span>Discount Savings:</span>
                <span className="font-mono">-₹{totals.discountTotal}</span>
              </div>
            )}
            <div className="flex justify-between text-sm font-bold text-slate-100 border-t border-[#1e293b] pt-2">
              <span>Net Payable Total:</span>
              <span className="text-lg font-mono text-cyan-400">₹{totals.netTotal}</span>
            </div>

            {/* Gross Profit Intelligence on This Bill */}
            <div className="p-2.5 bg-[#080d1a] border border-[#1e293b] rounded-lg flex items-center justify-between text-xs">
              <span className="text-slate-400 flex items-center gap-1.5">
                <TrendingUp className="w-3.5 h-3.5 text-emerald-400" />
                <span>Calculated Gross Profit:</span>
              </span>
              <div className="text-right">
                <span className="font-bold text-emerald-400 font-mono">
                  +{formatINR(totals.grossProfit)}
                </span>
                <span className="text-[10px] text-slate-500 block">
                  ({totals.marginPercent}% margin)
                </span>
              </div>
            </div>
          </div>

          {validationError && (
            <div className="p-2.5 bg-rose-500/10 border border-rose-500/25 rounded-lg text-xs text-rose-300">
              {validationError}
            </div>
          )}

          {/* Action Button */}
          <button
            onClick={handleCompleteSale}
            disabled={cart.length === 0}
            className={`w-full py-3 px-4 rounded-xl font-bold text-xs flex items-center justify-center gap-2 transition-all shadow-lg ${
              cart.length === 0
                ? 'bg-[#162238] text-slate-500 cursor-not-allowed border border-[#1e293b]'
                : paymentMode === 'CASH'
                ? 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-emerald-600/20 cursor-pointer'
                : paymentMode === 'UPI'
                ? 'bg-cyan-600 hover:bg-cyan-500 text-white shadow-cyan-600/20 cursor-pointer'
                : 'bg-amber-600 hover:bg-amber-500 text-white shadow-amber-600/20 cursor-pointer'
            }`}
          >
            <span>Complete Sale & Print Thermal Receipt</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
    </div>
  );
};
