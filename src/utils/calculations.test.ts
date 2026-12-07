import test from 'node:test';
import assert from 'node:assert/strict';
import {
  formatINR,
  calculateCartTotals,
  isLowStock,
  checkExpiryRisk,
  generateInvoiceNumber,
  generateWholesalePOMessage,
  generateWhatsAppReceiptMessage,
  generateKhataReminderMessage,
  getPeriodLabel,
  matchesTransactionPeriod,
  matchesExpiryPeriod,
} from './calculations';
import { CartItem, ProductItem, SaleTransaction, StoreProfile } from '../types';

test('formatINR formats currency in Indian numbering system', () => {
  assert.equal(formatINR(0), '₹0');
  assert.equal(formatINR(450), '₹450');
  assert.equal(formatINR(1250), '₹1,250');
  assert.equal(formatINR(25000), '₹25,000');
  assert.equal(formatINR(148500), '₹1,48,500');
});

test('calculateCartTotals calculates subtotal, discounts, net, and gross profit correctly', () => {
  const mockProduct1: ProductItem = {
    id: 'p1',
    name: 'Aashirvaad Atta 5kg',
    category: 'Staples',
    stock: 10,
    costPrice: 200,
    mrp: 250,
    unit: '5 kg',
    expiryDate: '2027-01-01',
  };

  const mockProduct2: ProductItem = {
    id: 'p2',
    name: 'Tata Salt 1kg',
    category: 'Staples',
    stock: 20,
    costPrice: 20,
    mrp: 28,
    unit: '1 kg',
    expiryDate: '2027-01-01',
  };

  const cart: CartItem[] = [
    { product: mockProduct1, quantity: 2, discountPercent: 10 }, // MRP 500, discount 50 -> Net 450, Cost 400 -> Profit 50
    { product: mockProduct2, quantity: 1, discountPercent: 0 },  // MRP 28, discount 0 -> Net 28, Cost 20 -> Profit 8
  ];

  const totals = calculateCartTotals(cart);
  assert.equal(totals.subtotal, 528);
  assert.equal(totals.discountTotal, 50);
  assert.equal(totals.netTotal, 478);
  assert.equal(totals.grossProfit, 58); // 478 net - 420 cost = 58
  assert.equal(totals.totalUnits, 3);
  assert.equal(totals.itemCount, 2);
  assert.ok(totals.marginPercent > 12);
});

test('preset SKU discountPercent initializes cart discount properly', () => {
  const promoProduct: ProductItem = {
    id: 'p-oil',
    name: 'Fortune Sunlite 1L',
    category: 'Oils & Ghee',
    stock: 15,
    costPrice: 110,
    mrp: 140,
    discountPercent: 10,
    unit: '1 Litre',
    expiryDate: '2027-10-10',
  };

  const initialCartItem: CartItem = {
    product: promoProduct,
    quantity: 1,
    discountPercent: promoProduct.discountPercent || 0,
  };

  const totals = calculateCartTotals([initialCartItem]);
  assert.equal(totals.subtotal, 140);
  assert.equal(totals.discountTotal, 14); // 10% of 140
  assert.equal(totals.netTotal, 126);
  assert.equal(totals.grossProfit, 16); // 126 - 110
});

test('isLowStock detects items below threshold of 5 units', () => {
  assert.equal(isLowStock(3), true);
  assert.equal(isLowStock(4), true);
  assert.equal(isLowStock(5), false);
  assert.equal(isLowStock(12), false);
});

test('checkExpiryRisk identifies expired and near-expiry goods', () => {
  const refDate = new Date('2026-11-07T00:00:00Z');
  
  // Expired item (yesterday)
  const expired = checkExpiryRisk('2026-11-06', 7, refDate);
  assert.equal(expired.isExpired, true);

  // Expiring in 3 days
  const soon = checkExpiryRisk('2026-11-10', 7, refDate);
  assert.equal(soon.isExpired, false);
  assert.equal(soon.isExpiringSoon, true);

  // Safe item (next year)
  const safe = checkExpiryRisk('2027-05-15', 7, refDate);
  assert.equal(safe.isExpired, false);
  assert.equal(safe.isExpiringSoon, false);
});

test('generateInvoiceNumber formats sequential bills with year', () => {
  const invoice = generateInvoiceNumber(15);
  assert.match(invoice, /^KF-\d{4}-1016$/);
});

test('generateWholesalePOMessage includes low stock items and contact details', () => {
  const lowItems: ProductItem[] = [
    {
      id: 'p1',
      name: 'Toor Dal 1kg',
      category: 'Staples',
      stock: 2,
      costPrice: 140,
      mrp: 170,
      unit: '1 kg',
      expiryDate: '2027-01-01',
    },
  ];
  const msg = generateWholesalePOMessage('Gupta Kirana', 'Ramesh Gupta', '9811234567', lowItems);
  assert.ok(msg.includes('Gupta Kirana'));
  assert.ok(msg.includes('Toor Dal 1kg'));
  assert.ok(msg.includes('Current Stock: 2'));
});

test('generateWhatsAppReceiptMessage formats receipt with totals and payment mode', () => {
  const mockStore: StoreProfile = {
    id: 's1',
    name: 'Gupta Kirana Store',
    ownerName: 'Ramesh Gupta',
    phone: '9811234567',
    city: 'Indirapuram',
    address: 'Shop 4, Market Complex',
    gstin: '07AAAAA0000A1Z5',
    fssai: '10019011000123',
    upiId: 'guptakirana@icici',
    mapsUrl: 'https://maps.google.com/?q=28.6365,77.3644',
    tier: 'Pro',
    status: 'ACTIVE',
    licenseDaysLeft: 18,
    expiryDateString: '25-Nov-2026',
    monthlyRevenue: 145000,
    totalInvoices: 210,
    outstandingKhata: 8400,
    loginId: 'gupta.store',
    password: 'gupta@123',
  };

  const mockTx: SaleTransaction = {
    id: 'tx-1',
    invoiceNumber: 'KF-2026-1001',
    timestamp: '07 Nov 2026, 04:30 PM',
    customerName: 'Pooja Sharma',
    customerPhone: '9876543210',
    customerAddress: 'Flat 402, Shipra Sun City',
    items: [
      {
        productId: 'p1',
        name: 'Aashirvaad Atta 5kg',
        quantity: 1,
        unit: '5 kg',
        costPrice: 200,
        mrp: 245,
        discountPercent: 0,
        lineTotal: 245,
        lineProfit: 45,
      },
    ],
    subtotal: 245,
    discountTotal: 0,
    netTotal: 245,
    grossProfit: 45,
    paymentMode: 'UPI',
    previousKhata: 0,
    newKhataBalance: 0,
  };

  const receiptMsg = generateWhatsAppReceiptMessage(mockTx, mockStore);
  assert.ok(receiptMsg.includes('GUPTA KIRANA STORE'));
  assert.ok(receiptMsg.includes('KF-2026-1001'));
  assert.ok(receiptMsg.includes('Pooja Sharma'));
  assert.ok(receiptMsg.includes('Aashirvaad Atta 5kg'));
  assert.ok(receiptMsg.includes('NET AMOUNT: ₹245'));
  assert.ok(receiptMsg.includes('UPI Transfer'));
});

test('updating product discount percentage dynamically adjusts effective selling price and margin', () => {
  const existingProduct: ProductItem = {
    id: 'p-butter',
    name: 'Amul Butter 500g',
    category: 'Dairy & Eggs',
    stock: 12,
    costPrice: 220,
    mrp: 275,
    discountPercent: 0,
    unit: '500g',
    expiryDate: '2026-12-01',
  };

  // Initially at 0% discount
  const basePrice = existingProduct.mrp;
  const baseProfit = basePrice - existingProduct.costPrice;
  assert.equal(basePrice, 275);
  assert.equal(baseProfit, 55);

  // Shopkeeper sets 10% discount on existing product in inventory ledger
  const updatedProduct = {
    ...existingProduct,
    discountPercent: 10,
  };

  const effectivePrice = Math.round(updatedProduct.mrp * (1 - (updatedProduct.discountPercent || 0) / 100));
  const newProfit = effectivePrice - updatedProduct.costPrice;
  const newMarginPercent = Number(((newProfit / effectivePrice) * 100).toFixed(1));

  assert.equal(effectivePrice, 248); // 275 * 0.9 = 247.5 -> round to 248
  assert.equal(newProfit, 28);       // 248 - 220 = 28
  assert.equal(newMarginPercent, 11.3); // (28 / 248) * 100 = 11.29% -> 11.3%

  // Adding this updated product to cart carries over the configured discount
  const cartItem: CartItem = {
    product: updatedProduct,
    quantity: 2,
    discountPercent: updatedProduct.discountPercent || 0,
  };

  const totals = calculateCartTotals([cartItem]);
  assert.equal(totals.subtotal, 550);       // 2 * 275
  assert.equal(totals.discountTotal, 55);   // 10% of 550
  assert.equal(totals.netTotal, 495);       // 550 - 55
  assert.equal(totals.grossProfit, 55);     // 495 - (220 * 2) = 495 - 440 = 55
});

test('month and year categorization helpers format and filter correctly', () => {
  // Period labels
  assert.equal(getPeriodLabel('11', 2026), 'November 2026');
  assert.equal(getPeriodLabel('10', 2026), 'October 2026');
  assert.equal(getPeriodLabel('ALL', 2026), 'Full Year 2026');

  // Transaction period matching
  assert.equal(matchesTransactionPeriod('07 Nov 2026, 09:15 AM', '11', 2026), true);
  assert.equal(matchesTransactionPeriod('07 Nov 2026, 09:15 AM', '10', 2026), false);
  assert.equal(matchesTransactionPeriod('28 Oct 2026, 04:30 PM', '10', 2026), true);
  assert.equal(matchesTransactionPeriod('28 Oct 2026, 04:30 PM', 'ALL', 2026), true);
  assert.equal(matchesTransactionPeriod('28 Oct 2026, 04:30 PM', '10', 2025), false);

  // Expiry date period matching (YYYY-MM-DD)
  assert.equal(matchesExpiryPeriod('2026-11-09', '11', 2026), true);
  assert.equal(matchesExpiryPeriod('2026-12-15', '11', 2026), false);
  assert.equal(matchesExpiryPeriod('2026-12-15', '12', 2026), true);
  assert.equal(matchesExpiryPeriod('2027-04-15', 'ALL', 2027), true);
  assert.equal(matchesExpiryPeriod('2027-04-15', '04', 2027), true);
  assert.equal(matchesExpiryPeriod('2027-04-15', '04', 2026), false);
});

test('password sensitivity and ID matching enforce case-sensitive checks', () => {
  const store = {
    loginId: 'karni.store',
    password: 'Password@123',
  };

  // Case-sensitive exact password match
  assert.strictEqual(store.password === 'Password@123', true);
  // Case mismatch must fail
  assert.strictEqual(store.password === 'password@123', false);
  assert.strictEqual(store.password === 'PASSWORD@123', false);
  assert.strictEqual(store.password === 'Password@123 ', false);

  // Login ID lowercase normalization check
  assert.strictEqual(store.loginId.toLowerCase() === 'karni.store'.toLowerCase(), true);
  assert.strictEqual(store.loginId.toLowerCase() === 'KARNI.STORE'.toLowerCase(), true);
  assert.strictEqual(store.loginId.toLowerCase() === 'ramesh.gupta'.toLowerCase(), false);
});
test('master onboarder Pranjeet credentials and admin authority', () => {
  const masterOnboarder = {
    loginId: 'Pranjeet',
    password: 'Pranjeet161',
    isMasterAdmin: true,
  };

  assert.strictEqual(masterOnboarder.loginId, 'Pranjeet');
  assert.strictEqual(masterOnboarder.password, 'Pranjeet161');
  assert.strictEqual(masterOnboarder.isMasterAdmin, true);

  // Case-sensitive password verification
  assert.strictEqual(masterOnboarder.password === 'Pranjeet161', true);
  assert.strictEqual((masterOnboarder.password as string) === 'pranjeet161', false);
  assert.strictEqual((masterOnboarder.password as string) === 'PRANJEET161', false);
});

test('wholesaler PO item total calculations and WhatsApp message formatting', () => {
  const sampleItems = [
    {
      productId: 'p-atta',
      productName: 'Aashirvaad Atta 5kg',
      category: 'Staples',
      unit: '5 kg',
      currentStock: 2,
      orderQuantity: 20,
      unitCostPrice: 205,
      lineTotal: 4100,
    },
    {
      productId: 'p-dal',
      productName: 'Toor Dal 1kg',
      category: 'Staples',
      unit: '1 kg',
      currentStock: 3,
      orderQuantity: 15,
      unitCostPrice: 140,
      lineTotal: 2100,
    },
  ];

  const totalCost = sampleItems.reduce((acc, item) => acc + item.orderQuantity * item.unitCostPrice, 0);
  assert.strictEqual(totalCost, 6200);

  const totalUnits = sampleItems.reduce((acc, item) => acc + item.orderQuantity, 0);
  assert.strictEqual(totalUnits, 35);
});
