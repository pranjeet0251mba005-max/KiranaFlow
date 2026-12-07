import React, { useMemo } from 'react';
import { 
  TrendingUp, 
  DollarSign, 
  BookOpen, 
  FileText, 
  Send, 
  CreditCard, 
  Clock, 
  ArrowUpRight, 
  User, 
  CheckCircle2, 
  AlertCircle,
  Eye,
  PieChart,
  Calendar
} from 'lucide-react';
import { 
  SaleTransaction, 
  Customer, 
  StoreProfile, 
  ProductItem 
} from '../types';
import { 
  formatINR, 
  generateKhataReminderMessage,
  getPeriodLabel,
  matchesTransactionPeriod,
  getMonthlyBenchmark
} from '../utils/calculations';
import { MonthYearSelector } from './MonthYearSelector';

interface AnalyticsTabProps {
  transactions: SaleTransaction[];
  customers: Customer[];
  store: StoreProfile;
  products: ProductItem[];
  selectedMonth: string;
  selectedYear: number;
  onSelectMonth: (month: string) => void;
  onSelectYear: (year: number) => void;
  onOpenSettleModal: (customer: Customer) => void;
  onViewReceipt: (transaction: SaleTransaction) => void;
}

export const AnalyticsTab: React.FC<AnalyticsTabProps> = ({
  transactions,
  customers,
  store,
  products,
  selectedMonth,
  selectedYear,
  onSelectMonth,
  onSelectYear,
  onOpenSettleModal,
  onViewReceipt,
}) => {
  // 0. Filter transactions by selected Month and Year period
  const filteredTransactions = useMemo(() => {
    return transactions.filter((tx) =>
      matchesTransactionPeriod(tx.timestamp, selectedMonth, selectedYear)
    );
  }, [transactions, selectedMonth, selectedYear]);

  // Dynamic monthly benchmark for the selected period
  const benchmark = useMemo(() => {
    return getMonthlyBenchmark(store, selectedMonth, selectedYear);
  }, [store, selectedMonth, selectedYear]);

  // 1. Metric Calculations
  const totalRevenue = useMemo(() => {
    const txSales = filteredTransactions.reduce((acc, tx) => acc + tx.netTotal, 0);
    return txSales + benchmark.baselineRevenue;
  }, [filteredTransactions, benchmark.baselineRevenue]);

  const totalInvoices = useMemo(() => {
    return filteredTransactions.length + benchmark.baselineInvoices;
  }, [filteredTransactions, benchmark.baselineInvoices]);

  const netGrossProfit = useMemo(() => {
    // Computed via (Selling Price - Cost Price) * Sold Qty on recorded transactions
    const txProfit = filteredTransactions.reduce((acc, tx) => acc + tx.grossProfit, 0);
    // Baseline profit contribution (~18.5% on baseline revenue)
    const baselineProfit = Math.round(benchmark.baselineRevenue * 0.185);
    return txProfit + baselineProfit;
  }, [filteredTransactions, benchmark.baselineRevenue]);

  const totalOutstandingKhata = useMemo(() => {
    return customers.reduce((acc, c) => acc + c.khataBalance, 0);
  }, [customers]);

  const averageOrderValue = useMemo(() => {
    return totalInvoices > 0 ? Math.round(totalRevenue / totalInvoices) : 0;
  }, [totalRevenue, totalInvoices]);

  const overallProfitMargin = useMemo(() => {
    return totalRevenue > 0 ? ((netGrossProfit / totalRevenue) * 100).toFixed(1) : '0';
  }, [netGrossProfit, totalRevenue]);

  // 2. Top 5 Selling Items by Volume for the Period
  const topSellingItems = useMemo(() => {
    const volumeMap: Record<string, { name: string; volume: number; revenue: number; unit: string }> = {};

    // Seed realistic baseline volume scaled to this month
    const baselineData: Record<string, number> = {
      'Aashirvaad Shudh Chakki Atta': Math.round(84 * benchmark.multiplier),
      'Tata Salt Vacuum Evaporated': Math.round(142 * benchmark.multiplier),
      'Fortune Sunlite Refined Oil': Math.round(68 * benchmark.multiplier),
      'Maggi 2-Minute Masala Noodles': Math.round(115 * benchmark.multiplier),
      'Amul Butter Pasteurized': Math.round(52 * benchmark.multiplier),
    };

    Object.entries(baselineData).forEach(([name, volume]) => {
      const prod = products.find((p) => p.name === name);
      const mrp = prod ? prod.mrp : 100;
      volumeMap[name] = {
        name,
        volume,
        revenue: volume * mrp,
        unit: prod ? prod.unit : 'packs',
      };
    });

    // Add session transactions for this period
    filteredTransactions.forEach((tx) => {
      tx.items.forEach((item) => {
        if (!volumeMap[item.name]) {
          volumeMap[item.name] = {
            name: item.name,
            volume: 0,
            revenue: 0,
            unit: item.unit,
          };
        }
        volumeMap[item.name].volume += item.quantity;
        volumeMap[item.name].revenue += item.lineTotal;
      });
    });

    const sorted = Object.values(volumeMap).sort((a, b) => b.volume - a.volume);
    return sorted.slice(0, 5);
  }, [filteredTransactions, products, benchmark.multiplier]);

  const maxVolume = useMemo(() => {
    return topSellingItems.length > 0 ? Math.max(...topSellingItems.map((i) => i.volume)) : 1;
  }, [topSellingItems]);

  // 3. Payment Mode Split
  const paymentBreakdown = useMemo(() => {
    let cash = Math.round(45 * benchmark.multiplier);
    let upi = Math.round(40 * benchmark.multiplier);
    let udhar = Math.round(15 * benchmark.multiplier);

    // Shift based on active transaction logs for this period
    filteredTransactions.forEach((tx) => {
      if (tx.paymentMode === 'CASH') cash += 1;
      else if (tx.paymentMode === 'UPI') upi += 1;
      else if (tx.paymentMode === 'UDHAR') udhar += 1;
    });

    const total = Math.max(1, cash + upi + udhar);
    return {
      cashPct: Math.round((cash / total) * 100),
      upiPct: Math.round((upi / total) * 100),
      udharPct: Math.round((udhar / total) * 100),
    };
  }, [filteredTransactions, benchmark.multiplier]);

  // Customers with outstanding Khata
  const debtors = useMemo(() => {
    return customers.filter((c) => c.khataBalance > 0).sort((a, b) => b.khataBalance - a.khataBalance);
  }, [customers]);

  return (
    <div className="space-y-6 pb-12">
      {/* ------------------------------------------------------------- */}
      {/* ACCOUNTING PERIOD SELECTOR (Month & Year)                     */}
      {/* ------------------------------------------------------------- */}
      <MonthYearSelector
        selectedMonth={selectedMonth}
        selectedYear={selectedYear}
        onSelectMonth={onSelectMonth}
        onSelectYear={onSelectYear}
        label="Accounting & Intelligence Period:"
        subtitle={`Categorized performance for ${getPeriodLabel(selectedMonth, selectedYear)} • ${benchmark.growthTag}`}
      />
      {/* ------------------------------------------------------------- */}
      {/* 1. METRIC TILES                                               */}
      {/* ------------------------------------------------------------- */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        {/* Total Monthly Revenue */}
        <div className="bg-[#111a2e] border border-[#1e293b] rounded-xl p-4 shadow-sm">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-medium">Monthly Revenue</span>
            <DollarSign className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-2xl font-bold text-slate-100 font-mono">
            {formatINR(totalRevenue)}
          </div>
          <div className="text-[11px] text-emerald-400 mt-1 flex items-center gap-1 font-medium">
            <TrendingUp className="w-3.5 h-3.5" />
            <span>Store Gross Sales</span>
          </div>
        </div>

        {/* Net Gross Profit */}
        <div className="bg-[#111a2e] border border-[#1e293b] rounded-xl p-4 shadow-sm">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-medium">Net Gross Profit</span>
            <TrendingUp className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-2xl font-bold text-emerald-400 font-mono">
            {formatINR(netGrossProfit)}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">
            <span className="text-emerald-400 font-semibold">{overallProfitMargin}%</span> net markup margin
          </div>
        </div>

        {/* Total Outstanding Khata */}
        <div className="bg-[#111a2e] border border-[#1e293b] rounded-xl p-4 shadow-sm">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-medium">Outstanding Khata</span>
            <BookOpen className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-2xl font-bold text-amber-400 font-mono">
            {formatINR(totalOutstandingKhata)}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">
            Across {debtors.length} customer ledgers
          </div>
        </div>

        {/* Total Invoices */}
        <div className="bg-[#111a2e] border border-[#1e293b] rounded-xl p-4 shadow-sm">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-medium">Invoices Issued</span>
            <FileText className="w-4 h-4 text-cyan-400" />
          </div>
          <div className="text-2xl font-bold text-slate-100 font-mono">
            {totalInvoices}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">
            Thermal receipts & WhatsApp
          </div>
        </div>

        {/* Average Order Value */}
        <div className="bg-[#111a2e] border border-[#1e293b] rounded-xl p-4 shadow-sm col-span-2 lg:col-span-1">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-medium">Avg Order Value (AOV)</span>
            <ArrowUpRight className="w-4 h-4 text-cyan-400" />
          </div>
          <div className="text-2xl font-bold text-cyan-400 font-mono">
            {formatINR(averageOrderValue)}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">
            Per basket checkout
          </div>
        </div>
      </div>

      {/* ------------------------------------------------------------- */}
      {/* 2. VISUAL CHARTS ROW: TOP 5 SELLERS & PAYMENT SPLIT           */}
      {/* ------------------------------------------------------------- */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Top 5 Selling Items by Volume (Col 1-7) */}
        <div className="lg:col-span-7 bg-[#111a2e] border border-[#1e293b] rounded-xl p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-slate-100">Top 5 Selling Items by Volume</h2>
              <p className="text-[11px] text-slate-400">High-velocity fast-moving consumer goods (FMCG)</p>
            </div>
            <span className="text-xs font-medium text-cyan-400 bg-cyan-500/10 px-2.5 py-1 rounded border border-cyan-500/20">
              Volume Units
            </span>
          </div>

          <div className="space-y-3.5 pt-2">
            {topSellingItems.map((item, index) => {
              const widthPct = Math.max(15, Math.round((item.volume / maxVolume) * 100));

              return (
                <div key={item.name} className="space-y-1">
                  <div className="flex justify-between items-center text-xs">
                    <span className="font-semibold text-slate-200 truncate max-w-[240px]">
                      {index + 1}. {item.name}
                    </span>
                    <div className="text-right font-mono">
                      <span className="font-bold text-slate-100">{item.volume} units</span>
                      <span className="text-slate-500 text-[11px] ml-2">({formatINR(item.revenue)})</span>
                    </div>
                  </div>

                  {/* Horizontal Bar Chart representation */}
                  <div className="w-full bg-[#080d1a] h-3 rounded-full overflow-hidden border border-[#1e293b]">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        index === 0
                          ? 'bg-gradient-to-r from-cyan-500 to-emerald-400'
                          : index === 1
                          ? 'bg-gradient-to-r from-cyan-600 to-cyan-400'
                          : 'bg-[#253754]'
                      }`}
                      style={{ width: `${widthPct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Payment Split & Sales Distribution (Col 8-12) */}
        <div className="lg:col-span-5 bg-[#111a2e] border border-[#1e293b] rounded-xl p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-100">Payment Collection Split</h2>
            <PieChart className="w-4 h-4 text-slate-400" />
          </div>

          <div className="space-y-4 pt-1">
            {/* Visual Multi-Segment Bar */}
            <div className="w-full h-4 rounded-full overflow-hidden flex bg-[#080d1a] border border-[#1e293b]">
              <div
                style={{ width: `${paymentBreakdown.cashPct}%` }}
                className="bg-emerald-500 h-full transition-all"
                title={`Cash: ${paymentBreakdown.cashPct}%`}
              />
              <div
                style={{ width: `${paymentBreakdown.upiPct}%` }}
                className="bg-cyan-500 h-full transition-all"
                title={`UPI: ${paymentBreakdown.upiPct}%`}
              />
              <div
                style={{ width: `${paymentBreakdown.udharPct}%` }}
                className="bg-amber-500 h-full transition-all"
                title={`Udhar: ${paymentBreakdown.udharPct}%`}
              />
            </div>

            {/* Legend & Stats */}
            <div className="grid grid-cols-3 gap-2 text-center pt-2">
              <div className="p-2.5 rounded-lg bg-[#080d1a] border border-[#1e293b]">
                <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 mx-auto mb-1" />
                <div className="text-[11px] text-slate-400">Cash Sales</div>
                <div className="text-base font-bold font-mono text-emerald-400">{paymentBreakdown.cashPct}%</div>
              </div>

              <div className="p-2.5 rounded-lg bg-[#080d1a] border border-[#1e293b]">
                <div className="w-2.5 h-2.5 rounded-full bg-cyan-500 mx-auto mb-1" />
                <div className="text-[11px] text-slate-400">UPI Scan</div>
                <div className="text-base font-bold font-mono text-cyan-400">{paymentBreakdown.upiPct}%</div>
              </div>

              <div className="p-2.5 rounded-lg bg-[#080d1a] border border-[#1e293b]">
                <div className="w-2.5 h-2.5 rounded-full bg-amber-500 mx-auto mb-1" />
                <div className="text-[11px] text-slate-400">Udhar Khata</div>
                <div className="text-base font-bold font-mono text-amber-400">{paymentBreakdown.udharPct}%</div>
              </div>
            </div>

            <div className="p-3 bg-[#080d1a] border border-[#1e293b] rounded-lg text-xs text-slate-300 flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
              <span>
                Digital UPI penetration at this store stands at <span className="text-cyan-300 font-semibold">{paymentBreakdown.upiPct}%</span>, reducing cash handling risks.
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* ------------------------------------------------------------- */}
      {/* 3. CUSTOMER KHATA RECOVERY LEDGER                            */}
      {/* ------------------------------------------------------------- */}
      <div className="bg-[#111a2e] border border-[#1e293b] rounded-xl overflow-hidden shadow-sm space-y-4 p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-slate-100 flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-amber-400" />
              <span>Customer Khata Recovery Ledger</span>
            </h2>
            <p className="text-xs text-slate-400">
              Track neighborhood credit, dispatch 1-click WhatsApp payment reminders, and record collections.
            </p>
          </div>
          <div className="text-right">
            <span className="text-xs text-slate-400">Total Unpaid Credit: </span>
            <span className="text-sm font-bold font-mono text-amber-400">{formatINR(totalOutstandingKhata)}</span>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#1e293b] bg-[#0c1322] text-slate-400 text-[11px]">
                <th className="py-2.5 px-3 font-semibold">Customer Name</th>
                <th className="py-2.5 px-3 font-semibold">WhatsApp Number</th>
                <th className="py-2.5 px-3 font-semibold">Local Address</th>
                <th className="py-2.5 px-3 font-semibold">Last Purchase</th>
                <th className="py-2.5 px-3 font-semibold text-right">Outstanding Khata</th>
                <th className="py-2.5 px-3 font-semibold text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1e293b]">
              {debtors.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-6 text-center text-slate-400">
                    No customers have outstanding Udhar/Khata debt. All accounts settled!
                  </td>
                </tr>
              ) : (
                debtors.map((cust) => {
                  const reminderText = generateKhataReminderMessage(cust, store);
                  const cleanPhone = cust.phone.replace(/\D/g, '');
                  const waUrl = `https://wa.me/91${cleanPhone}?text=${encodeURIComponent(reminderText)}`;

                  return (
                    <tr key={cust.id} className="hover:bg-[#162238]/40 transition-colors">
                      <td className="py-3 px-3">
                        <div className="font-semibold text-slate-200">{cust.name}</div>
                      </td>
                      <td className="py-3 px-3 font-mono text-slate-300">
                        +91 {cust.phone}
                      </td>
                      <td className="py-3 px-3 text-slate-400">
                        {cust.address}
                      </td>
                      <td className="py-3 px-3 font-mono text-slate-400 text-[11px]">
                        {cust.lastPurchaseDate || 'Recent'}
                      </td>
                      <td className="py-3 px-3 text-right font-mono font-bold text-amber-400">
                        {formatINR(cust.khataBalance)}
                      </td>
                      <td className="py-3 px-3 text-center">
                        <div className="flex items-center justify-center gap-2">
                          {/* Send WhatsApp Reminder */}
                          <a
                            href={waUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 border border-emerald-500/30 text-[11px] font-medium transition-colors"
                            title="Open WhatsApp reminder draft"
                          >
                            <Send className="w-3 h-3 text-emerald-400" />
                            <span>WhatsApp Reminder</span>
                          </a>

                          {/* Record Payment */}
                          <button
                            onClick={() => onOpenSettleModal(cust)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/30 text-[11px] font-medium transition-colors"
                          >
                            <CreditCard className="w-3 h-3 text-amber-400" />
                            <span>Settle / Pay</span>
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

      {/* ------------------------------------------------------------- */}
      {/* 4. RECENT INVOICED TRANSACTIONS LOG                          */}
      {/* ------------------------------------------------------------- */}
      <div className="bg-[#111a2e] border border-[#1e293b] rounded-xl overflow-hidden shadow-sm space-y-4 p-5">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-sm font-semibold text-slate-100 flex items-center gap-2">
              <FileText className="w-4 h-4 text-cyan-400" />
              <span>Transaction Invoices Log — {getPeriodLabel(selectedMonth, selectedYear)}</span>
            </h2>
            <p className="text-xs text-slate-400">Directly view or reprint thermal slip for this period</p>
          </div>
          <span className="text-xs font-mono text-cyan-400 bg-cyan-950/40 border border-cyan-800/40 px-2.5 py-1 rounded-md">
            {filteredTransactions.length} receipts found
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#1e293b] bg-[#0c1322] text-slate-400 text-[11px]">
                <th className="py-2.5 px-3 font-semibold">Bill No</th>
                <th className="py-2.5 px-3 font-semibold">Timestamp</th>
                <th className="py-2.5 px-3 font-semibold">Customer</th>
                <th className="py-2.5 px-3 font-semibold">Items Count</th>
                <th className="py-2.5 px-3 font-semibold text-center">Payment Mode</th>
                <th className="py-2.5 px-3 font-semibold text-right">Net Bill Total</th>
                <th className="py-2.5 px-3 font-semibold text-right text-emerald-400">Gross Profit</th>
                <th className="py-2.5 px-3 font-semibold text-center">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1e293b]">
              {filteredTransactions.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-slate-400">
                    <p className="font-medium text-slate-300">No transactions recorded for {getPeriodLabel(selectedMonth, selectedYear)}</p>
                    <p className="text-[11px] text-slate-500 mt-1">Switch to a different month (e.g. Nov 2026 or Oct 2026) or issue a bill in Tab 1 POS.</p>
                  </td>
                </tr>
              ) : (
                filteredTransactions.map((tx) => (
                  <tr key={tx.id} className="hover:bg-[#162238]/40 transition-colors">
                    <td className="py-3 px-3 font-mono font-bold text-cyan-400">
                      {tx.invoiceNumber}
                    </td>
                    <td className="py-3 px-3 font-mono text-slate-400 text-[11px]">
                      {tx.timestamp}
                    </td>
                    <td className="py-3 px-3">
                      <div className="font-medium text-slate-200">{tx.customerName}</div>
                      <div className="text-[10px] text-slate-500">{tx.customerPhone || 'Walk-in'}</div>
                    </td>
                    <td className="py-3 px-3 font-mono text-slate-300">
                      {tx.items.length} items
                    </td>
                    <td className="py-3 px-3 text-center">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        tx.paymentMode === 'CASH'
                          ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                          : tx.paymentMode === 'UPI'
                          ? 'bg-cyan-500/10 text-cyan-400 border border-cyan-500/20'
                          : 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                      }`}>
                        {tx.paymentMode}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-right font-mono font-bold text-slate-100">
                      ₹{tx.netTotal}
                    </td>
                    <td className="py-3 px-3 text-right font-mono font-semibold text-emerald-400">
                      +₹{tx.grossProfit}
                    </td>
                    <td className="py-3 px-3 text-center">
                      <button
                        onClick={() => onViewReceipt(tx)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#1e293b] hover:bg-[#2e3b52] text-slate-200 text-[11px] font-medium transition-colors"
                        title="View & print thermal receipt"
                      >
                        <Eye className="w-3 h-3 text-cyan-400" />
                        <span>Slip</span>
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
