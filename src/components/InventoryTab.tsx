import React, { useState, useMemo } from 'react';
import { 
  Package, 
  AlertTriangle, 
  Calendar, 
  TrendingUp, 
  Plus, 
  Minus,
  FileText, 
  Search, 
  Trash2, 
  RefreshCw,
  CheckCircle,
  Clock,
  ArrowUpRight,
  Tag,
  Percent
} from 'lucide-react';
import { ProductItem, ProductCategory, StoreProfile } from '../types';
import { 
  formatINR, 
  isLowStock, 
  checkExpiryRisk,
  getMonthShortName,
  getPeriodLabel,
  matchesExpiryPeriod 
} from '../utils/calculations';
import { EditDiscountModal } from './Modals';
import { MonthYearSelector } from './MonthYearSelector';

interface InventoryTabProps {
  products: ProductItem[];
  store: StoreProfile;
  selectedMonth: string;
  selectedYear: number;
  onSelectMonth: (month: string) => void;
  onSelectYear: (year: number) => void;
  onOpenAddModal: () => void;
  onOpenPOModal: () => void;
  onRestock: (productId: string, quantity: number) => void;
  onDeleteProduct: (productId: string) => void;
  onUpdateDiscount: (productId: string, discountPercent: number) => void;
}

export const InventoryTab: React.FC<InventoryTabProps> = ({
  products,
  store,
  selectedMonth,
  selectedYear,
  onSelectMonth,
  onSelectYear,
  onOpenAddModal,
  onOpenPOModal,
  onRestock,
  onDeleteProduct,
  onUpdateDiscount,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFilter, setSelectedFilter] = useState<'ALL' | 'LOW_STOCK' | 'EXPIRING' | 'DISCOUNTED' | 'EXPIRING_IN_PERIOD'>('ALL');
  const [selectedCategory, setSelectedCategory] = useState<ProductCategory>('All');
  const [editingDiscountProduct, setEditingDiscountProduct] = useState<ProductItem | null>(null);

  // KPI Computations
  const totalSKUs = products.length;

  const lowStockItems = useMemo(() => {
    return products.filter((p) => isLowStock(p.stock));
  }, [products]);

  const expiringItems = useMemo(() => {
    return products.filter((p) => {
      const risk = checkExpiryRisk(p.expiryDate);
      return risk.isExpired || risk.isExpiringSoon;
    });
  }, [products]);

  const discountedItems = useMemo(() => {
    return products.filter((p) => (p.discountPercent || 0) > 0);
  }, [products]);

  const expiringInPeriodItems = useMemo(() => {
    return products.filter((p) => matchesExpiryPeriod(p.expiryDate, selectedMonth, selectedYear));
  }, [products, selectedMonth, selectedYear]);

  const { totalStockCost, totalStockMRP, projectedMargin } = useMemo(() => {
    let cost = 0;
    let mrp = 0;
    for (const p of products) {
      cost += p.costPrice * p.stock;
      mrp += p.mrp * p.stock;
    }
    const profit = mrp - cost;
    const margin = mrp > 0 ? (profit / mrp) * 100 : 0;
    return {
      totalStockCost: cost,
      totalStockMRP: mrp,
      projectedMargin: Number(margin.toFixed(1)),
    };
  }, [products]);

  // Filtering
  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      const matchesSearch =
        p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.category.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (p.barcode && p.barcode.includes(searchQuery));

      const matchesCat = selectedCategory === 'All' || p.category === selectedCategory;

      if (!matchesSearch || !matchesCat) return false;

      if (selectedFilter === 'LOW_STOCK') {
        return isLowStock(p.stock);
      }
      if (selectedFilter === 'EXPIRING') {
        const risk = checkExpiryRisk(p.expiryDate);
        return risk.isExpired || risk.isExpiringSoon;
      }
      if (selectedFilter === 'DISCOUNTED') {
        return (p.discountPercent || 0) > 0;
      }
      if (selectedFilter === 'EXPIRING_IN_PERIOD') {
        return matchesExpiryPeriod(p.expiryDate, selectedMonth, selectedYear);
      }
      return true;
    });
  }, [products, searchQuery, selectedCategory, selectedFilter, selectedMonth, selectedYear]);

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

  return (
    <div className="space-y-6 pb-12">
      {/* ------------------------------------------------------------- */}
      {/* TARGET INVENTORY AUDIT & EXPIRY PERIOD SELECTOR              */}
      {/* ------------------------------------------------------------- */}
      <MonthYearSelector
        selectedMonth={selectedMonth}
        selectedYear={selectedYear}
        onSelectMonth={onSelectMonth}
        onSelectYear={onSelectYear}
        label="Inventory Audit & Expiry Target Period:"
        subtitle={`${expiringInPeriodItems.length} SKUs scheduled for expiry or review in ${getPeriodLabel(selectedMonth, selectedYear)}`}
      />

      {/* ------------------------------------------------------------- */}
      {/* TOP KPI CARDS STRIP                                           */}
      {/* ------------------------------------------------------------- */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {/* Total SKUs */}
        <div className="bg-[#111a2e] border border-[#1e293b] rounded-xl p-4 shadow-sm">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-medium">Total SKUs Monitored</span>
            <Package className="w-4 h-4 text-cyan-400" />
          </div>
          <div className="text-2xl font-bold text-slate-100 font-mono">{totalSKUs}</div>
          <div className="text-[11px] text-slate-400 mt-1 flex items-center gap-1">
            <span>Across 7 categories</span>
          </div>
        </div>

        {/* Low Stock Alerts */}
        <div className="bg-[#111a2e] border border-[#1e293b] rounded-xl p-4 shadow-sm">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-medium">Low Stock Alerts (&lt; 5)</span>
            <AlertTriangle className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-2xl font-bold text-amber-400 font-mono">{lowStockItems.length}</div>
          <div className="text-[11px] text-slate-400 mt-1">
            Requires wholesaler reorder
          </div>
        </div>

        {/* Expiry Risk */}
        <div className="bg-[#111a2e] border border-[#1e293b] rounded-xl p-4 shadow-sm">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-medium">Expiry Risk (&lt; 7 Days)</span>
            <Clock className="w-4 h-4 text-rose-400" />
          </div>
          <div className="text-2xl font-bold text-rose-400 font-mono">{expiringItems.length}</div>
          <div className="text-[11px] text-slate-400 mt-1">
            Perishables & Dairy priority
          </div>
        </div>

        {/* Stock Value at Cost */}
        <div className="bg-[#111a2e] border border-[#1e293b] rounded-xl p-4 shadow-sm">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-medium">Stock Value at Cost</span>
            <TrendingUp className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-2xl font-bold text-emerald-400 font-mono">
            {formatINR(totalStockCost)}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">
            MRP: {formatINR(totalStockMRP)} ({projectedMargin}% proj. margin)
          </div>
        </div>
      </div>

      {/* ------------------------------------------------------------- */}
      {/* ACTION CONTROLS & FILTER BAR                                   */}
      {/* ------------------------------------------------------------- */}
      <div className="bg-[#111a2e] border border-[#1e293b] rounded-xl p-4 shadow-sm space-y-3">
        <div className="flex flex-col md:flex-row items-center justify-between gap-3">
          {/* Search */}
          <div className="relative w-full md:w-80">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter inventory by name, category, or barcode..."
              className="w-full bg-[#080d1a] border border-[#1e293b] rounded-lg pl-9 pr-3 py-2 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-cyan-500"
            />
          </div>

          {/* Quick Segmented Filter */}
          <div className="flex items-center gap-1.5 p-1 bg-[#080d1a] border border-[#1e293b] rounded-lg text-xs w-full md:w-auto overflow-x-auto">
            <button
              onClick={() => setSelectedFilter('ALL')}
              className={`px-3 py-1.5 rounded-md font-medium transition-colors whitespace-nowrap ${
                selectedFilter === 'ALL'
                  ? 'bg-[#162238] text-cyan-300 font-semibold shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              All Items ({products.length})
            </button>
            <button
              onClick={() => setSelectedFilter('LOW_STOCK')}
              className={`px-3 py-1.5 rounded-md font-medium transition-colors whitespace-nowrap ${
                selectedFilter === 'LOW_STOCK'
                  ? 'bg-amber-500/20 text-amber-300 font-semibold shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Low Stock &lt;5 ({lowStockItems.length})
            </button>
            <button
              onClick={() => setSelectedFilter('EXPIRING')}
              className={`px-3 py-1.5 rounded-md font-medium transition-colors whitespace-nowrap ${
                selectedFilter === 'EXPIRING'
                  ? 'bg-rose-500/20 text-rose-300 font-semibold shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Expiring Soon ({expiringItems.length})
            </button>
            <button
              onClick={() => setSelectedFilter('EXPIRING_IN_PERIOD')}
              className={`px-3 py-1.5 rounded-md font-medium transition-colors whitespace-nowrap flex items-center gap-1.5 ${
                selectedFilter === 'EXPIRING_IN_PERIOD'
                  ? 'bg-purple-500/20 text-purple-300 font-semibold shadow-sm border border-purple-500/30'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
              title={`Filter items expiring in ${getPeriodLabel(selectedMonth, selectedYear)}`}
            >
              <Calendar className="w-3.5 h-3.5 text-purple-400" />
              <span>
                Expiring in {selectedMonth === 'ALL' ? selectedYear : `${getMonthShortName(selectedMonth)} '${String(selectedYear).slice(-2)}`} ({expiringInPeriodItems.length})
              </span>
            </button>
            <button
              onClick={() => setSelectedFilter('DISCOUNTED')}
              className={`px-3 py-1.5 rounded-md font-medium transition-colors whitespace-nowrap flex items-center gap-1.5 ${
                selectedFilter === 'DISCOUNTED'
                  ? 'bg-emerald-500/20 text-emerald-300 font-semibold shadow-sm border border-emerald-500/30'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Tag className="w-3.5 h-3.5 text-emerald-400" />
              <span>On Offer ({discountedItems.length})</span>
            </button>
          </div>

          {/* Main Action Buttons */}
          <div className="flex items-center gap-2 w-full md:w-auto shrink-0">
            <button
              onClick={onOpenPOModal}
              className="flex-1 md:flex-initial flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-amber-300 bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 rounded-lg transition-colors shadow-sm"
            >
              <FileText className="w-3.5 h-3.5 text-amber-400" />
              <span>Draft Wholesaler Reorder PO</span>
            </button>

            <button
              onClick={onOpenAddModal}
              className="flex-1 md:flex-initial flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-cyan-600 hover:bg-cyan-500 rounded-lg transition-colors shadow-sm"
            >
              <Plus className="w-4 h-4" />
              <span>+ Add New Item</span>
            </button>
          </div>
        </div>

        {/* Category selector row */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 pt-1 text-xs">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-3 py-1 rounded-md whitespace-nowrap transition-colors ${
                selectedCategory === cat
                  ? 'bg-cyan-500/15 text-cyan-300 font-semibold border border-cyan-500/30'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-[#080d1a]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* ------------------------------------------------------------- */}
      {/* INVENTORY TABLE                                               */}
      {/* ------------------------------------------------------------- */}
      <div className="bg-[#111a2e] border border-[#1e293b] rounded-xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#1e293b] bg-[#0c1322] text-slate-400 text-[11px]">
                <th className="py-3 px-4 font-semibold">Item & Packaging</th>
                <th className="py-3 px-3 font-semibold">Category</th>
                <th className="py-3 px-3 font-semibold text-center">Stock Count</th>
                <th className="py-3 px-3 font-semibold text-right">Cost (₹)</th>
                <th className="py-3 px-3 font-semibold text-right">Price / MRP (₹)</th>
                <th className="py-3 px-3 font-semibold text-center">Store Discount Offer</th>
                <th className="py-3 px-3 font-semibold text-right text-emerald-400">Margin %</th>
                <th className="py-3 px-3 font-semibold">Expiry Date</th>
                <th className="py-3 px-3 font-semibold text-center">Stock Adjustments</th>
                <th className="py-3 px-3 font-semibold text-center">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1e293b]">
              {filteredProducts.length === 0 ? (
                <tr>
                  <td colSpan={10} className="py-8 text-center text-slate-400 bg-[#080d1a]">
                    No inventory records match the current filter criteria.
                  </td>
                </tr>
              ) : (
                filteredProducts.map((product) => {
                  const low = isLowStock(product.stock);
                  const expiryRisk = checkExpiryRisk(product.expiryDate);
                  const effectivePrice = product.discountPercent && product.discountPercent > 0
                    ? Math.round(product.mrp * (1 - product.discountPercent / 100))
                    : product.mrp;
                  const profitUnit = effectivePrice - product.costPrice;
                  const marginPercent = effectivePrice > 0 ? ((profitUnit / effectivePrice) * 100).toFixed(1) : '0.0';

                  return (
                    <tr key={product.id} className="hover:bg-[#162238]/40 transition-colors">
                      {/* Name & Unit */}
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2.5">
                          <span className="text-lg">{product.imageEmoji || '📦'}</span>
                          <div>
                            <div className="font-semibold text-slate-200">{product.name}</div>
                            <div className="text-[11px] text-slate-400 font-mono">
                              Unit: {product.unit} {product.barcode && `· EAN: ${product.barcode}`}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Category */}
                      <td className="py-3 px-3 text-slate-300">
                        {product.category}
                      </td>

                      {/* Stock Count Badge with quick - (Damaged) and + (Restock) stepper */}
                      <td className="py-3 px-3 text-center">
                        <div className="inline-flex items-center justify-center gap-1.5">
                          <button
                            onClick={() => onRestock(product.id, -1)}
                            disabled={product.stock <= 0}
                            className="w-5 h-5 rounded bg-[#1e293b] hover:bg-rose-600 text-rose-400 hover:text-white disabled:opacity-25 disabled:hover:bg-[#1e293b] disabled:hover:text-rose-400 flex items-center justify-center transition-colors text-xs font-bold"
                            title="Remove 1 unit (Damaged / Spoiled / Broken)"
                            aria-label={`Remove 1 damaged unit of ${product.name}`}
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          
                          <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-mono font-bold ${
                            product.stock <= 2
                              ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                              : low
                              ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                              : 'bg-emerald-500/10 text-emerald-300 border border-emerald-500/20'
                          }`}>
                            {product.stock}
                            {low && <AlertTriangle className="w-3 h-3 text-amber-400" />}
                          </span>

                          <button
                            onClick={() => onRestock(product.id, 1)}
                            className="w-5 h-5 rounded bg-[#1e293b] hover:bg-emerald-600 text-emerald-400 hover:text-white flex items-center justify-center transition-colors text-xs font-bold"
                            title="Restock 1 unit"
                            aria-label={`Restock 1 unit of ${product.name}`}
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>
                      </td>

                      {/* Cost */}
                      <td className="py-3 px-3 text-right font-mono text-slate-300">
                        ₹{product.costPrice}
                      </td>

                      {/* Selling Price / MRP */}
                      <td className="py-3 px-3 text-right font-mono">
                        {product.discountPercent && product.discountPercent > 0 ? (
                          <div>
                            <div className="font-semibold text-emerald-400">₹{effectivePrice}</div>
                            <div className="flex items-center justify-end gap-1 text-[10px]">
                              <span className="line-through text-slate-500">₹{product.mrp}</span>
                              <span className="bg-emerald-500/15 text-emerald-300 font-bold px-1 rounded text-[9px] border border-emerald-500/30">
                                {product.discountPercent}% OFF
                              </span>
                            </div>
                          </div>
                        ) : (
                          <div className="font-semibold text-slate-100">
                            ₹{product.mrp}
                          </div>
                        )}
                      </td>

                      {/* Store Discount Offer (Inline quick adjustments + Modal launcher) */}
                      <td className="py-3 px-3">
                        <div className="flex flex-col items-center gap-1 min-w-[135px]">
                          <div className="flex items-center gap-1.5 w-full justify-center">
                            <div className="relative flex items-center">
                              <input
                                type="number"
                                min="0"
                                max="99"
                                value={product.discountPercent ?? 0}
                                onChange={(e) => {
                                  const val = Math.min(99, Math.max(0, parseInt(e.target.value) || 0));
                                  onUpdateDiscount(product.id, val);
                                }}
                                className="w-12 bg-[#080d1a] border border-[#1e293b] focus:border-cyan-500 rounded px-1.5 py-0.5 text-xs text-center font-mono text-emerald-400 focus:outline-none"
                                title="Set discount % for this SKU"
                              />
                              <span className="text-[10px] text-slate-400 ml-1 font-mono">%</span>
                            </div>

                            <button
                              onClick={() => setEditingDiscountProduct(product)}
                              className="px-1.5 py-0.5 bg-[#162238] hover:bg-cyan-600/30 text-cyan-400 border border-cyan-500/30 hover:border-cyan-400 rounded transition-colors text-[10px] flex items-center gap-1"
                              title="Open discount offer configurator modal with margin & profit preview"
                            >
                              <Tag className="w-3 h-3" />
                              <span className="hidden sm:inline">Offer</span>
                            </button>
                          </div>

                          {/* Quick 1-click discount presets */}
                          <div className="flex items-center gap-1">
                            {[0, 5, 10, 15].map((preset) => {
                              const isActive = (product.discountPercent || 0) === preset;
                              return (
                                <button
                                  key={preset}
                                  onClick={() => onUpdateDiscount(product.id, preset)}
                                  className={`px-1.5 py-0.5 text-[9px] font-mono rounded transition-colors ${
                                    isActive
                                      ? 'bg-emerald-500/20 text-emerald-300 font-bold border border-emerald-500/40'
                                      : 'bg-[#080d1a] hover:bg-[#1e293b] text-slate-400 border border-[#1e293b]'
                                  }`}
                                  title={`Set ${preset}% discount`}
                                >
                                  {preset === 0 ? '0%' : `${preset}%`}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      </td>

                      {/* Margin % */}
                      <td className="py-3 px-3 text-right font-mono">
                        <div className={`font-semibold ${Number(marginPercent) >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                          {marginPercent}%
                        </div>
                        <div className="text-[10px] text-slate-400">
                          {profitUnit >= 0 ? `+₹${profitUnit}` : `-₹${Math.abs(profitUnit)}`}
                        </div>
                      </td>

                      {/* Expiry Date */}
                      <td className="py-3 px-3">
                        <div className="text-slate-200 font-mono text-[11px]">{product.expiryDate}</div>
                        {expiryRisk.isExpired ? (
                          <span className="text-[10px] text-rose-400 font-semibold block">EXPIRED</span>
                        ) : expiryRisk.isExpiringSoon ? (
                          <span className="text-[10px] text-amber-400 font-semibold block">
                            Expiring in {expiryRisk.daysRemaining}d
                          </span>
                        ) : (
                          <span className="text-[10px] text-slate-500 block">Safe</span>
                        )}
                        {matchesExpiryPeriod(product.expiryDate, selectedMonth, selectedYear) && (
                          <span className="mt-0.5 inline-block px-1.5 py-0.5 text-[9px] font-mono rounded bg-purple-500/20 text-purple-300 border border-purple-500/30">
                            {selectedMonth === 'ALL' ? 'Selected Year' : 'Target Month'}
                          </span>
                        )}
                      </td>

                      {/* Stock Adjustments: -1 Damaged, +1, +5, +10, +25 */}
                      <td className="py-3 px-3 text-center">
                        <div className="flex items-center justify-center gap-1">
                          <button
                            onClick={() => onRestock(product.id, -1)}
                            disabled={product.stock <= 0}
                            className="px-2 py-1 bg-rose-500/10 hover:bg-rose-600 hover:text-white text-rose-300 disabled:opacity-30 disabled:hover:bg-rose-500/10 disabled:hover:text-rose-300 rounded text-[11px] font-mono transition-colors border border-rose-500/20"
                            title="Remove 1 damaged / broken unit"
                          >
                            -1 Damaged
                          </button>
                          <button
                            onClick={() => onRestock(product.id, 1)}
                            className="px-2 py-1 bg-emerald-500/10 hover:bg-emerald-600 hover:text-white text-emerald-300 rounded text-[11px] font-mono font-semibold transition-colors border border-emerald-500/20"
                            title="Restock 1 unit"
                          >
                            +1
                          </button>
                          <button
                            onClick={() => onRestock(product.id, 5)}
                            className="px-2 py-1 bg-[#1e293b] hover:bg-emerald-600 hover:text-white text-slate-300 rounded text-[11px] font-mono transition-colors"
                            title="Restock 5 units"
                          >
                            +5
                          </button>
                          <button
                            onClick={() => onRestock(product.id, 10)}
                            className="px-2 py-1 bg-[#1e293b] hover:bg-emerald-600 hover:text-white text-slate-300 rounded text-[11px] font-mono transition-colors"
                            title="Restock 10 units"
                          >
                            +10
                          </button>
                          <button
                            onClick={() => onRestock(product.id, 25)}
                            className="px-2 py-1 bg-[#1e293b] hover:bg-emerald-600 hover:text-white text-slate-300 rounded text-[11px] font-mono transition-colors"
                            title="Restock 25 units"
                          >
                            +25
                          </button>
                        </div>
                      </td>

                      {/* Actions: Edit Discount Offer & Delete */}
                      <td className="py-3 px-3 text-center">
                        <div className="flex items-center justify-center gap-1">
                          <button
                            onClick={() => setEditingDiscountProduct(product)}
                            className="p-1.5 text-slate-400 hover:text-cyan-300 hover:bg-cyan-500/10 rounded transition-colors"
                            title="Configure promotional discount offer"
                            aria-label={`Configure discount for ${product.name}`}
                          >
                            <Tag className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => onDeleteProduct(product.id)}
                            className="p-1.5 text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 rounded transition-colors"
                            title="Delete SKU from ledger"
                            aria-label={`Delete ${product.name}`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Edit Discount Offer Modal */}
      <EditDiscountModal
        isOpen={!!editingDiscountProduct}
        onClose={() => setEditingDiscountProduct(null)}
        product={editingDiscountProduct}
        onSaveDiscount={onUpdateDiscount}
      />
    </div>
  );
};
