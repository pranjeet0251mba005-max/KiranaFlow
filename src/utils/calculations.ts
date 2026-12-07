import { CartItem, ProductItem, SaleTransaction, Customer, StoreProfile } from '../types';

/**
 * Format numbers into Indian Rupee representation (e.g. ₹1,450 or ₹1,20,500)
 */
export function formatINR(amount: number): string {
  if (isNaN(amount) || amount === null || amount === undefined) return '₹0';
  const isNegative = amount < 0;
  const absAmount = Math.abs(Math.round(amount));
  const numStr = absAmount.toString();
  
  let result = '';
  if (numStr.length > 3) {
    const lastThree = numStr.substring(numStr.length - 3);
    const remaining = numStr.substring(0, numStr.length - 3);
    const paired = remaining.replace(/\B(?=(\d{2})+(?!\d))/g, ',');
    result = `${paired},${lastThree}`;
  } else {
    result = numStr;
  }
  
  return `${isNegative ? '-' : ''}₹${result}`;
}

export interface CartTotals {
  subtotal: number;
  discountTotal: number;
  netTotal: number;
  grossProfit: number;
  marginPercent: number;
  itemCount: number;
  totalUnits: number;
}

/**
 * Compute real-time cart financial totals, discount savings, and gross profit.
 */
export function calculateCartTotals(cart: CartItem[]): CartTotals {
  let subtotal = 0;
  let discountTotal = 0;
  let netTotal = 0;
  let totalCost = 0;
  let totalUnits = 0;

  for (const item of cart) {
    const itemSubtotal = item.product.mrp * item.quantity;
    const discountVal = (itemSubtotal * (item.discountPercent || 0)) / 100;
    const lineNet = itemSubtotal - discountVal;
    const lineCost = item.product.costPrice * item.quantity;

    subtotal += itemSubtotal;
    discountTotal += discountVal;
    netTotal += lineNet;
    totalCost += lineCost;
    totalUnits += item.quantity;
  }

  const grossProfit = Math.max(0, netTotal - totalCost);
  const marginPercent = netTotal > 0 ? (grossProfit / netTotal) * 100 : 0;

  return {
    subtotal: Math.round(subtotal),
    discountTotal: Math.round(discountTotal),
    netTotal: Math.round(netTotal),
    grossProfit: Math.round(grossProfit),
    marginPercent: Number(marginPercent.toFixed(1)),
    itemCount: cart.length,
    totalUnits,
  };
}

/**
 * Check if a product's stock is below the critical threshold (< 5 units)
 */
export function isLowStock(stock: number, threshold = 5): boolean {
  return stock < threshold;
}

/**
 * Check if a product is expired or expiring within N days (default 7 days)
 */
export function checkExpiryRisk(expiryDateStr: string, thresholdDays = 7, referenceDate = new Date()): {
  isExpired: boolean;
  isExpiringSoon: boolean;
  daysRemaining: number;
} {
  try {
    const expDate = new Date(expiryDateStr);
    if (isNaN(expDate.getTime())) {
      return { isExpired: false, isExpiringSoon: false, daysRemaining: 999 };
    }
    const diffTime = expDate.getTime() - referenceDate.getTime();
    const daysRemaining = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    return {
      isExpired: daysRemaining <= 0,
      isExpiringSoon: daysRemaining > 0 && daysRemaining <= thresholdDays,
      daysRemaining,
    };
  } catch {
    return { isExpired: false, isExpiringSoon: false, daysRemaining: 999 };
  }
}

/**
 * Generate a sequential invoice number with year and prefix
 */
export function generateInvoiceNumber(existingCount = 0): string {
  const year = new Date().getFullYear();
  const sequence = 1001 + existingCount;
  return `KF-${year}-${sequence}`;
}

/**
 * Format Wholesaler Purchase Order message for WhatsApp
 */
export function generateWholesalePOMessage(
  storeName: string,
  storeOwner: string,
  storePhone: string,
  lowStockItems: ProductItem[]
): string {
  const dateStr = new Date().toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });

  let message = `📦 *B2B PURCHASE ORDER (KiranaFlow Pro)*\n`;
  message += `🏪 *Store:* ${storeName}\n`;
  message += `👤 *Contact:* ${storeOwner} (${storePhone})\n`;
  message += `📅 *Date:* ${dateStr}\n`;
  message += `📍 *Priority:* Immediate Mandi Dispatch Required\n`;
  message += `------------------------------------\n`;
  message += `*Items Needed For Replenishment:*\n\n`;

  if (lowStockItems.length === 0) {
    message += `(All items currently have healthy stock levels.)\n`;
  } else {
    lowStockItems.forEach((item, index) => {
      const suggestedQty = Math.max(10, (10 - item.stock) * 2);
      message += `${index + 1}. *${item.name}* (${item.unit})\n`;
      message += `   Current Stock: ${item.stock} | Required: *${suggestedQty} units*\n`;
      message += `   Ref Est. Cost: ₹${item.costPrice}/unit\n\n`;
    });
  }

  message += `------------------------------------\n`;
  message += `Please confirm availability and dispatch earliest tempo. Dhanyawad! 🙏`;
  return message;
}

/**
 * Generate formatted WhatsApp receipt message for customer dispatch
 */
export function generateWhatsAppReceiptMessage(
  tx: SaleTransaction,
  store: StoreProfile
): string {
  const cleanPhone = store.phone.replace(/\D/g, '');
  let msg = `🧾 *${store.name.toUpperCase()}*\n`;
  msg += `📍 ${store.address}, ${store.city}\n`;
  msg += `📞 +91 ${cleanPhone} | GSTIN: ${store.gstin}\n`;
  msg += `------------------------------------\n`;
  msg += `*Bill No:* ${tx.invoiceNumber} | *Date:* ${tx.timestamp}\n`;
  msg += `*Customer:* ${tx.customerName || 'Cash Counter Customer'} (${tx.customerPhone || 'Walk-in'})\n`;
  msg += `------------------------------------\n`;
  msg += `*ITEMS PURCHASED:*\n`;

  tx.items.forEach((item, idx) => {
    msg += `${idx + 1}. ${item.name} (${item.unit})\n`;
    msg += `   ${item.quantity} x ₹${item.mrp}`;
    if (item.discountPercent > 0) {
      msg += ` (-${item.discountPercent}%)`;
    }
    msg += ` = *₹${item.lineTotal}*\n`;
  });

  msg += `------------------------------------\n`;
  msg += `Subtotal: ₹${tx.subtotal}\n`;
  if (tx.discountTotal > 0) {
    msg += `Discount Saved: -₹${tx.discountTotal}\n`;
  }
  msg += `*NET AMOUNT: ₹${tx.netTotal}*\n`;

  if (tx.paymentMode === 'CASH') {
    msg += `Payment Mode: *CASH (Paid)* 💵\n`;
  } else if (tx.paymentMode === 'UPI') {
    msg += `Payment Mode: *UPI Transfer (Paid)* 📲\n`;
  } else {
    msg += `Payment Mode: *UDHAR / KHATA (Credit)* 📒\n`;
    msg += `Previous Balance: ₹${tx.previousKhata}\n`;
    msg += `*Total Khata Outstanding: ₹${tx.newKhataBalance}*\n`;
  }

  msg += `------------------------------------\n`;
  msg += `📍 Store Location: ${store.mapsUrl}\n`;
  msg += `🙏 Thank you for shopping with us! Phir aaiyega!`;

  return msg;
}

/**
 * Generate courteous WhatsApp reminder for outstanding Khata
 */
export function generateKhataReminderMessage(
  customer: Customer,
  store: StoreProfile
): string {
  let msg = `Namaste ${customer.name} ji! 🙏\n\n`;
  msg += `This is a friendly greeting and account update from *${store.name}*.\n\n`;
  msg += `Your current outstanding Khata balance is *₹${customer.khataBalance}*.\n`;
  if (customer.lastPurchaseDate) {
    msg += `Last transaction recorded on: ${customer.lastPurchaseDate}\n\n`;
  }
  msg += `You can easily settle this amount:\n`;
  msg += `1️⃣ Via UPI: *${store.upiId}*\n`;
  msg += `2️⃣ Or cash settlement during your next neighborhood visit.\n\n`;
  msg += `Thank you for your continued patronage! Dhanyawad.`;
  return msg;
}

// -------------------------------------------------------------
// MONTH & YEAR CATEGORIZATION HELPERS
// -------------------------------------------------------------

export interface MonthOption {
  value: string; // 'ALL' or '01' to '12'
  label: string;
  short: string;
}

export const MONTH_OPTIONS: MonthOption[] = [
  { value: 'ALL', label: 'All Months', short: 'All' },
  { value: '01', label: 'January', short: 'Jan' },
  { value: '02', label: 'February', short: 'Feb' },
  { value: '03', label: 'March', short: 'Mar' },
  { value: '04', label: 'April', short: 'Apr' },
  { value: '05', label: 'May', short: 'May' },
  { value: '06', label: 'June', short: 'Jun' },
  { value: '07', label: 'July', short: 'Jul' },
  { value: '08', label: 'August', short: 'Aug' },
  { value: '09', label: 'September', short: 'Sep' },
  { value: '10', label: 'October', short: 'Oct' },
  { value: '11', label: 'November', short: 'Nov' },
  { value: '12', label: 'December', short: 'Dec' },
];

export const YEAR_OPTIONS: number[] = [2025, 2026, 2027, 2028];

export function getMonthShortName(monthValue: string): string {
  const match = MONTH_OPTIONS.find((m) => m.value === monthValue);
  return match ? match.short : 'Nov';
}

export function getMonthLabel(monthValue: string): string {
  const match = MONTH_OPTIONS.find((m) => m.value === monthValue);
  return match ? match.label : 'November';
}

export function getPeriodLabel(monthValue: string, year: number): string {
  if (monthValue === 'ALL') {
    return `Full Year ${year}`;
  }
  return `${getMonthLabel(monthValue)} ${year}`;
}

export function matchesTransactionPeriod(
  txTimestamp: string,
  monthValue: string,
  year: number
): boolean {
  if (!txTimestamp) return false;
  const yearStr = year.toString();
  if (!txTimestamp.includes(yearStr)) return false;

  if (monthValue === 'ALL') return true;

  const shortName = getMonthShortName(monthValue);
  return txTimestamp.includes(shortName);
}

export function matchesExpiryPeriod(
  expiryDateStr: string,
  monthValue: string,
  year: number
): boolean {
  if (!expiryDateStr) return false;
  // format: YYYY-MM-DD
  const parts = expiryDateStr.split('-');
  if (parts.length < 2) return false;

  const expYear = parseInt(parts[0], 10);
  const expMonth = parts[1];

  if (expYear !== year) return false;
  if (monthValue === 'ALL') return true;

  return expMonth === monthValue;
}

export function getMonthlyBenchmark(
  store: StoreProfile,
  monthValue: string,
  year: number
): {
  monthlyRevenue: number;
  baselineRevenue: number;
  totalInvoices: number;
  baselineInvoices: number;
  multiplier: number;
  growthTag: string;
} {
  // If ALL months for the year
  if (monthValue === 'ALL') {
    const rev = store.monthlyRevenue * 10;
    const inv = store.totalInvoices * 10;
    return {
      monthlyRevenue: rev,
      baselineRevenue: rev,
      totalInvoices: inv,
      baselineInvoices: inv,
      multiplier: 1.5,
      growthTag: '+18.2% Annualized Growth',
    };
  }

  // Base multiplier per month to give authentic variation
  const multipliers: Record<string, { rev: number; inv: number; tag: string }> = {
    '01': { rev: 0.88, inv: 0.90, tag: '+7.4% MoM' },
    '02': { rev: 0.85, inv: 0.86, tag: '+6.1% MoM' },
    '03': { rev: 0.92, inv: 0.92, tag: '+11.2% MoM (Holi Festival)' },
    '04': { rev: 0.90, inv: 0.91, tag: '+8.3% MoM' },
    '05': { rev: 0.94, inv: 0.95, tag: '+9.7% MoM' },
    '06': { rev: 0.91, inv: 0.92, tag: '+7.9% MoM' },
    '07': { rev: 0.93, inv: 0.94, tag: '+8.5% MoM' },
    '08': { rev: 0.96, inv: 0.96, tag: '+12.4% MoM (Raksha Bandhan)' },
    '09': { rev: 0.94, inv: 0.95, tag: '+10.8% MoM' },
    '10': { rev: 1.15, inv: 1.18, tag: '+24.6% MoM (Diwali Festival Peak)' },
    '11': { rev: 1.00, inv: 1.00, tag: '+14.2% MoM (Wedding Season)' },
    '12': { rev: 1.08, inv: 1.06, tag: '+16.5% MoM (Year-End Rush)' },
  };

  const factor = multipliers[monthValue] || { rev: 1.0, inv: 1.0, tag: '+10.0% MoM' };
  const rev = Math.round(store.monthlyRevenue * factor.rev);
  const inv = Math.round(store.totalInvoices * factor.inv);
  return {
    monthlyRevenue: rev,
    baselineRevenue: rev,
    totalInvoices: inv,
    baselineInvoices: inv,
    multiplier: factor.rev,
    growthTag: factor.tag,
  };
}

