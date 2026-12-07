import React, { useState, useMemo } from 'react';
import { 
  Truck, 
  Send, 
  Plus, 
  Trash2, 
  CheckCircle2, 
  Clock, 
  Search, 
  Filter, 
  Phone, 
  Building2, 
  FileText, 
  Package, 
  AlertCircle, 
  Calendar,
  ExternalLink,
  ChevronDown,
  ChevronUp,
  ShoppingBag,
  Sparkles,
  Check,
  RefreshCw,
  X
} from 'lucide-react';
import { 
  ProductItem, 
  StoreProfile, 
  WholesalerProfile, 
  WholesalerPO, 
  WholesalerPOItem 
} from '../types';
import { formatINR } from '../utils/calculations';
import { MonthYearSelector } from './MonthYearSelector';

interface WholesalerOrdersTabProps {
  products: ProductItem[];
  store: StoreProfile;
  wholesalers: WholesalerProfile[];
  purchaseOrders: WholesalerPO[];
  selectedMonth: string;
  selectedYear: number;
  onSelectMonth: (month: string) => void;
  onSelectYear: (year: number) => void;
  onAddWholesaler: (wholesaler: Omit<WholesalerProfile, 'id'>) => void;
  onDeleteWholesaler: (wholesalerId: string) => void;
  onCreatePO: (po: WholesalerPO) => void;
  onUpdatePOStatus?: (poId: string, status: WholesalerPO['status']) => void;
}

export const WholesalerOrdersTab: React.FC<WholesalerOrdersTabProps> = ({
  products,
  store,
  wholesalers,
  purchaseOrders,
  selectedMonth,
  selectedYear,
  onSelectMonth,
  onSelectYear,
  onAddWholesaler,
  onDeleteWholesaler,
  onCreatePO,
  onUpdatePOStatus,
}) => {
  // Navigation inside Orders dashboard: 'BUILDER' | 'WHOLESALERS' | 'HISTORY'
  const [subView, setSubView] = useState<'BUILDER' | 'WHOLESALERS' | 'HISTORY'>('BUILDER');

  // PO Builder state
  const [selectedWholesalerId, setSelectedWholesalerId] = useState<string>(
    wholesalers[0]?.id || ''
  );
  const [orderItems, setOrderItems] = useState<{
    productId: string;
    productName: string;
    category: string;
    unit: string;
    currentStock: number;
    orderQuantity: number;
    unitCostPrice: number;
  }[]>([]);
  const [poNotes, setPoNotes] = useState<string>('Please dispatch urgent today by 4 PM.');
  const [selectedSkuToAdd, setSelectedSkuToAdd] = useState<string>('');

  // Wholesaler Management Modal state
  const [isAddWholesalerOpen, setIsAddWholesalerOpen] = useState(false);
  const [newFirmName, setNewFirmName] = useState('');
  const [newContactName, setNewContactName] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newCategories, setNewCategories] = useState('Staples, Oils & Ghee');
  const [newAddress, setNewAddress] = useState('');
  const [newPaymentTerms, setNewPaymentTerms] = useState('7 Days Credit');
  const [newNotes, setNewNotes] = useState('');

  // Wholesaler Filter for History
  const [historyWholesalerFilter, setHistoryWholesalerFilter] = useState<string>('ALL');
  const [expandedPoId, setExpandedPoId] = useState<string | null>(null);

  // Active wholesaler object
  const activeWholesaler = useMemo(() => {
    return wholesalers.find((w) => w.id === selectedWholesalerId) || wholesalers[0];
  }, [wholesalers, selectedWholesalerId]);

  // Low stock products (< 5)
  const lowStockItems = useMemo(() => {
    return products.filter((p) => p.stock < 5);
  }, [products]);

  // Add low-stock items automatically to PO builder
  const handleAddLowStockItems = () => {
    const newItems = [...orderItems];
    lowStockItems.forEach((prod) => {
      const existing = newItems.find((i) => i.productId === prod.id);
      if (!existing) {
        // Recommend replenishing to standard batch of 20
        const needed = Math.max(10, 20 - prod.stock);
        newItems.push({
          productId: prod.id,
          productName: prod.name,
          category: prod.category,
          unit: prod.unit,
          currentStock: prod.stock,
          orderQuantity: needed,
          unitCostPrice: prod.costPrice,
        });
      }
    });
    setOrderItems(newItems);
  };

  // Add a specific SKU from dropdown
  const handleAddSelectedSku = () => {
    if (!selectedSkuToAdd) return;
    const prod = products.find((p) => p.id === selectedSkuToAdd);
    if (!prod) return;

    const existingIdx = orderItems.findIndex((i) => i.productId === prod.id);
    if (existingIdx > -1) {
      const updated = [...orderItems];
      updated[existingIdx].orderQuantity += 5;
      setOrderItems(updated);
    } else {
      setOrderItems((prev) => [
        ...prev,
        {
          productId: prod.id,
          productName: prod.name,
          category: prod.category,
          unit: prod.unit,
          currentStock: prod.stock,
          orderQuantity: 10,
          unitCostPrice: prod.costPrice,
        },
      ]);
    }
    setSelectedSkuToAdd('');
  };

  // Update quantity of an item in builder
  const handleUpdateItemQty = (productId: string, newQty: number) => {
    if (newQty <= 0) {
      setOrderItems((prev) => prev.filter((i) => i.productId !== productId));
    } else {
      setOrderItems((prev) =>
        prev.map((i) => (i.productId === productId ? { ...i, orderQuantity: newQty } : i))
      );
    }
  };

  // PO Totals
  const totalPOCost = useMemo(() => {
    return orderItems.reduce((acc, item) => acc + item.orderQuantity * item.unitCostPrice, 0);
  }, [orderItems]);

  const totalItemCount = useMemo(() => {
    return orderItems.reduce((acc, item) => acc + item.orderQuantity, 0);
  }, [orderItems]);

  // Construct WhatsApp PO and dispatch
  const handleSendPOViaWhatsApp = () => {
    if (!activeWholesaler) {
      alert('Please select or add a wholesaler first.');
      return;
    }
    if (orderItems.length === 0) {
      alert('Please add at least one item to order.');
      return;
    }

    const poNumber = `PO-${selectedYear}-${selectedMonth}-${Math.floor(100 + Math.random() * 900)}`;
    const now = new Date();
    const timestampStr = now.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }) + `, ${now.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}`;

    // Build PO items
    const poItems: WholesalerPOItem[] = orderItems.map((item) => ({
      productId: item.productId,
      productName: item.productName,
      category: item.category,
      unit: item.unit,
      currentStock: item.currentStock,
      orderQuantity: item.orderQuantity,
      unitCostPrice: item.unitCostPrice,
      lineTotal: item.orderQuantity * item.unitCostPrice,
    }));

    // Create PO record
    const newPO: WholesalerPO = {
      id: `po-${Date.now()}`,
      poNumber,
      storeId: store.id,
      wholesalerId: activeWholesaler.id,
      wholesalerName: activeWholesaler.name,
      wholesalerFirm: activeWholesaler.firmName,
      wholesalerPhone: activeWholesaler.phone,
      createdAt: timestampStr,
      month: selectedMonth,
      year: selectedYear,
      items: poItems,
      totalCost: totalPOCost,
      status: 'SENT_WHATSAPP',
      deliveryNote: poNotes,
    };

    onCreatePO(newPO);

    // Build WhatsApp text message in Hindi & English
    let waMessage = `*📦 WHOLESALE PURCHASE ORDER*\n`;
    waMessage += `*PO #:* ${poNumber}\n`;
    waMessage += `*Date:* ${timestampStr}\n`;
    waMessage += `*To:* ${activeWholesaler.firmName} (${activeWholesaler.name})\n`;
    waMessage += `*From:* ${store.name} (${store.ownerName})\n`;
    waMessage += `*Address:* ${store.address || store.city}\n`;
    waMessage += `*Phone:* +91 ${store.phone}\n`;
    waMessage += `------------------------------------\n`;
    waMessage += `*ITEMS REQUIRED:*\n`;

    poItems.forEach((item, idx) => {
      waMessage += `${idx + 1}. *${item.productName}*\n`;
      waMessage += `   • Quantity: *${item.orderQuantity} ${item.unit}* (Est. ₹${item.unitCostPrice}/unit = ₹${item.lineTotal})\n`;
    });

    waMessage += `------------------------------------\n`;
    waMessage += `*TOTAL ESTIMATED VALUE:* ₹${totalPOCost.toLocaleString('en-IN')}\n`;
    waMessage += `*Note:* ${poNotes || 'Immediate delivery requested'}\n\n`;
    waMessage += `_Sent via KiranaFlow Pro Retail OS_`;

    const cleanPhone = activeWholesaler.phone.replace(/\D/g, '');
    const waUrl = `https://wa.me/91${cleanPhone}?text=${encodeURIComponent(waMessage)}`;

    // Open WhatsApp in new tab
    window.open(waUrl, '_blank');

    // Clear builder
    setOrderItems([]);
    alert(`✅ Purchase Order ${poNumber} generated and dispatched to ${activeWholesaler.firmName}!`);
  };

  // Add new wholesaler handler
  const handleSaveWholesaler = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFirmName.trim() || !newPhone.trim()) {
      alert('Firm Name and Phone are required.');
      return;
    }

    const categoriesArray = newCategories
      .split(',')
      .map((c) => c.trim())
      .filter(Boolean);

    onAddWholesaler({
      firmName: newFirmName.trim(),
      name: newContactName.trim() || 'Manager',
      phone: newPhone.trim(),
      categories: categoriesArray.length > 0 ? categoriesArray : ['General Mandi'],
      address: newAddress.trim() || store.city,
      paymentTerms: newPaymentTerms.trim() || '7 Days Credit',
      notes: newNotes.trim(),
    });

    setNewFirmName('');
    setNewContactName('');
    setNewPhone('');
    setNewAddress('');
    setNewNotes('');
    setIsAddWholesalerOpen(false);
  };

  // Filtered historical orders by Month, Year, and Wholesaler
  const filteredHistoricalPOs = useMemo(() => {
    return purchaseOrders.filter((po) => {
      // Month filter
      if (selectedMonth !== 'ALL' && po.month !== selectedMonth) {
        return false;
      }
      // Year filter
      if (po.year !== selectedYear) {
        return false;
      }
      // Wholesaler filter
      if (historyWholesalerFilter !== 'ALL' && po.wholesalerId !== historyWholesalerFilter) {
        return false;
      }
      return true;
    });
  }, [purchaseOrders, selectedMonth, selectedYear, historyWholesalerFilter]);

  // Total procurement cost for this selected period
  const totalProcurementInPeriod = useMemo(() => {
    return filteredHistoricalPOs.reduce((sum, po) => sum + po.totalCost, 0);
  }, [filteredHistoricalPOs]);

  return (
    <div className="space-y-6">
      {/* ------------------------------------------------------------- */}
      {/* 1. TOP HEADER & SUB-NAVIGATION BAR                            */}
      {/* ------------------------------------------------------------- */}
      <div className="bg-[#111a2e] border border-[#1e293b] rounded-xl p-4 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-cyan-500/10 border border-cyan-500/20 text-cyan-400 flex items-center justify-center">
              <Truck className="w-4 h-4" />
            </div>
            <div>
              <h1 className="text-base font-bold text-slate-100">
                5. Wholesaler Orders & Mandi Procurement
              </h1>
              <p className="text-xs text-slate-400">
                Order stock from wholesalers via 1-click WhatsApp, manage mandi contacts, and track historical orders by month & year.
              </p>
            </div>
          </div>
        </div>

        {/* Period Selector Component */}
        <MonthYearSelector
          selectedMonth={selectedMonth}
          selectedYear={selectedYear}
          onSelectMonth={onSelectMonth}
          onSelectYear={onSelectYear}
        />
      </div>

      {/* Sub-view switcher buttons */}
      <div className="flex items-center justify-between bg-[#111a2e] border border-[#1e293b] rounded-xl p-1.5 flex-wrap gap-2">
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => setSubView('BUILDER')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
              subView === 'BUILDER'
                ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 shadow-xs'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            <span>1. Create WhatsApp Order PO</span>
            {orderItems.length > 0 && (
              <span className="bg-cyan-500 text-[#080d1a] font-bold text-[10px] px-1.5 py-0.2 rounded-full">
                {orderItems.length}
              </span>
            )}
          </button>

          <button
            onClick={() => setSubView('WHOLESALERS')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
              subView === 'WHOLESALERS'
                ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 shadow-xs'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Building2 className="w-3.5 h-3.5" />
            <span>2. Wholesaler Directory ({wholesalers.length})</span>
          </button>

          <button
            onClick={() => setSubView('HISTORY')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
              subView === 'HISTORY'
                ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 shadow-xs'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Calendar className="w-3.5 h-3.5" />
            <span>3. Order History & Monthly Archive ({filteredHistoricalPOs.length})</span>
          </button>
        </div>

        <button
          onClick={() => setIsAddWholesalerOpen(true)}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold transition-all shadow-sm cursor-pointer ml-auto"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>+ Add Wholesaler</span>
        </button>
      </div>

      {/* ------------------------------------------------------------- */}
      {/* VIEW 1: PO BUILDER & WHATSAPP DISPATCH                        */}
      {/* ------------------------------------------------------------- */}
      {subView === 'BUILDER' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Column: Item Selection & Low Stock Alert */}
          <div className="lg:col-span-2 space-y-4">
            {/* Low Stock Fast Replenish Banner */}
            {lowStockItems.length > 0 && (
              <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl p-4 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-amber-500/20 text-amber-300 flex items-center justify-center shrink-0">
                    <AlertCircle className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-xs font-bold text-amber-200">
                      ⚡ {lowStockItems.length} Products Running Low On Stock (&lt; 5 units)
                    </h3>
                    <p className="text-[11px] text-amber-300/80">
                      {lowStockItems.map((p) => p.name).slice(0, 3).join(', ')}
                      {lowStockItems.length > 3 && ` +${lowStockItems.length - 3} more`}
                    </p>
                  </div>
                </div>
                <button
                  onClick={handleAddLowStockItems}
                  className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-[#080d1a] font-bold text-xs shrink-0 transition-colors shadow-sm cursor-pointer"
                >
                  + Add All Low Stock
                </button>
              </div>
            )}

            {/* Manual Product Add Selector */}
            <div className="bg-[#111a2e] border border-[#1e293b] rounded-xl p-4 shadow-sm space-y-3">
              <label className="text-xs font-semibold text-slate-300 flex items-center gap-2">
                <Package className="w-4 h-4 text-cyan-400" />
                <span>Select Inventory Product to Add to Order</span>
              </label>
              <div className="flex gap-2">
                <select
                  value={selectedSkuToAdd}
                  onChange={(e) => setSelectedSkuToAdd(e.target.value)}
                  className="flex-1 bg-[#080d1a] border border-[#1e293b] rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-cyan-500 cursor-pointer"
                >
                  <option value="">-- Choose item to restock --</option>
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.unit}) · In Stock: {p.stock} · Cost: ₹{p.costPrice}
                    </option>
                  ))}
                </select>
                <button
                  onClick={handleAddSelectedSku}
                  disabled={!selectedSkuToAdd}
                  className="px-4 py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 disabled:opacity-40 disabled:cursor-not-allowed text-white text-xs font-bold transition-colors cursor-pointer"
                >
                  + Add Item
                </button>
              </div>
            </div>

            {/* Active PO Items Table */}
            <div className="bg-[#111a2e] border border-[#1e293b] rounded-xl overflow-hidden shadow-sm">
              <div className="p-4 border-b border-[#1e293b] flex items-center justify-between">
                <h3 className="text-xs font-bold text-slate-200 flex items-center gap-2">
                  <FileText className="w-4 h-4 text-cyan-400" />
                  <span>Order Items List ({orderItems.length})</span>
                </h3>
                {orderItems.length > 0 && (
                  <button
                    onClick={() => setOrderItems([])}
                    className="text-[11px] text-rose-400 hover:text-rose-300 underline cursor-pointer"
                  >
                    Clear All
                  </button>
                )}
              </div>

              {orderItems.length === 0 ? (
                <div className="p-8 text-center text-slate-400 text-xs">
                  <Package className="w-8 h-8 mx-auto text-slate-500 mb-2 opacity-50" />
                  <p>Your order list is empty.</p>
                  <p className="text-[11px] text-slate-500 mt-1">
                    Click "Add All Low Stock" or select items from the dropdown above.
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-[#1e293b] bg-[#0c1322] text-slate-400 text-[11px]">
                        <th className="py-2.5 px-3">Product Name</th>
                        <th className="py-2.5 px-2 text-center">Unit</th>
                        <th className="py-2.5 px-2 text-center">In Stock</th>
                        <th className="py-2.5 px-3 text-center">Order Qty</th>
                        <th className="py-2.5 px-2 text-right">Cost Price</th>
                        <th className="py-2.5 px-3 text-right">Line Total</th>
                        <th className="py-2.5 px-2 text-center"></th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#1e293b]">
                      {orderItems.map((item) => {
                        const lineTotal = item.orderQuantity * item.unitCostPrice;
                        return (
                          <tr key={item.productId} className="hover:bg-[#162238]/40">
                            <td className="py-2.5 px-3 font-semibold text-slate-200">
                              {item.productName}
                              <div className="text-[10px] text-slate-500">{item.category}</div>
                            </td>
                            <td className="py-2.5 px-2 text-center text-slate-400">{item.unit}</td>
                            <td className="py-2.5 px-2 text-center">
                              <span
                                className={`px-2 py-0.5 rounded font-mono font-bold text-[10px] ${
                                  item.currentStock < 5
                                    ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                                    : 'bg-[#080d1a] text-slate-300'
                                }`}
                              >
                                {item.currentStock}
                              </span>
                            </td>
                            <td className="py-2.5 px-3 text-center">
                              <div className="inline-flex items-center border border-[#1e293b] rounded-lg bg-[#080d1a] overflow-hidden">
                                <button
                                  onClick={() => handleUpdateItemQty(item.productId, item.orderQuantity - 1)}
                                  className="px-2 py-0.5 text-slate-400 hover:text-slate-100 hover:bg-[#1e293b] transition-colors"
                                >
                                  -
                                </button>
                                <input
                                  type="number"
                                  min="1"
                                  value={item.orderQuantity}
                                  onChange={(e) =>
                                    handleUpdateItemQty(item.productId, parseInt(e.target.value) || 1)
                                  }
                                  className="w-12 text-center bg-transparent text-cyan-300 font-mono font-bold text-xs focus:outline-none"
                                />
                                <button
                                  onClick={() => handleUpdateItemQty(item.productId, item.orderQuantity + 1)}
                                  className="px-2 py-0.5 text-slate-400 hover:text-slate-100 hover:bg-[#1e293b] transition-colors"
                                >
                                  +
                                </button>
                              </div>
                            </td>
                            <td className="py-2.5 px-2 text-right font-mono text-slate-400">
                              ₹{item.unitCostPrice}
                            </td>
                            <td className="py-2.5 px-3 text-right font-mono font-bold text-cyan-400">
                              ₹{lineTotal.toLocaleString('en-IN')}
                            </td>
                            <td className="py-2.5 px-2 text-center">
                              <button
                                onClick={() => handleUpdateItemQty(item.productId, 0)}
                                className="p-1 text-slate-500 hover:text-rose-400 transition-colors"
                                title="Remove item"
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

          {/* Right Column: Wholesaler Dispatch Card */}
          <div className="space-y-4">
            <div className="bg-[#111a2e] border border-[#1e293b] rounded-xl p-5 shadow-sm space-y-4">
              <h3 className="text-xs font-bold text-slate-200 uppercase tracking-wider flex items-center gap-2 border-b border-[#1e293b] pb-2.5">
                <Truck className="w-4 h-4 text-cyan-400" />
                <span>Target Wholesaler & Dispatch</span>
              </h3>

              {/* Wholesaler selector */}
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Select Wholesaler / Distributor *
                </label>
                <select
                  value={selectedWholesalerId}
                  onChange={(e) => setSelectedWholesalerId(e.target.value)}
                  className="w-full bg-[#080d1a] border border-[#1e293b] rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-cyan-500 cursor-pointer font-medium"
                >
                  {wholesalers.map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.firmName} ({w.name}) · +91 {w.phone}
                    </option>
                  ))}
                </select>
              </div>

              {/* Selected Wholesaler details card */}
              {activeWholesaler && (
                <div className="p-3 bg-[#080d1a] border border-[#1e293b] rounded-lg space-y-1.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-200">{activeWholesaler.firmName}</span>
                    <span className="text-[10px] bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 px-1.5 py-0.2 rounded font-mono">
                      {activeWholesaler.paymentTerms}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-400 flex items-center gap-1.5">
                    <Phone className="w-3 h-3 text-emerald-400 shrink-0" />
                    <span className="font-mono text-emerald-300">+91 {activeWholesaler.phone}</span>
                    <span>·</span>
                    <span>{activeWholesaler.name}</span>
                  </div>
                  <div className="text-[11px] text-slate-500 truncate" title={activeWholesaler.address}>
                    {activeWholesaler.address}
                  </div>
                  <div className="flex flex-wrap gap-1 pt-1">
                    {activeWholesaler.categories.map((cat, i) => (
                      <span key={i} className="text-[10px] bg-[#162238] text-slate-300 px-1.5 py-0.2 rounded">
                        {cat}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Delivery Note */}
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Delivery / Dispatch Instructions
                </label>
                <textarea
                  rows={2}
                  value={poNotes}
                  onChange={(e) => setPoNotes(e.target.value)}
                  placeholder="e.g. Please deliver by 4 PM at back gate..."
                  className="w-full bg-[#080d1a] border border-[#1e293b] rounded-lg p-2.5 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-cyan-500"
                />
              </div>

              {/* PO Cost Breakdown */}
              <div className="space-y-2 pt-2 border-t border-[#1e293b] text-xs">
                <div className="flex justify-between text-slate-400">
                  <span>Unique SKU Lines:</span>
                  <span className="font-mono text-slate-200">{orderItems.length}</span>
                </div>
                <div className="flex justify-between text-slate-400">
                  <span>Total Ordered Quantity:</span>
                  <span className="font-mono text-slate-200">{totalItemCount} units</span>
                </div>
                <div className="flex justify-between text-slate-200 font-bold text-sm pt-2 border-t border-[#1e293b]">
                  <span>Total PO Cost (₹):</span>
                  <span className="font-mono text-emerald-400">{formatINR(totalPOCost)}</span>
                </div>
              </div>

              {/* Send PO WhatsApp Button */}
              <button
                onClick={handleSendPOViaWhatsApp}
                disabled={orderItems.length === 0}
                className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 disabled:opacity-40 disabled:cursor-not-allowed text-white text-xs font-bold shadow-lg shadow-emerald-600/25 flex items-center justify-center gap-2 transition-all cursor-pointer"
              >
                <Send className="w-4 h-4" />
                <span>Send Order PO via WhatsApp</span>
              </button>
              <p className="text-[10px] text-slate-500 text-center">
                Dispatches an itemized PO bill directly to the wholesaler's WhatsApp and records it into your monthly archive.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* VIEW 2: WHOLESALER DIRECTORY MANAGEMENT                       */}
      {/* ------------------------------------------------------------- */}
      {subView === 'WHOLESALERS' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {wholesalers.map((w) => {
              // Count orders placed with this wholesaler in the selected month & year
              const monthlyOrdersCount = purchaseOrders.filter(
                (po) =>
                  po.wholesalerId === w.id &&
                  (selectedMonth === 'ALL' || po.month === selectedMonth) &&
                  po.year === selectedYear
              ).length;

              const cleanPhone = w.phone.replace(/\D/g, '');
              const waUrl = `https://wa.me/91${cleanPhone}?text=${encodeURIComponent(
                `Namaste ${w.name} ji! Reaching out from ${store.name} regarding product inquiries & wholesale orders.`
              )}`;

              return (
                <div
                  key={w.id}
                  className="bg-[#111a2e] border border-[#1e293b] rounded-xl p-5 shadow-sm space-y-3 flex flex-col justify-between hover:border-cyan-500/30 transition-colors"
                >
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="font-bold text-slate-100 text-sm">{w.firmName}</h3>
                        <div className="text-xs text-slate-400 mt-0.5">
                          Contact: <strong className="text-slate-200">{w.name}</strong>
                        </div>
                      </div>
                      <span className="text-[10px] font-mono bg-cyan-500/10 text-cyan-300 border border-cyan-500/20 px-2 py-0.5 rounded">
                        {w.paymentTerms}
                      </span>
                    </div>

                    <div className="text-xs text-slate-400 flex items-center gap-1.5">
                      <Phone className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                      <span className="font-mono text-emerald-300">+91 {w.phone}</span>
                    </div>

                    <div className="text-xs text-slate-400 flex items-start gap-1.5">
                      <Building2 className="w-3.5 h-3.5 text-slate-500 shrink-0 mt-0.5" />
                      <span className="leading-snug">{w.address}</span>
                    </div>

                    {w.gstin && (
                      <div className="text-[11px] text-slate-500 font-mono">
                        GSTIN: {w.gstin}
                      </div>
                    )}

                    <div className="flex flex-wrap gap-1 pt-1">
                      {w.categories.map((cat, i) => (
                        <span
                          key={i}
                          className="text-[10px] bg-[#080d1a] border border-[#1e293b] text-slate-300 px-2 py-0.5 rounded"
                        >
                          {cat}
                        </span>
                      ))}
                    </div>

                    {w.notes && (
                      <p className="text-[11px] text-slate-400 italic pt-1 bg-[#080d1a] p-2 rounded border border-[#1e293b]/60">
                        "{w.notes}"
                      </p>
                    )}
                  </div>

                  <div className="pt-3 border-t border-[#1e293b] flex items-center justify-between text-xs">
                    <div className="text-[11px] text-slate-400">
                      <span className="font-mono font-bold text-cyan-400">{monthlyOrdersCount}</span> orders this period
                    </div>

                    <div className="flex items-center gap-2">
                      <a
                        href={waUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-1.5 rounded-lg bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20 border border-emerald-500/20 transition-colors"
                        title="Chat on WhatsApp"
                      >
                        <Send className="w-3.5 h-3.5" />
                      </a>

                      <button
                        onClick={() => {
                          setSelectedWholesalerId(w.id);
                          setSubView('BUILDER');
                        }}
                        className="px-2.5 py-1 rounded-lg bg-cyan-600/20 hover:bg-cyan-600/30 text-cyan-300 border border-cyan-500/30 text-[11px] font-semibold transition-colors cursor-pointer"
                        title="Create order for this wholesaler"
                      >
                        Order Now
                      </button>

                      <button
                        onClick={() => {
                          if (
                            window.confirm(
                              `Are you sure you want to remove wholesaler "${w.firmName}"?`
                            )
                          ) {
                            onDeleteWholesaler(w.id);
                          }
                        }}
                        className="p-1.5 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer"
                        title="Delete wholesaler profile"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* VIEW 3: MONTHLY & YEARLY HISTORICAL PO ARCHIVE                */}
      {/* ------------------------------------------------------------- */}
      {subView === 'HISTORY' && (
        <div className="space-y-4">
          {/* Filter Bar */}
          <div className="bg-[#111a2e] border border-[#1e293b] rounded-xl p-4 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-slate-300">Filter by Wholesaler:</span>
              <select
                value={historyWholesalerFilter}
                onChange={(e) => setHistoryWholesalerFilter(e.target.value)}
                className="bg-[#080d1a] border border-[#1e293b] rounded-lg px-2.5 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-cyan-500 cursor-pointer"
              >
                <option value="ALL">All Wholesalers ({wholesalers.length})</option>
                {wholesalers.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.firmName}
                  </option>
                ))}
              </select>
            </div>

            <div className="text-xs text-slate-300 flex items-center gap-3">
              <span>
                Total Procurement ({selectedMonth === 'ALL' ? `Year ${selectedYear}` : `${selectedMonth}/${selectedYear}`}):
              </span>
              <span className="font-mono font-bold text-emerald-400 text-sm">
                {formatINR(totalProcurementInPeriod)}
              </span>
            </div>
          </div>

          {/* Orders History List */}
          {filteredHistoricalPOs.length === 0 ? (
            <div className="p-12 text-center bg-[#111a2e] rounded-xl border border-[#1e293b] text-slate-400 text-xs">
              <Calendar className="w-8 h-8 mx-auto text-slate-500 mb-2 opacity-50" />
              <p className="font-semibold text-slate-300">
                No orders recorded for {selectedMonth === 'ALL' ? `Year ${selectedYear}` : `Month ${selectedMonth}, Year ${selectedYear}`}.
              </p>
              <p className="text-[11px] text-slate-500 mt-1">
                Switch months in the period selector or create a new order in Tab 1 above.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredHistoricalPOs.map((po) => {
                const isExpanded = expandedPoId === po.id;
                const cleanPhone = po.wholesalerPhone.replace(/\D/g, '');
                const waUrl = `https://wa.me/91${cleanPhone}?text=${encodeURIComponent(
                  `Namaste ${po.wholesalerName} ji! Following up on PO #${po.poNumber} for ₹${po.totalCost}. Please let us know the delivery status.`
                )}`;

                return (
                  <div
                    key={po.id}
                    className="bg-[#111a2e] border border-[#1e293b] rounded-xl overflow-hidden shadow-sm"
                  >
                    {/* Header Row */}
                    <div className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-3 bg-[#0c1322]">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-lg bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 flex items-center justify-center font-mono font-bold text-xs shrink-0">
                          PO
                        </div>
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-mono font-bold text-slate-100 text-xs">
                              {po.poNumber}
                            </span>
                            <span
                              className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                                po.status === 'DELIVERED'
                                  ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/25'
                                  : po.status === 'CONFIRMED'
                                  ? 'bg-cyan-500/10 text-cyan-400 border border-cyan-500/25'
                                  : 'bg-amber-500/10 text-amber-400 border border-amber-500/25'
                              }`}
                            >
                              {po.status === 'SENT_WHATSAPP' ? 'SENT VIA WHATSAPP' : po.status}
                            </span>
                          </div>
                          <div className="text-[11px] text-slate-400 flex items-center gap-2 mt-0.5">
                            <span>{po.wholesalerFirm} ({po.wholesalerName})</span>
                            <span>·</span>
                            <span className="font-mono text-slate-400">{po.createdAt}</span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 self-end md:self-center">
                        <div className="text-right">
                          <div className="text-xs text-slate-400">Total Order Cost</div>
                          <div className="font-mono font-bold text-emerald-400 text-sm">
                            {formatINR(po.totalCost)}
                          </div>
                        </div>

                        {/* Status Toggle / Delivered Button */}
                        {onUpdatePOStatus && (
                          <button
                            onClick={() =>
                              onUpdatePOStatus(
                                po.id,
                                po.status === 'DELIVERED' ? 'SENT_WHATSAPP' : 'DELIVERED'
                              )
                            }
                            className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer border ${
                              po.status === 'DELIVERED'
                                ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
                                : 'bg-[#162238] text-slate-300 hover:text-emerald-300 border-[#1e293b]'
                            }`}
                            title="Toggle delivered status"
                          >
                            {po.status === 'DELIVERED' ? '✓ Delivered' : 'Mark Delivered'}
                          </button>
                        )}

                        <a
                          href={waUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="p-1.5 rounded-lg bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20 border border-emerald-500/20 transition-colors"
                          title="Follow up on WhatsApp"
                        >
                          <Send className="w-3.5 h-3.5" />
                        </a>

                        <button
                          onClick={() => setExpandedPoId(isExpanded ? null : po.id)}
                          className="p-1.5 text-slate-400 hover:text-slate-100 hover:bg-[#1e293b] rounded-lg transition-colors cursor-pointer"
                          title="Toggle Itemized Breakdown"
                        >
                          {isExpanded ? (
                            <ChevronUp className="w-4 h-4" />
                          ) : (
                            <ChevronDown className="w-4 h-4" />
                          )}
                        </button>
                      </div>
                    </div>

                    {/* Expandable Itemized Products Details */}
                    {isExpanded && (
                      <div className="p-4 border-t border-[#1e293b] space-y-3 bg-[#080d1a]">
                        <h4 className="text-xs font-semibold text-slate-300">
                          📦 Ordered Products & Quantities:
                        </h4>
                        <div className="overflow-x-auto">
                          <table className="w-full text-left text-xs">
                            <thead>
                              <tr className="border-b border-[#1e293b] text-slate-500 text-[10px]">
                                <th className="py-1.5 px-3">Product Name</th>
                                <th className="py-1.5 px-2">Category</th>
                                <th className="py-1.5 px-2 text-center">Unit</th>
                                <th className="py-1.5 px-2 text-center">Ordered Qty</th>
                                <th className="py-1.5 px-2 text-right">Unit Cost</th>
                                <th className="py-1.5 px-3 text-right">Subtotal</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-[#1e293b]/40">
                              {po.items.map((item, idx) => (
                                <tr key={idx} className="hover:bg-[#111a2e]">
                                  <td className="py-2 px-3 font-medium text-slate-200">
                                    {item.productName}
                                  </td>
                                  <td className="py-2 px-2 text-slate-400">{item.category}</td>
                                  <td className="py-2 px-2 text-center text-slate-400">{item.unit}</td>
                                  <td className="py-2 px-2 text-center font-mono font-bold text-cyan-300">
                                    {item.orderQuantity}
                                  </td>
                                  <td className="py-2 px-2 text-right font-mono text-slate-400">
                                    ₹{item.unitCostPrice}
                                  </td>
                                  <td className="py-2 px-3 text-right font-mono font-bold text-emerald-400">
                                    ₹{item.lineTotal.toLocaleString('en-IN')}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>

                        {po.deliveryNote && (
                          <div className="text-[11px] text-slate-400 bg-[#111a2e] p-2 rounded border border-[#1e293b]">
                            <strong>Delivery Note:</strong> {po.deliveryNote}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* MODAL: ADD NEW WHOLESALER                                     */}
      {/* ------------------------------------------------------------- */}
      {isAddWholesalerOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="relative w-full max-w-md bg-[#111a2e] border border-[#1e293b] rounded-2xl shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-[#1e293b] pb-3">
              <div className="flex items-center gap-2">
                <Truck className="w-5 h-5 text-cyan-400" />
                <h3 className="font-bold text-slate-100 text-sm">Add New Mandi Wholesaler</h3>
              </div>
              <button
                onClick={() => setIsAddWholesalerOpen(false)}
                className="text-slate-400 hover:text-slate-100 p-1 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveWholesaler} className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-300 font-medium mb-1">
                  Firm / Business Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Mahavir Grain Traders"
                  value={newFirmName}
                  onChange={(e) => setNewFirmName(e.target.value)}
                  className="w-full bg-[#080d1a] border border-[#1e293b] rounded-lg px-3 py-2 text-slate-100 focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 font-medium mb-1">
                    Contact Person Name
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Mukesh Bhai"
                    value={newContactName}
                    onChange={(e) => setNewContactName(e.target.value)}
                    className="w-full bg-[#080d1a] border border-[#1e293b] rounded-lg px-3 py-2 text-slate-100 focus:outline-none focus:border-cyan-500"
                  />
                </div>
                <div>
                  <label className="block text-slate-300 font-medium mb-1">
                    WhatsApp Phone (10 digits) *
                  </label>
                  <input
                    type="tel"
                    required
                    placeholder="e.g. 9812345678"
                    value={newPhone}
                    onChange={(e) => setNewPhone(e.target.value)}
                    className="w-full bg-[#080d1a] border border-[#1e293b] rounded-lg px-3 py-2 text-slate-100 focus:outline-none focus:border-cyan-500 font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-300 font-medium mb-1">
                  Categories Supplied (comma-separated)
                </label>
                <input
                  type="text"
                  placeholder="e.g. Staples, Spices & Masala, Oils & Ghee"
                  value={newCategories}
                  onChange={(e) => setNewCategories(e.target.value)}
                  className="w-full bg-[#080d1a] border border-[#1e293b] rounded-lg px-3 py-2 text-slate-100 focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-medium mb-1">
                  Mandi Address / Market Location
                </label>
                <input
                  type="text"
                  placeholder="e.g. Shop 45, Grain Mandi Sector 12"
                  value={newAddress}
                  onChange={(e) => setNewAddress(e.target.value)}
                  className="w-full bg-[#080d1a] border border-[#1e293b] rounded-lg px-3 py-2 text-slate-100 focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-medium mb-1">
                  Payment Terms
                </label>
                <select
                  value={newPaymentTerms}
                  onChange={(e) => setNewPaymentTerms(e.target.value)}
                  className="w-full bg-[#080d1a] border border-[#1e293b] rounded-lg px-3 py-2 text-slate-100 focus:outline-none focus:border-cyan-500 cursor-pointer"
                >
                  <option value="Cash on Delivery (COD)">Cash on Delivery (COD)</option>
                  <option value="7 Days Credit">7 Days Credit</option>
                  <option value="15 Days Credit">15 Days Credit</option>
                  <option value="Advance UPI">Advance UPI</option>
                </select>
              </div>

              <div>
                <label className="block text-slate-300 font-medium mb-1">
                  Notes & Special Instructions
                </label>
                <input
                  type="text"
                  placeholder="e.g. 2% cash discount on instant payment"
                  value={newNotes}
                  onChange={(e) => setNewNotes(e.target.value)}
                  className="w-full bg-[#080d1a] border border-[#1e293b] rounded-lg px-3 py-2 text-slate-100 focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsAddWholesalerOpen(false)}
                  className="px-4 py-2 rounded-lg bg-[#080d1a] hover:bg-[#1e293b] text-slate-300 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold transition-colors cursor-pointer shadow-md"
                >
                  Save Wholesaler Profile
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
