import React, { useState, useMemo } from 'react';
import { 
  PersonaRole, 
  StoreProfile, 
  ProductItem, 
  CartItem, 
  Customer, 
  SaleTransaction,
  OnboarderProfile,
  AuthSession,
  ShopkeeperTab,
  WholesalerProfile,
  WholesalerPO
} from './types';
import { 
  INITIAL_STORES, 
  INITIAL_ONBOARDER_STORES, 
  INITIAL_ONBOARDERS, 
  INITIAL_PRODUCTS, 
  INITIAL_CUSTOMERS, 
  INITIAL_TRANSACTIONS,
  INITIAL_WHOLESALERS,
  INITIAL_WHOLESALER_POS
} from './data/initialData';
import { Header } from './components/Header';
import { ExpiredLockScreen } from './components/ExpiredLockScreen';
import { POSBillingTab } from './components/POSBillingTab';
import { InventoryTab } from './components/InventoryTab';
import { AnalyticsTab } from './components/AnalyticsTab';
import { TransactionsTab } from './components/TransactionsTab';
import { WholesalerOrdersTab } from './components/WholesalerOrdersTab';
import { OnboarderConsole } from './components/OnboarderConsole';
import { LoginModal } from './components/LoginModal';
import { isAppUnlocked } from './utils/auth';
import { 
  ThermalReceiptModal, 
  WholesalerPOModal, 
  AddItemModal, 
  OnboardStoreModal, 
  OnboardOnboarderModal,
  SettleKhataModal 
} from './components/Modals';

const DEFAULT_FALLBACK_STORE: StoreProfile = {
  id: 'store-pending',
  loginId: 'retailer',
  password: 'Password123',
  name: 'Kirana Retail Store',
  ownerName: 'Shopkeeper',
  phone: '9876543210',
  city: 'New Delhi',
  address: 'Commercial Market',
  gstin: '',
  fssai: '',
  upiId: 'retailer@okaxis',
  mapsUrl: '',
  tier: 'Starter',
  status: 'ACTIVE',
  licenseDaysLeft: 30,
  expiryDateString: '30 Dec 2026',
  monthlyRevenue: 0,
  totalInvoices: 0,
  outstandingKhata: 0,
};

export default function App() {
  // 1. Authentication & Session State - Password sensitive and starts locked
  const [authSession, setAuthSession] = useState<AuthSession | null>(null);
  const [isLoginModalOpen, setIsLoginModalOpen] = useState(true);
  const [loginModalDefaultTab, setLoginModalDefaultTab] = useState<'SHOPKEEPER' | 'ADMIN'>('ADMIN');

  // Active persona / selected store
  const [currentPersona, setCurrentPersona] = useState<PersonaRole>('master-pranjeet');
  const [activeTab, setActiveTab] = useState<ShopkeeperTab>('pos');
  
  // Data stores
  const [stores, setStores] = useState<StoreProfile[]>(INITIAL_ONBOARDER_STORES);
  const [onboarders, setOnboarders] = useState<OnboarderProfile[]>(INITIAL_ONBOARDERS);
  const [products, setProducts] = useState<ProductItem[]>(INITIAL_PRODUCTS);
  const [customers, setCustomers] = useState<Customer[]>(INITIAL_CUSTOMERS);
  const [transactions, setTransactions] = useState<SaleTransaction[]>(INITIAL_TRANSACTIONS);
  const [wholesalers, setWholesalers] = useState<WholesalerProfile[]>(INITIAL_WHOLESALERS);
  const [wholesalerPOs, setWholesalerPOs] = useState<WholesalerPO[]>(INITIAL_WHOLESALER_POS);
  const [cart, setCart] = useState<CartItem[]>([]);

  // Modals state
  const [isReceiptOpen, setIsReceiptOpen] = useState(false);
  const [activeReceiptTx, setActiveReceiptTx] = useState<SaleTransaction | null>(null);

  const [isPOOpen, setIsPOOpen] = useState(false);
  const [isAddItemOpen, setIsAddItemOpen] = useState(false);
  const [isOnboardStoreOpen, setIsOnboardStoreOpen] = useState(false);
  const [isOnboardAgentOpen, setIsOnboardAgentOpen] = useState(false);
  
  const [isSettleOpen, setIsSettleOpen] = useState(false);
  const [settleCustomer, setSettleCustomer] = useState<Customer | null>(null);

  const [onboardNotification, setOnboardNotification] = useState<string | null>(null);

  // Month & Year accounting period state for Tab 1, 2, 3, 4, and 5
  const [selectedMonth, setSelectedMonth] = useState<string>('11'); // '11' for November
  const [selectedYear, setSelectedYear] = useState<number>(2026);

  // Check if viewing the Master Onboarder / Admin Console:
  // ONLY true when authenticated as ADMIN and NOT currently in an admin override view of a shop
  const isOnboarderAdmin = useMemo(() => {
    if (!authSession) return false;
    if (authSession.role !== 'ADMIN') return false;
    return !authSession.isAdminOverride;
  }, [authSession]);

  // Active Store resolution:
  // - If logged in as SHOPKEEPER: strictly resolve to their authenticated store ONLY.
  // - If logged in as ADMIN in override mode: resolve to the store selected by admin.
  const activeStore = useMemo(() => {
    if (authSession?.role === 'SHOPKEEPER') {
      const shopStore = stores.find(
        (s) => s.id === authSession.profileId || s.loginId.toLowerCase() === authSession.loginId.toLowerCase()
      );
      if (shopStore) return shopStore;
      return stores[0] || DEFAULT_FALLBACK_STORE;
    }

    // When Admin is in override view or browsing
    const foundById = stores.find((s) => s.id === currentPersona);
    if (foundById) return foundById;
    
    return stores[0] || DEFAULT_FALLBACK_STORE;
  }, [authSession, currentPersona, stores]);

  // Low stock items for PO
  const lowStockProducts = useMemo(() => {
    return products.filter((p) => p.stock < 5);
  }, [products]);

  // -------------------------------------------------------------
  // AUTHENTICATION & SWITCHING HANDLERS
  // -------------------------------------------------------------

  const handleLoginSuccess = (newSession: AuthSession) => {
    setAuthSession(newSession);
    setIsLoginModalOpen(false);

    if (newSession.role === 'SHOPKEEPER') {
      // Find the store
      const matchingStore = stores.find(
        (s) => s.id === newSession.profileId || s.loginId.toLowerCase() === newSession.loginId.toLowerCase()
      );
      const targetId = matchingStore ? matchingStore.id : newSession.profileId;
      setCurrentPersona(targetId as PersonaRole);
      setOnboardNotification(`🔓 Welcome ${newSession.displayName}! You are logged into ${newSession.businessName}.`);
    } else {
      // Admin login
      setCurrentPersona(newSession.profileId as PersonaRole);
      setOnboardNotification(`👑 Welcome Master Admin ${newSession.displayName}! Platform Management Console unlocked.`);
    }

    setTimeout(() => {
      setOnboardNotification(null);
    }, 5000);
  };

  const handleLogout = () => {
    setAuthSession(null);
    setLoginModalDefaultTab('SHOPKEEPER');
    setIsLoginModalOpen(true);
  };

  const handleOpenLoginModal = (tab: 'SHOPKEEPER' | 'ADMIN' = 'SHOPKEEPER') => {
    setLoginModalDefaultTab(tab);
    setIsLoginModalOpen(true);
  };

  // Admin "Switch to POS" on a specific store
  const handleImpersonateStore = (targetPersona: string) => {
    if (!authSession || authSession.role !== 'ADMIN') return;

    const matchedStore = stores.find(
      (s) => s.id === targetPersona || 
             (targetPersona === 'RAMESH_ACTIVE' && s.id === 'store-ramesh-01') ||
             (targetPersona === 'SURESH_EXPIRED' && s.id === 'store-suresh-02')
    );

    const storeIdToUse = matchedStore ? matchedStore.id : targetPersona;

    setCurrentPersona(storeIdToUse as PersonaRole);
    setAuthSession({
      ...authSession,
      isAdminOverride: true,
      adminName: authSession.displayName,
    });

    setOnboardNotification(`⚡ Switched to ${matchedStore?.name || targetPersona} POS in Admin Super-Access Mode.`);
    setTimeout(() => setOnboardNotification(null), 4000);
  };

  // Exit Admin Super-Access and return to Admin Console
  const handleExitAdminOverride = () => {
    if (authSession && authSession.role === 'ADMIN') {
      setAuthSession({
        ...authSession,
        isAdminOverride: false,
      });
      setCurrentPersona(authSession.profileId as PersonaRole);
      setOnboardNotification('↩ Returned to Master Admin Console.');
      setTimeout(() => setOnboardNotification(null), 3000);
    }
  };

  // -------------------------------------------------------------
  // BUSINESS OPERATIONS HANDLERS
  // -------------------------------------------------------------
  
  // Complete sale: decrements inventory, records sale, updates Khata, opens thermal slip
  const handleCompleteSale = (tx: SaleTransaction) => {
    // 1. Decrement inventory
    setProducts((prev) =>
      prev.map((prod) => {
        const cartMatch = tx.items.find((i) => i.productId === prod.id);
        if (cartMatch) {
          return {
            ...prod,
            stock: Math.max(0, prod.stock - cartMatch.quantity),
          };
        }
        return prod;
      })
    );

    // 2. Add transaction to log
    setTransactions((prev) => [tx, ...prev]);

    // 3. Update customer Khata if Credit/Udhar
    if (tx.paymentMode === 'UDHAR' && tx.customerPhone) {
      setCustomers((prev) => {
        const existingIdx = prev.findIndex((c) => c.phone === tx.customerPhone);
        if (existingIdx > -1) {
          const updated = [...prev];
          updated[existingIdx] = {
            ...updated[existingIdx],
            khataBalance: updated[existingIdx].khataBalance + tx.netTotal,
            lastPurchaseDate: tx.timestamp.split(',')[0],
          };
          return updated;
        } else {
          return [
            ...prev,
            {
              id: `cust-${Date.now()}`,
              name: tx.customerName,
              phone: tx.customerPhone,
              address: tx.customerAddress,
              khataBalance: tx.netTotal,
              lastPurchaseDate: tx.timestamp.split(',')[0],
            },
          ];
        }
      });
    }

    // 4. Update store KPIs
    setStores((prev) =>
      prev.map((s) => {
        if (s.id === activeStore.id) {
          return {
            ...s,
            monthlyRevenue: s.monthlyRevenue + tx.netTotal,
            totalInvoices: s.totalInvoices + 1,
            outstandingKhata:
              tx.paymentMode === 'UDHAR'
                ? s.outstandingKhata + tx.netTotal
                : s.outstandingKhata,
          };
        }
        return s;
      })
    );

    // 5. Clear active cart and open receipt
    setCart([]);
    setActiveReceiptTx(tx);
    setIsReceiptOpen(true);
  };

  // Restock or adjust inventory SKU (handles +1, +5, +10 or -1 damaged)
  const handleRestock = (productId: string, quantity: number) => {
    setProducts((prev) =>
      prev.map((prod) =>
        prod.id === productId ? { ...prod, stock: Math.max(0, prod.stock + quantity) } : prod
      )
    );
  };

  // Add new inventory SKU
  const handleAddProduct = (newProd: Omit<ProductItem, 'id'>) => {
    const product: ProductItem = {
      ...newProd,
      id: `prod-${Date.now().toString(36)}`,
    };
    setProducts((prev) => [product, ...prev]);
  };

  // Update discount percentage for an existing inventory SKU
  const handleUpdateProductDiscount = (productId: string, discountPercent: number) => {
    const bounded = Math.max(0, Math.min(100, isNaN(discountPercent) ? 0 : discountPercent));
    setProducts((prev) =>
      prev.map((prod) =>
        prod.id === productId ? { ...prod, discountPercent: bounded } : prod
      )
    );
  };

  // Delete inventory SKU
  const handleDeleteProduct = (productId: string) => {
    if (window.confirm('Are you sure you want to remove this SKU from inventory?')) {
      setProducts((prev) => prev.filter((p) => p.id !== productId));
    }
  };

  // Settle Khata debt
  const handleSettleKhata = (customerId: string, amountPaid: number) => {
    setCustomers((prev) =>
      prev.map((c) =>
        c.id === customerId
          ? { ...c, khataBalance: Math.max(0, c.khataBalance - amountPaid) }
          : c
      )
    );

    setStores((prev) =>
      prev.map((s) =>
        s.id === activeStore.id
          ? { ...s, outstandingKhata: Math.max(0, s.outstandingKhata - amountPaid) }
          : s
      )
    );
  };

  // Renew store license (used by Onboarder Vikram or simulate button)
  const handleRenewStore = (storeId: string, additionalDays: number) => {
    setStores((prev) =>
      prev.map((s) => {
        if (s.id === storeId) {
          const newDays = s.licenseDaysLeft + additionalDays;
          const futureDate = new Date();
          futureDate.setDate(futureDate.getDate() + newDays);
          const expiryDateString = futureDate.toLocaleDateString('en-IN', {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
          });

          return {
            ...s,
            status: 'ACTIVE',
            licenseDaysLeft: newDays,
            expiryDateString,
          };
        }
        return s;
      })
    );
    setOnboardNotification(`✅ Extended license for store by +${additionalDays} days.`);
    setTimeout(() => setOnboardNotification(null), 3000);
  };

  // Onboard new store (e.g. Karni Store) with required loginId and password
  const handleOnboardStore = (newStore: StoreProfile) => {
    setStores((prev) => [newStore, ...prev]);

    if (authSession?.role === 'ADMIN') {
      setOnboardNotification(`🎉 Store "${newStore.name}" (${newStore.ownerName}) onboarded! ID: ${newStore.loginId} · Password saved and visible in Admin Console.`);
    } else {
      // If logged in as shopkeeper or guest, switch to the newly created store
      setAuthSession({
        role: 'SHOPKEEPER',
        profileId: newStore.id,
        loginId: newStore.loginId,
        displayName: newStore.ownerName,
        businessName: newStore.name,
      });
      setCurrentPersona(newStore.id as PersonaRole);
      setOnboardNotification(`🎉 Store "${newStore.name}" onboarded & logged in! ID: ${newStore.loginId}`);
    }

    setTimeout(() => {
      setOnboardNotification(null);
    }, 6000);
  };

  // Onboard new regional partner / agent with ID and password
  const handleOnboardOnboarder = (newAgent: OnboarderProfile) => {
    setOnboarders((prev) => [newAgent, ...prev]);
    setOnboardNotification(`🎉 Regional Partner "${newAgent.name}" (${newAgent.zone}) onboarded! ID: ${newAgent.loginId}`);
    setTimeout(() => {
      setOnboardNotification(null);
    }, 6000);
  };

  // Update a store's merchant UPI VPA
  const handleUpdateStoreUPI = (storeId: string, newUpiId: string) => {
    setStores((prev) =>
      prev.map((s) => (s.id === storeId ? { ...s, upiId: newUpiId.trim() } : s))
    );
    setOnboardNotification(`✅ Merchant UPI VPA updated to "${newUpiId.trim()}"`);
    setTimeout(() => setOnboardNotification(null), 4000);
  };

  // Update a store's custom QR standee image
  const handleUpdateStoreQRImage = (storeId: string, imageUrl: string | null) => {
    setStores((prev) =>
      prev.map((s) => (s.id === storeId ? { ...s, qrImageUrl: imageUrl || undefined } : s))
    );
    setOnboardNotification(
      imageUrl
        ? '✅ Store counter QR image uploaded and saved successfully!'
        : 'ℹ️ Store counter QR image removed.'
    );
    setTimeout(() => setOnboardNotification(null), 4000);
  };

  // Quick simulate renewal for the currently active locked store
  const handleSimulateStoreRenewal = () => {
    handleRenewStore(activeStore.id, 30);
  };

  // Delete store from network (Master Admin only)
  const handleDeleteStore = (storeId: string) => {
    setStores((prev) => prev.filter((s) => s.id !== storeId));
    setOnboardNotification(`🗑️ Store removed from KiranaFlow Pro network.`);
    setTimeout(() => setOnboardNotification(null), 3000);
  };

  // Delete regional partner / onboarder (Master Admin Pranjeet only)
  const handleDeleteOnboarder = (onboarderId: string) => {
    if (onboarderId === 'master-pranjeet') {
      alert('Master Onboarder Pranjeet profile cannot be deleted.');
      return;
    }
    setOnboarders((prev) => prev.filter((o) => o.id !== onboarderId));
    setOnboardNotification(`🗑️ Regional Partner removed from directory.`);
    setTimeout(() => setOnboardNotification(null), 3000);
  };

  // Add new wholesaler profile
  const handleAddWholesaler = (newW: Omit<WholesalerProfile, 'id'>) => {
    const w: WholesalerProfile = {
      ...newW,
      id: `ws-${Date.now().toString(36)}`,
    };
    setWholesalers((prev) => [w, ...prev]);
    setOnboardNotification(`✅ Wholesaler "${w.firmName}" added to directory.`);
    setTimeout(() => setOnboardNotification(null), 4000);
  };

  // Delete wholesaler profile
  const handleDeleteWholesaler = (wholesalerId: string) => {
    setWholesalers((prev) => prev.filter((w) => w.id !== wholesalerId));
    setOnboardNotification(`🗑️ Wholesaler removed from directory.`);
    setTimeout(() => setOnboardNotification(null), 3000);
  };

  // Create new Purchase Order (dispatched via WhatsApp)
  const handleCreatePO = (po: WholesalerPO) => {
    setWholesalerPOs((prev) => [po, ...prev]);
    setOnboardNotification(`📦 PO #${po.poNumber} for ₹${po.totalCost} recorded in monthly archive.`);
    setTimeout(() => setOnboardNotification(null), 5000);
  };

  // Update PO status (e.g. mark delivered)
  const handleUpdatePOStatus = (poId: string, status: WholesalerPO['status']) => {
    setWholesalerPOs((prev) =>
      prev.map((po) => (po.id === poId ? { ...po, status } : po))
    );
  };

  const isCurrentStoreExpired = !isOnboarderAdmin && (activeStore.status === 'EXPIRED' || activeStore.licenseDaysLeft <= 0);

  // Strict Authentication Gate: When unauthenticated, ONLY show the Login Page
  if (!isAppUnlocked(authSession)) {
    return (
      <main className="min-h-screen bg-[#080d1a] text-slate-100 flex items-center justify-center">
        <LoginModal
          isOpen={true}
          stores={stores}
          onboarders={onboarders}
          onLoginSuccess={handleLoginSuccess}
          defaultTab={loginModalDefaultTab}
          isMandatoryLock={true}
        />
      </main>
    );
  }

  return (
    <div className="min-h-screen bg-[#080d1a] text-slate-100 flex flex-col selection:bg-cyan-500 selection:text-black">
      {/* Sticky Header with Store Isolation & Admin Override */}
      <Header
        currentPersona={currentPersona}
        onSelectPersona={setCurrentPersona}
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        activeStore={activeStore}
        stores={stores}
        onboarders={onboarders}
        cartCount={cart.length}
        authSession={authSession}
        onLogout={handleLogout}
        onOpenLoginModal={() => handleOpenLoginModal('SHOPKEEPER')}
        onExitAdminOverride={handleExitAdminOverride}
      />

      {/* Onboard Success Toast Notification */}
      {onboardNotification && (
        <div className="bg-emerald-500/15 border-b border-emerald-500/30 px-4 py-2.5 text-xs text-emerald-300 flex items-center justify-between animate-in fade-in duration-200">
          <div className="max-w-7xl mx-auto w-full flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="font-semibold text-emerald-200">{onboardNotification}</span>
            </div>
            <button
              onClick={() => setOnboardNotification(null)}
              className="text-emerald-400 hover:text-white text-xs underline font-medium ml-4 cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {/* Main Workspace Body */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* VIEW 1: Expired Store Lock Screen (when store license has run out) */}
        {!isOnboarderAdmin && isCurrentStoreExpired && (
          <ExpiredLockScreen
            store={activeStore}
            onOpenLoginModal={() => handleOpenLoginModal('ADMIN')}
            onSimulateRenewal={handleSimulateStoreRenewal}
          />
        )}

        {/* VIEW 2: Regional Master Onboarder Console (Pranjeet or onboarded partners) */}
        {isOnboarderAdmin && (
          <OnboarderConsole
            stores={stores}
            onboarders={onboarders}
            currentPersona={currentPersona}
            onRenewStore={handleRenewStore}
            onOpenOnboardModal={() => setIsOnboardStoreOpen(true)}
            onOpenOnboardAgentModal={() => setIsOnboardAgentOpen(true)}
            onImpersonateStore={handleImpersonateStore}
            onDeleteStore={handleDeleteStore}
            onDeleteOnboarder={handleDeleteOnboarder}
          />
        )}

        {/* VIEW 3: Active Shopkeeper (5 Dashboards) */}
        {!isOnboarderAdmin && !isCurrentStoreExpired && (
          <>
            {activeTab === 'pos' && (
              <POSBillingTab
                products={products}
                customers={customers}
                store={activeStore}
                cart={cart}
                selectedMonth={selectedMonth}
                selectedYear={selectedYear}
                onSelectMonth={setSelectedMonth}
                onSelectYear={setSelectedYear}
                onUpdateCart={setCart}
                onCompleteSale={handleCompleteSale}
                onUpdateStoreUPI={handleUpdateStoreUPI}
                onUpdateStoreQRImage={handleUpdateStoreQRImage}
              />
            )}

            {activeTab === 'inventory' && (
              <InventoryTab
                products={products}
                store={activeStore}
                selectedMonth={selectedMonth}
                selectedYear={selectedYear}
                onSelectMonth={setSelectedMonth}
                onSelectYear={setSelectedYear}
                onOpenAddModal={() => setIsAddItemOpen(true)}
                onOpenPOModal={() => setIsPOOpen(true)}
                onRestock={handleRestock}
                onUpdateDiscount={handleUpdateProductDiscount}
                onDeleteProduct={handleDeleteProduct}
              />
            )}

            {activeTab === 'analytics' && (
              <AnalyticsTab
                transactions={transactions}
                customers={customers}
                store={activeStore}
                products={products}
                selectedMonth={selectedMonth}
                selectedYear={selectedYear}
                onSelectMonth={setSelectedMonth}
                onSelectYear={setSelectedYear}
                onOpenSettleModal={(cust) => {
                  setSettleCustomer(cust);
                  setIsSettleOpen(true);
                }}
                onViewReceipt={(tx) => {
                  setActiveReceiptTx(tx);
                  setIsReceiptOpen(true);
                }}
              />
            )}

            {activeTab === 'transactions' && (
              <TransactionsTab
                transactions={transactions}
                store={activeStore}
                selectedMonth={selectedMonth}
                selectedYear={selectedYear}
                onSelectMonth={setSelectedMonth}
                onSelectYear={setSelectedYear}
                onViewReceipt={(tx) => {
                  setActiveReceiptTx(tx);
                  setIsReceiptOpen(true);
                }}
              />
            )}

            {activeTab === 'orders' && (
              <WholesalerOrdersTab
                products={products}
                store={activeStore}
                wholesalers={wholesalers}
                purchaseOrders={wholesalerPOs}
                selectedMonth={selectedMonth}
                selectedYear={selectedYear}
                onSelectMonth={setSelectedMonth}
                onSelectYear={setSelectedYear}
                onAddWholesaler={handleAddWholesaler}
                onDeleteWholesaler={handleDeleteWholesaler}
                onCreatePO={handleCreatePO}
                onUpdatePOStatus={handleUpdatePOStatus}
              />
            )}
          </>
        )}
      </main>

      {/* ------------------------------------------------------------- */}
      {/* AUTHENTICATION & SECURITY MODAL                                */}
      {/* ------------------------------------------------------------- */}
      <LoginModal
        isOpen={isLoginModalOpen || !authSession}
        onClose={authSession ? () => setIsLoginModalOpen(false) : undefined}
        stores={stores}
        onboarders={onboarders}
        onLoginSuccess={handleLoginSuccess}
        defaultTab={loginModalDefaultTab}
        isMandatoryLock={!authSession}
      />

      {/* ------------------------------------------------------------- */}
      {/* OPERATIONAL MODALS CONTAINER                                   */}
      {/* ------------------------------------------------------------- */}
      
      {/* 1. Thermal Receipt & WhatsApp Modal */}
      <ThermalReceiptModal
        isOpen={isReceiptOpen}
        onClose={() => setIsReceiptOpen(false)}
        transaction={activeReceiptTx}
        store={activeStore}
      />

      {/* 2. Wholesaler Purchase Order Modal */}
      <WholesalerPOModal
        isOpen={isPOOpen}
        onClose={() => setIsPOOpen(false)}
        store={activeStore}
        lowStockItems={lowStockProducts}
      />

      {/* 3. Add SKU Modal */}
      <AddItemModal
        isOpen={isAddItemOpen}
        onClose={() => setIsAddItemOpen(false)}
        onAdd={handleAddProduct}
      />

      {/* 4. Onboard Store Modal (Requires Login ID & Password creation) */}
      <OnboardStoreModal
        isOpen={isOnboardStoreOpen}
        onClose={() => setIsOnboardStoreOpen(false)}
        onOnboard={handleOnboardStore}
      />

      {/* 5. Settle Khata Modal */}
      <SettleKhataModal
        isOpen={isSettleOpen}
        onClose={() => {
          setIsSettleOpen(false);
          setSettleCustomer(null);
        }}
        customer={settleCustomer}
        onSettle={handleSettleKhata}
      />

      {/* 6. Onboard Regional Onboarder / Partner Modal (Requires Login ID & Password) */}
      <OnboardOnboarderModal
        isOpen={isOnboardAgentOpen}
        onClose={() => setIsOnboardAgentOpen(false)}
        onOnboard={handleOnboardOnboarder}
      />
    </div>
  );
}
