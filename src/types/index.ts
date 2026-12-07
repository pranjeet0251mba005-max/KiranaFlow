export type PersonaRole = string;

export type ProductCategory = 
  | 'All'
  | 'Staples'
  | 'Oils & Ghee'
  | 'Dairy & Eggs'
  | 'Packaged Foods'
  | 'Spices & Masala'
  | 'Snacks & Biscuits'
  | 'Hygiene & Cleaning';

export type ShopkeeperTab = 'pos' | 'inventory' | 'analytics' | 'transactions' | 'orders';

export interface ProductItem {
  id: string;
  name: string;
  category: ProductCategory;
  stock: number;
  costPrice: number; // In Rupees (₹)
  mrp: number;       // In Rupees (₹)
  discountPercent?: number; // Store discount % (0 to 100)
  unit: string;      // e.g., '1 kg', '500 ml', '4-Pack'
  expiryDate: string; // YYYY-MM-DD
  barcode?: string;
  imageEmoji?: string;
}

export interface CartItem {
  product: ProductItem;
  quantity: number;
  discountPercent: number; // 0 to 100
}

export type PaymentMode = 'CASH' | 'UDHAR' | 'UPI';

export interface Customer {
  id: string;
  name: string;
  phone: string;
  address: string;
  khataBalance: number;
  lastPurchaseDate?: string;
}

export interface SaleTransaction {
  id: string;
  invoiceNumber: string;
  timestamp: string;
  customerName: string;
  customerPhone: string;
  customerAddress: string;
  items: {
    productId: string;
    name: string;
    quantity: number;
    unit: string;
    costPrice: number;
    mrp: number;
    discountPercent: number;
    lineTotal: number;
    lineProfit: number;
  }[];
  subtotal: number;
  discountTotal: number;
  netTotal: number;
  grossProfit: number;
  paymentMode: PaymentMode;
  previousKhata: number;
  newKhataBalance: number;
}

export interface StoreProfile {
  id: string;
  loginId: string;        // ID used for password-protected login
  password: string;       // Password for shopkeeper login (case-sensitive)
  name: string;
  ownerName: string;
  phone: string;
  city: string;
  address: string;
  gstin: string;
  fssai: string;
  upiId: string;
  mapsUrl: string;
  tier: 'Starter' | 'Pro' | 'Enterprise';
  status: 'ACTIVE' | 'EXPIRED';
  licenseDaysLeft: number;
  expiryDateString: string;
  monthlyRevenue: number;
  totalInvoices: number;
  outstandingKhata: number;
  qrImageUrl?: string;    // Optional custom merchant QR standee / sticker image (dataUrl or URL)
}

export interface OnboarderProfile {
  id: string;
  loginId: string;        // ID used for admin/onboarder login
  password: string;       // Password for admin/onboarder login (case-sensitive)
  name: string;
  phone: string;
  zone: string;           // Territory / cluster, e.g. "India National Operations"
  role: string;           // e.g. "Master Onboarder", "Regional Franchise Partner"
  commissionRate: number; // e.g. 0.25 (for 0.25%)
  storesManagedCount: number;
  joinedDate: string;
  status: 'ACTIVE' | 'INACTIVE';
  isMasterAdmin?: boolean; // Only true for Pranjeet (the master onboarder who can add/delete onboarders)
}

export interface AuthSession {
  role: 'ADMIN' | 'SHOPKEEPER';
  profileId: string;      // store.id or onboarder.id
  loginId: string;
  displayName: string;
  businessName?: string;
  isAdminOverride?: boolean; // When an admin is viewing/managing a shopkeeper's dashboard
  adminName?: string;
}

// -------------------------------------------------------------
// WHOLESALER & PURCHASE ORDER TYPES (Tab 5: Orders)
// -------------------------------------------------------------

export interface WholesalerProfile {
  id: string;
  name: string;             // Contact person (e.g., "Ramesh Aggarwal")
  firmName: string;         // Business/Firm name (e.g., "Aggarwal Mandi Wholesale Traders")
  phone: string;            // Phone / WhatsApp number (10 digits)
  categories: string[];     // Categories supplied (e.g. ["Staples", "Oils & Ghee"])
  address: string;          // Mandi / Market location
  gstin?: string;
  paymentTerms: string;     // e.g., "7 Days Credit", "Cash on Delivery", "Advance UPI"
  notes?: string;
}

export interface WholesalerPOItem {
  productId: string;
  productName: string;
  category: string;
  unit: string;
  currentStock: number;
  orderQuantity: number;
  unitCostPrice: number;
  lineTotal: number;
}

export interface WholesalerPO {
  id: string;
  poNumber: string;         // e.g. "PO-2026-11-001"
  storeId?: string;
  wholesalerId: string;
  wholesalerName: string;
  wholesalerFirm: string;
  wholesalerPhone: string;
  createdAt: string;        // Timestamp e.g. "08 Nov 2026, 05:45 PM"
  month: string;            // '01' to '12' or 'ALL'
  year: number;             // e.g. 2026
  items: WholesalerPOItem[];
  totalCost: number;
  status: 'SENT_WHATSAPP' | 'CONFIRMED' | 'DELIVERED';
  deliveryNote?: string;
}
