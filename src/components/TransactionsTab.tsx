import React, { useState, useMemo } from 'react';
import { 
  Receipt, 
  Search, 
  Calendar, 
  CreditCard, 
  Banknote, 
  QrCode, 
  TrendingUp, 
  Percent, 
  Eye, 
  Send, 
  FileText, 
  ArrowUpRight,
  Filter,
  CheckCircle2,
  Clock,
  Download,
  Printer,
  ChevronDown,
  ShoppingBag
} from 'lucide-react';
import { SaleTransaction, StoreProfile } from '../types';
import { formatINR, matchesTransactionPeriod, generateWhatsAppReceiptMessage } from '../utils/calculations';
import { MonthYearSelector } from './MonthYearSelector';

interface TransactionsTabProps {
  transactions: SaleTransaction[];
  store: StoreProfile;
  selectedMonth: string;
  selectedYear: number;
  onSelectMonth: (month: string) => void;
  onSelectYear: (year: number) => void;
  onViewReceipt: (tx: SaleTransaction) => void;
}

export const TransactionsTab: React.FC<TransactionsTabProps> = ({
  transactions,
  store,
  selectedMonth,
  selectedYear,
  onSelectMonth,
  onSelectYear,
  onViewReceipt,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [paymentFilter, setPaymentFilter] = useState<'ALL' | 'CASH' | 'UPI' | 'UDHAR'>('ALL');
  const [expandedTxId, setExpandedTxId] = useState<string | null>(null);

  // Filter transactions by selected Month and Year
  const periodFiltered = useMemo(() => {
    return transactions.filter((tx) =>
      matchesTransactionPeriod(tx.timestamp, selectedMonth, selectedYear)
    );
  }, [transactions, selectedMonth, selectedYear]);

  // Apply search query and payment mode filter
  const displayedTransactions = useMemo(() => {
    return periodFiltered.filter((tx) => {
      // Payment mode filter
      if (paymentFilter !== 'ALL' && tx.paymentMode !== paymentFilter) {
        return false;
      }

      // Search filter
      if (searchTerm.trim()) {
        const query = searchTerm.toLowerCase();
        const matchesInvoice = tx.invoiceNumber.toLowerCase().includes(query);
        const matchesCustName = tx.customerName.toLowerCase().includes(query);
        const matchesPhone = tx.customerPhone.includes(query);
        const matchesItem = tx.items.some((i) => i.name.toLowerCase().includes(query));
        return matchesInvoice || matchesCustName || matchesPhone || matchesItem;
      }

      return true;
    });
  }, [periodFiltered, paymentFilter, searchTerm]);

  // Monthly KPI Aggregations
  const stats = useMemo(() => {
    const totalBills = displayedTransactions.length;
    const grossTotal = displayedTransactions.reduce((acc, t) => acc + t.subtotal, 0);
    const discountTotal = displayedTransactions.reduce((acc, t) => acc + t.discountTotal, 0);
    const netRevenue = displayedTransactions.reduce((acc, t) => acc + t.netTotal, 0);
    const totalProfit = displayedTransactions.reduce((acc, t) => acc + t.grossProfit, 0);
    const marginPercent = netRevenue > 0 ? ((totalProfit / netRevenue) * 100).toFixed(1) : '0';

    const cashSales = displayedTransactions
      .filter((t) => t.paymentMode === 'CASH')
      .reduce((acc, t) => acc + t.netTotal, 0);
    const upiSales = displayedTransactions
      .filter((t) => t.paymentMode === 'UPI')
      .reduce((acc, t) => acc + t.netTotal, 0);
    const udharSales = displayedTransactions
      .filter((t) => t.paymentMode === 'UDHAR')
      .reduce((acc, t) => acc + t.netTotal, 0);

    return {
      totalBills,
      grossTotal,
      discountTotal,
      netRevenue,
      totalProfit,
      marginPercent,
      cashSales,
      upiSales,
      udharSales,
    };
  }, [displayedTransactions]);

  const handleExportCSV = () => {
    if (displayedTransactions.length === 0) return;
    const headers = ['Invoice Number', 'Timestamp', 'Customer Name', 'Phone', 'Payment Mode', 'Subtotal', 'Discount', 'Net Total', 'Gross Profit'];
    const rows = displayedTransactions.map((tx) => [
      tx.invoiceNumber,
      `"${tx.timestamp}"`,
      `"${tx.customerName}"`,
      tx.customerPhone,
      tx.paymentMode,
      tx.subtotal,
      tx.discountTotal,
      tx.netTotal,
      tx.grossProfit,
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `KiranaFlow_${store.name.replace(/\s+/g, '_')}_Sales_${selectedMonth}_${selectedYear}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6 pb-12">
      {/* ------------------------------------------------------------- */}
      {/* 1. TOP MONTH & YEAR ACCOUNTING SELECTOR                       */}
      {/* ------------------------------------------------------------- */}
      <MonthYearSelector
        selectedMonth={selectedMonth}
        selectedYear={selectedYear}
        onSelectMonth={onSelectMonth}
        onSelectYear={onSelectYear}
      />

      {/* ------------------------------------------------------------- */}
      {/* 2. MONTHLY FINANCIAL KPI SUMMARY CARDS                         */}
      {/* ------------------------------------------------------------- */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {/* Total Invoices */}
        <div className="bg-[#111a2e] border border-[#1e293b] rounded-xl p-4 shadow-sm">
          <div className="flex items-center justify-between text-slate-400 text-xs mb-1">
            <span className="font-medium">Bills Issued</span>
            <Receipt className="w-4 h-4 text-cyan-400" />
          </div>
          <div className="text-xl sm:text-2xl font-bold font-mono text-slate-100">
            {stats.totalBills}
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">
            Avg {stats.totalBills > 0 ? formatINR(Math.round(stats.netRevenue / stats.totalBills)) : '₹0'} / bill
          </div>
        </div>

        {/* Invoiced Net Revenue */}
        <div className="bg-[#111a2e] border border-[#1e293b] rounded-xl p-4 shadow-sm">
          <div className="flex items-center justify-between text-slate-400 text-xs mb-1">
            <span className="font-medium">Invoiced Revenue</span>
            <TrendingUp className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-xl sm:text-2xl font-bold font-mono text-emerald-400">
            {formatINR(stats.netRevenue)}
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">
            Gross MRP: {formatINR(stats.grossTotal)}
          </div>
        </div>

        {/* Discounts Given */}
        <div className="bg-[#111a2e] border border-[#1e293b] rounded-xl p-4 shadow-sm">
          <div className="flex items-center justify-between text-slate-400 text-xs mb-1">
            <span className="font-medium">Total Discounts Given</span>
            <Percent className="w-4 h-4 text-rose-400" />
          </div>
          <div className="text-xl sm:text-2xl font-bold font-mono text-rose-400">
            {formatINR(stats.discountTotal)}
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">
            Customer savings provided
          </div>
        </div>

        {/* Gross Profit Earned */}
        <div className="bg-[#111a2e] border border-[#1e293b] rounded-xl p-4 shadow-sm">
          <div className="flex items-center justify-between text-slate-400 text-xs mb-1">
            <span className="font-medium">Calculated Gross Profit</span>
            <ArrowUpRight className="w-4 h-4 text-cyan-400" />
          </div>
          <div className="text-xl sm:text-2xl font-bold font-mono text-cyan-400">
            {formatINR(stats.totalProfit)}
          </div>
          <div className="text-[11px] text-emerald-400/90 font-mono mt-0.5">
            {stats.marginPercent}% gross margin
          </div>
        </div>
      </div>

      {/* Payment Modes Mini-Breakdown Banner */}
      <div className="bg-[#111a2e] border border-[#1e293b] rounded-xl p-3 sm:p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
        <span className="font-semibold text-slate-300 flex items-center gap-1.5">
          <CreditCard className="w-4 h-4 text-slate-400" />
          <span>Payment Split:</span>
        </span>
        <div className="flex items-center gap-3 sm:gap-6 flex-wrap">
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
            <span className="text-slate-400">Cash:</span>
            <span className="font-mono font-bold text-slate-200">{formatINR(stats.cashSales)}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-cyan-400" />
            <span className="text-slate-400">UPI QR:</span>
            <span className="font-mono font-bold text-slate-200">{formatINR(stats.upiSales)}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
            <span className="text-slate-400">Khata Udhar:</span>
            <span className="font-mono font-bold text-amber-300">{formatINR(stats.udharSales)}</span>
          </div>
        </div>

        {displayedTransactions.length > 0 && (
          <button
            onClick={handleExportCSV}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#080d1a] hover:bg-[#162238] border border-[#1e293b] text-slate-300 hover:text-white text-xs font-medium transition-colors cursor-pointer"
            title="Download CSV report of monthly bills"
          >
            <Download className="w-3.5 h-3.5 text-cyan-400" />
            <span>Export CSV</span>
          </button>
        )}
      </div>

      {/* ------------------------------------------------------------- */}
      {/* 3. FILTER TOOLBAR & SEARCH                                     */}
      {/* ------------------------------------------------------------- */}
      <div className="bg-[#111a2e] border border-[#1e293b] rounded-xl p-4 shadow-sm flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        {/* Search */}
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search by invoice #, customer name, phone, or item..."
            className="w-full bg-[#080d1a] border border-[#1e293b] rounded-xl pl-9 pr-3 py-2 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-cyan-500"
          />
        </div>

        {/* Payment Mode Segmented Filter */}
        <div className="flex items-center bg-[#080d1a] border border-[#1e293b] rounded-xl p-1 text-xs shrink-0 overflow-x-auto">
          {(['ALL', 'CASH', 'UPI', 'UDHAR'] as const).map((mode) => (
            <button
              key={mode}
              onClick={() => setPaymentFilter(mode)}
              className={`px-3 py-1.5 rounded-lg font-semibold transition-all cursor-pointer whitespace-nowrap ${
                paymentFilter === mode
                  ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 shadow-xs'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {mode === 'ALL' && 'All Modes'}
              {mode === 'CASH' && '💵 Cash Only'}
              {mode === 'UPI' && '📲 UPI Only'}
              {mode === 'UDHAR' && '📒 Udhar Only'}
            </button>
          ))}
        </div>
      </div>

      {/* ------------------------------------------------------------- */}
      {/* 4. BILLS & TRANSACTIONS TABLE                                 */}
      {/* ------------------------------------------------------------- */}
      <div className="bg-[#111a2e] border border-[#1e293b] rounded-xl overflow-hidden shadow-sm">
        <div className="px-5 py-3 border-b border-[#1e293b] flex items-center justify-between">
          <h3 className="text-xs font-semibold text-slate-300 uppercase tracking-wider flex items-center gap-2">
            <Receipt className="w-4 h-4 text-cyan-400" />
            <span>Monthly Invoiced Transactions ({displayedTransactions.length})</span>
          </h3>
          <span className="text-[11px] text-slate-500">
            Click any row to expand itemized breakdown
          </span>
        </div>

        {displayedTransactions.length === 0 ? (
          <div className="p-12 text-center">
            <Receipt className="w-12 h-12 text-slate-600 mx-auto mb-3" />
            <h4 className="text-sm font-bold text-slate-200">No Transactions Found</h4>
            <p className="text-xs text-slate-400 max-w-sm mx-auto mt-1">
              No bills were recorded for the selected month ({selectedMonth}/{selectedYear}) matching the active filter criteria. Complete sales from the POS Billing tab to generate records.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#1e293b] bg-[#0c1322] text-slate-400 text-[11px]">
                  <th className="py-3 px-4 font-semibold">Bill / Invoice #</th>
                  <th className="py-3 px-3 font-semibold">Date & Time</th>
                  <th className="py-3 px-3 font-semibold">Customer</th>
                  <th className="py-3 px-3 font-semibold text-center">Items</th>
                  <th className="py-3 px-3 font-semibold text-center">Payment Mode</th>
                  <th className="py-3 px-3 font-semibold text-right">Gross MRP</th>
                  <th className="py-3 px-3 font-semibold text-right">Discount</th>
                  <th className="py-3 px-3 font-semibold text-right">Net Billed</th>
                  <th className="py-3 px-3 font-semibold text-right">Profit</th>
                  <th className="py-3 px-4 font-semibold text-center">Receipt Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1e293b]">
                {displayedTransactions.map((tx) => {
                  const isExpanded = expandedTxId === tx.id;
                  const totalUnits = tx.items.reduce((acc, i) => acc + i.quantity, 0);

                  // Preformat WhatsApp message for instant sharing
                  const cleanPhone = tx.customerPhone.replace(/\D/g, '');
                  const waMsg = generateWhatsAppReceiptMessage(tx, store);
                  const waUrl = cleanPhone
                    ? `https://wa.me/91${cleanPhone}?text=${encodeURIComponent(waMsg)}`
                    : `https://wa.me/?text=${encodeURIComponent(waMsg)}`;

                  return (
                    <React.Fragment key={tx.id}>
                      <tr 
                        onClick={() => setExpandedTxId(isExpanded ? null : tx.id)}
                        className={`hover:bg-[#162238]/60 transition-colors cursor-pointer ${
                          isExpanded ? 'bg-[#162238]/40' : ''
                        }`}
                      >
                        {/* Invoice # */}
                        <td className="py-3 px-4 font-mono font-bold text-cyan-300">
                          <div className="flex items-center gap-1.5">
                            <span>{tx.invoiceNumber}</span>
                            <ChevronDown className={`w-3 h-3 text-slate-500 transition-transform ${isExpanded ? 'rotate-180 text-cyan-400' : ''}`} />
                          </div>
                        </td>

                        {/* Timestamp */}
                        <td className="py-3 px-3 text-slate-300 font-mono text-[11px] whitespace-nowrap">
                          {tx.timestamp}
                        </td>

                        {/* Customer */}
                        <td className="py-3 px-3">
                          <div className="font-semibold text-slate-200">{tx.customerName}</div>
                          {tx.customerPhone && (
                            <div className="text-[11px] text-slate-400 font-mono">+91 {tx.customerPhone}</div>
                          )}
                        </td>

                        {/* Items count */}
                        <td className="py-3 px-3 text-center">
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#080d1a] border border-[#1e293b] text-slate-300">
                            {tx.items.length} sku · {totalUnits} units
                          </span>
                        </td>

                        {/* Payment Mode */}
                        <td className="py-3 px-3 text-center">
                          <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                            tx.paymentMode === 'CASH'
                              ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/25'
                              : tx.paymentMode === 'UPI'
                              ? 'bg-cyan-500/10 text-cyan-400 border border-cyan-500/25'
                              : 'bg-amber-500/10 text-amber-400 border border-amber-500/25'
                          }`}>
                            {tx.paymentMode === 'CASH' && '💵 CASH'}
                            {tx.paymentMode === 'UPI' && '📲 UPI'}
                            {tx.paymentMode === 'UDHAR' && '📒 UDHAR'}
                          </span>
                        </td>

                        {/* Gross MRP */}
                        <td className="py-3 px-3 text-right font-mono text-slate-400 text-[11px]">
                          {formatINR(tx.subtotal)}
                        </td>

                        {/* Discount */}
                        <td className="py-3 px-3 text-right font-mono text-rose-400 font-medium">
                          {tx.discountTotal > 0 ? `-${formatINR(tx.discountTotal)}` : '₹0'}
                        </td>

                        {/* Net Billed */}
                        <td className="py-3 px-3 text-right font-mono font-bold text-slate-100 text-xs">
                          {formatINR(tx.netTotal)}
                        </td>

                        {/* Profit */}
                        <td className="py-3 px-3 text-right font-mono text-emerald-400 font-semibold text-xs">
                          +{formatINR(tx.grossProfit)}
                        </td>

                        {/* Actions */}
                        <td className="py-3 px-4 text-center" onClick={(e) => e.stopPropagation()}>
                          <div className="flex items-center justify-center gap-1.5">
                            {/* View Thermal Slip */}
                            <button
                              onClick={() => onViewReceipt(tx)}
                              className="p-1.5 rounded-lg bg-[#080d1a] hover:bg-cyan-600/20 text-slate-400 hover:text-cyan-300 border border-[#1e293b] hover:border-cyan-500/40 transition-colors cursor-pointer"
                              title="View & Print 3-Inch Thermal Receipt"
                            >
                              <Printer className="w-3.5 h-3.5" />
                            </button>

                            {/* Share on WhatsApp */}
                            <a
                              href={waUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="p-1.5 rounded-lg bg-[#080d1a] hover:bg-emerald-600/20 text-slate-400 hover:text-emerald-300 border border-[#1e293b] hover:border-emerald-500/40 transition-colors"
                              title="Share digital bill on customer WhatsApp"
                            >
                              <Send className="w-3.5 h-3.5" />
                            </a>
                          </div>
                        </td>
                      </tr>

                      {/* Expanded Itemized Breakdown Drawer */}
                      {isExpanded && (
                        <tr className="bg-[#080d1a]/80">
                          <td colSpan={10} className="p-4 border-b border-[#1e293b]">
                            <div className="bg-[#111a2e] border border-[#1e293b] rounded-xl p-3.5 space-y-3">
                              <div className="flex items-center justify-between text-xs border-b border-[#1e293b] pb-2">
                                <span className="font-semibold text-slate-200 flex items-center gap-1.5">
                                  <ShoppingBag className="w-3.5 h-3.5 text-cyan-400" />
                                  <span>Itemized Bill Content for {tx.invoiceNumber}</span>
                                </span>
                                <span className="text-[11px] text-slate-400">
                                  Customer: {tx.customerName} {tx.customerAddress ? `(${tx.customerAddress})` : ''}
                                </span>
                              </div>

                              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                                {tx.items.map((item, idx) => (
                                  <div key={idx} className="p-2.5 rounded-lg bg-[#080d1a] border border-[#1e293b] flex items-center justify-between text-xs">
                                    <div>
                                      <div className="font-medium text-slate-200">{item.name}</div>
                                      <div className="text-[10px] text-slate-400">
                                        Qty: {item.quantity} × ₹{item.mrp} ({item.unit})
                                        {item.discountPercent > 0 && (
                                          <span className="text-rose-400 ml-1 font-semibold">-{item.discountPercent}%</span>
                                        )}
                                      </div>
                                    </div>
                                    <div className="text-right">
                                      <div className="font-mono font-bold text-slate-100">{formatINR(item.lineTotal)}</div>
                                      <div className="text-[10px] font-mono text-emerald-400">Profit +{formatINR(item.lineProfit)}</div>
                                    </div>
                                  </div>
                                ))}
                              </div>

                              {tx.paymentMode === 'UDHAR' && (
                                <div className="p-2.5 rounded-lg bg-amber-500/10 border border-amber-500/25 flex items-center justify-between text-xs text-amber-200">
                                  <span>Khata Ledger Entry: Previous balance ₹{tx.previousKhata} → Updated to <strong>₹{tx.newKhataBalance}</strong></span>
                                  <span className="font-mono font-bold">+₹{tx.netTotal} Udhar</span>
                                </div>
                              )}
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
