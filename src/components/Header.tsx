import React from 'react';
import { 
  Store, 
  Clock, 
  ShoppingCart, 
  Layers, 
  BarChart3, 
  ChevronDown, 
  CheckCircle2, 
  MapPin,
  Building,
  ShieldCheck,
  ShieldAlert,
  Lock,
  LogOut,
  ArrowLeft,
  KeyRound,
  Receipt,
  Truck
} from 'lucide-react';
import { PersonaRole, StoreProfile, OnboarderProfile, AuthSession, ShopkeeperTab } from '../types';

interface HeaderProps {
  currentPersona: PersonaRole;
  onSelectPersona: (persona: PersonaRole) => void;
  activeTab: ShopkeeperTab;
  onSelectTab: (tab: ShopkeeperTab) => void;
  activeStore: StoreProfile;
  stores: StoreProfile[];
  cartCount: number;
  onboarders?: OnboarderProfile[];
  authSession: AuthSession | null;
  onLogout: () => void;
  onOpenLoginModal: () => void;
  onExitAdminOverride?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  currentPersona,
  onSelectPersona,
  activeTab,
  onSelectTab,
  activeStore,
  stores,
  cartCount,
  onboarders = [],
  authSession,
  onLogout,
  onOpenLoginModal,
  onExitAdminOverride,
}) => {
  // Check if current persona is Vikram or any registered onboarder agent
  const matchedOnboarder = onboarders.find((o) => o.id === currentPersona);
  const isOnboarder = Boolean(matchedOnboarder) || currentPersona === 'VIKRAM_ONBOARDER';
  const isShopkeeper = !isOnboarder;
  const isExpired = isShopkeeper && (activeStore.status === 'EXPIRED' || activeStore.licenseDaysLeft <= 0);

  const isAdminSession = authSession?.role === 'ADMIN';
  const isShopkeeperSession = authSession?.role === 'SHOPKEEPER';
  const isAdminOverride = Boolean(authSession?.isAdminOverride);

  return (
    <header className="sticky top-0 z-40 w-full bg-[#0c1322] border-b border-[#1e293b] shadow-md">
      {/* 1. Admin Super-Access Warning Banner (When admin switches into a store's POS) */}
      {isAdminSession && isAdminOverride && (
        <div className="bg-amber-500/20 border-b border-amber-500/40 px-4 py-2 text-xs flex items-center justify-between text-amber-200">
          <div className="max-w-7xl mx-auto w-full flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-amber-400 shrink-0" />
              <span className="font-bold text-amber-300">⚡ Admin Super-Access Mode:</span>
              <span className="hidden sm:inline">
                Viewing <strong>{activeStore.name}</strong> ({activeStore.ownerName}) as Admin <strong>{authSession.displayName}</strong>.
              </span>
            </div>
            <div className="flex items-center gap-3">
              {/* Quick store switch available only to Admins */}
              <div className="hidden md:flex items-center gap-1.5 bg-[#080d1a] px-2 py-0.5 rounded border border-amber-500/40 text-[11px]">
                <span className="text-slate-400">Switch Store:</span>
                <select
                  value={currentPersona}
                  onChange={(e) => onSelectPersona(e.target.value as PersonaRole)}
                  className="bg-transparent text-amber-300 font-semibold focus:outline-none cursor-pointer"
                >
                  {stores.map((s) => (
                    <option key={s.id} value={s.id} className="bg-[#111a2e] text-slate-200">
                      {s.ownerName} ({s.name})
                    </option>
                  ))}
                </select>
              </div>

              {onExitAdminOverride && (
                <button
                  onClick={onExitAdminOverride}
                  className="px-3 py-1 rounded bg-amber-400 hover:bg-amber-300 text-[#080d1a] font-bold text-xs flex items-center gap-1.5 transition-colors cursor-pointer shadow-sm"
                  title="Return to Admin / Onboarder Management Console"
                >
                  <ArrowLeft className="w-3.5 h-3.5 stroke-[2.5]" />
                  <span>Return to Admin Console</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 2. Brand & Header Row */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 gap-4">
          
          {/* Brand Wordmark & Dynamic Store Address (strictly NO store address in Admin section) */}
          <div className="flex items-center gap-3 shrink-0">
            <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-cyan-500 to-emerald-500 flex items-center justify-center shadow-lg shadow-cyan-500/20">
              <Store className="w-5 h-5 text-[#080d1a] stroke-[2.5]" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-base font-bold text-slate-100 tracking-tight">
                  KiranaFlow <span className="text-cyan-400">Pro</span>
                </span>
                <span className="hidden sm:inline-block text-[10px] font-semibold uppercase tracking-wider text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                  {isOnboarder ? 'Admin Portal' : 'Retail OS'}
                </span>
              </div>

              {/* In admin mode: strictly NO store address. In shopkeeper mode: dynamic physical address */}
              {!isOnboarder && activeStore && (
                <div className="text-[11px] text-slate-400 flex items-center gap-1.5">
                  <MapPin className="w-3 h-3 text-slate-500 shrink-0" />
                  <span 
                    className="truncate max-w-[200px] sm:max-w-xs"
                    title={`${activeStore.address}, ${activeStore.city}`}
                  >
                    {activeStore.address ? `${activeStore.address}, ${activeStore.city}` : activeStore.city}
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Right Header Navigation & Credentials Pill */}
          <div className="flex items-center gap-3">
            {/* Status indicator for current store if active */}
            {isShopkeeper && (
              <div className="hidden md:flex items-center gap-2">
                {!isExpired ? (
                  <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-emerald-500/10 border border-emerald-500/25 text-emerald-300 text-xs font-medium">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Active License ({activeStore.licenseDaysLeft}d left)</span>
                  </div>
                ) : (
                  <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs font-medium">
                    <ShieldAlert className="w-3.5 h-3.5 text-rose-400" />
                    <span>Subscription Expired</span>
                  </div>
                )}
              </div>
            )}

            {isOnboarder && (
              <div className="hidden md:flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-cyan-500/10 border border-cyan-500/25 text-cyan-300 text-xs font-medium">
                <Building className="w-3.5 h-3.5 text-cyan-400" />
                <span>
                  {matchedOnboarder ? `${matchedOnboarder.name} (${matchedOnboarder.zone})` : 'Regional Admin: North Hub'}
                </span>
              </div>
            )}

            {/* CASE 1: SHOPKEEPER IS LOGGED IN — STRICT STORE ISOLATION (No other stores visible) */}
            {isShopkeeperSession && (
              <div className="flex items-center gap-2">
                <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#111a2e] border border-emerald-500/30">
                  <div className="w-6 h-6 rounded-md bg-emerald-500/20 text-emerald-400 flex items-center justify-center font-bold text-xs shrink-0">
                    {activeStore.ownerName[0]}
                  </div>
                  <div className="text-left">
                    <div className="text-xs font-semibold text-slate-100 flex items-center gap-1">
                      <span>{activeStore.ownerName}</span>
                      <span className="text-[10px] text-slate-400 hidden sm:inline">({activeStore.name})</span>
                    </div>
                    <div className="text-[10px] text-emerald-400 font-mono">
                      ID: {authSession.loginId}
                    </div>
                  </div>
                </div>

                {/* Logout / Lock Session */}
                <button
                  onClick={onLogout}
                  className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#162238] hover:bg-rose-500/15 hover:border-rose-500/30 hover:text-rose-300 border border-[#1e293b] text-slate-300 text-xs font-medium transition-colors cursor-pointer"
                  title="Lock profile and sign out"
                >
                  <Lock className="w-3.5 h-3.5 text-slate-400" />
                  <span className="hidden sm:inline">Lock / Switch</span>
                </button>
              </div>
            )}

            {/* CASE 2: ADMIN IS LOGGED IN */}
            {isAdminSession && (
              <div className="flex items-center gap-2">
                <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#111a2e] border border-cyan-500/30">
                  <ShieldCheck className="w-4 h-4 text-cyan-400 shrink-0" />
                  <div className="text-left">
                    <div className="text-xs font-semibold text-slate-100 flex items-center gap-1">
                      <span>{authSession.displayName}</span>
                      <span className="text-[10px] text-cyan-400 font-mono">({authSession.loginId})</span>
                    </div>
                    <div className="text-[10px] text-slate-400">
                      {isAdminOverride ? '⚡ Viewing as Admin' : 'Master Platform Admin'}
                    </div>
                  </div>
                </div>

                {/* If multiple onboarders exist, allow switching between Admin/Onboarder accounts */}
                {!isAdminOverride && onboarders.length > 1 && (
                  <div className="relative flex items-center bg-[#111a2e] border border-[#1e293b] rounded-lg p-1">
                    <select
                      value={currentPersona}
                      onChange={(e) => onSelectPersona(e.target.value as PersonaRole)}
                      className="bg-transparent text-xs font-semibold text-cyan-300 cursor-pointer focus:outline-none pr-5 py-1 appearance-none max-w-[150px] truncate"
                      title="Switch active partner workspace"
                    >
                      {onboarders.map((agent) => (
                        <option key={agent.id} value={agent.id} className="bg-[#111a2e] text-slate-200">
                          {agent.name} ({agent.zone})
                        </option>
                      ))}
                    </select>
                    <ChevronDown className="w-3 h-3 text-slate-400 pointer-events-none absolute right-1.5" />
                  </div>
                )}

                {/* Logout Button */}
                <button
                  onClick={onLogout}
                  className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#162238] hover:bg-rose-500/15 hover:border-rose-500/30 hover:text-rose-300 border border-[#1e293b] text-slate-300 text-xs font-medium transition-colors cursor-pointer"
                  title="Sign out of Admin Portal"
                >
                  <LogOut className="w-3.5 h-3.5 text-slate-400" />
                  <span className="hidden sm:inline">Logout</span>
                </button>
              </div>
            )}

            {/* CASE 3: NO ACTIVE SESSION (UNAUTHENTICATED) */}
            {!authSession && (
              <button
                onClick={onOpenLoginModal}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition-all shadow-md cursor-pointer"
              >
                <KeyRound className="w-3.5 h-3.5" />
                <span>Sign In / Unlock</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Navigation Sub-bar for Active Shopkeeper */}
      {isShopkeeper && !isExpired && (
        <div className="bg-[#080d1a] border-t border-[#1e293b]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <nav className="flex space-x-1 sm:space-x-4 py-2" aria-label="Shopkeeper workspace tabs">
              <button
                onClick={() => onSelectTab('pos')}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  activeTab === 'pos'
                    ? 'bg-cyan-500/15 text-cyan-400 border border-cyan-500/30 shadow-sm'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-[#111a2e]'
                }`}
              >
                <ShoppingCart className="w-3.5 h-3.5" />
                <span>1. POS Billing & Smart Invoicing</span>
                {cartCount > 0 && (
                  <span className="ml-1 bg-cyan-500 text-[#080d1a] text-[10px] font-bold px-1.5 py-0.2 rounded-full">
                    {cartCount}
                  </span>
                )}
              </button>

              <button
                onClick={() => onSelectTab('inventory')}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  activeTab === 'inventory'
                    ? 'bg-cyan-500/15 text-cyan-400 border border-cyan-500/30 shadow-sm'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-[#111a2e]'
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
                <span>2. Inventory Ledger & Stock PO</span>
              </button>

              <button
                onClick={() => onSelectTab('analytics')}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  activeTab === 'analytics'
                    ? 'bg-cyan-500/15 text-cyan-400 border border-cyan-500/30 shadow-sm'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-[#111a2e]'
                }`}
              >
                <BarChart3 className="w-3.5 h-3.5" />
                <span>3. Analytics & Profit Intelligence Hub</span>
              </button>

              <button
                onClick={() => onSelectTab('transactions')}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  activeTab === 'transactions'
                    ? 'bg-cyan-500/15 text-cyan-400 border border-cyan-500/30 shadow-sm'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-[#111a2e]'
                }`}
              >
                <Receipt className="w-3.5 h-3.5" />
                <span>4. Transactions</span>
              </button>

              <button
                onClick={() => onSelectTab('orders')}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  activeTab === 'orders'
                    ? 'bg-cyan-500/15 text-cyan-400 border border-cyan-500/30 shadow-sm'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-[#111a2e]'
                }`}
              >
                <Truck className="w-3.5 h-3.5" />
                <span>5. Wholesaler Orders</span>
              </button>
            </nav>
          </div>
        </div>
      )}
    </header>
  );
};
