import React, { useState, useMemo } from 'react';
import { 
  Building2, 
  Users, 
  ShieldCheck, 
  AlertTriangle, 
  DollarSign, 
  Plus, 
  Calendar, 
  MapPin, 
  Phone, 
  CheckCircle, 
  ExternalLink, 
  RefreshCw, 
  Send, 
  ArrowRight, 
  TrendingUp, 
  Shield,
  UserPlus,
  UserCheck,
  Award,
  Eye,
  EyeOff,
  Key,
  Copy,
  Check,
  Trash2,
  Store
} from 'lucide-react';
import { StoreProfile, PersonaRole, OnboarderProfile } from '../types';
import { formatINR } from '../utils/calculations';

interface OnboarderConsoleProps {
  stores: StoreProfile[];
  onboarders?: OnboarderProfile[];
  currentPersona?: PersonaRole;
  onRenewStore: (storeId: string, additionalDays: number) => void;
  onOpenOnboardModal: () => void;
  onOpenOnboardAgentModal?: () => void;
  onImpersonateStore: (persona: PersonaRole) => void;
  onDeleteStore?: (storeId: string) => void;
  onDeleteOnboarder?: (onboarderId: string) => void;
}

export const OnboarderConsole: React.FC<OnboarderConsoleProps> = ({
  stores,
  onboarders = [],
  currentPersona,
  onRenewStore,
  onOpenOnboardModal,
  onOpenOnboardAgentModal,
  onImpersonateStore,
  onDeleteStore,
  onDeleteOnboarder,
}) => {
  const [directoryTab, setDirectoryTab] = useState<'STORES' | 'ONBOARDERS'>('STORES');
  const [revealedPasswords, setRevealedPasswords] = useState<Record<string, boolean>>({});
  const [copiedCredentialId, setCopiedCredentialId] = useState<string | null>(null);

  const togglePasswordVisibility = (id: string) => {
    setRevealedPasswords((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleCopyCredentials = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedCredentialId(id);
    setTimeout(() => setCopiedCredentialId(null), 2000);
  };

  // Currently active onboarder profile - defaults to Master Onboarder Pranjeet
  const activeAgent = onboarders.find((o) => o.id === currentPersona) || onboarders[0] || {
    id: 'master-pranjeet',
    name: 'Pranjeet',
    phone: '9876543210',
    zone: 'Master Headquarters · National Retail Operations',
    role: 'Master Onboarder',
    commissionRate: 0.25,
    storesManagedCount: stores.length,
    joinedDate: '08 Nov 2026',
    status: 'ACTIVE',
    isMasterAdmin: true,
  };

  // KPI Calculations
  const totalStores = stores.length;
  const activeStores = stores.filter((s) => s.status === 'ACTIVE').length;
  const expiredStores = stores.filter((s) => s.status === 'EXPIRED').length;
  
  const regionalGMV = useMemo(() => {
    return stores.reduce((acc, s) => acc + s.monthlyRevenue, 0);
  }, [stores]);

  // Onboarder commission: ₹200 fixed per active store + % of GMV
  const commissionEarned = useMemo(() => {
    const rate = (activeAgent.commissionRate || 0.25) / 100;
    return (activeStores * 200) + Math.round(regionalGMV * rate);
  }, [activeStores, regionalGMV, activeAgent.commissionRate]);

  return (
    <div className="space-y-6 pb-12">
      {/* ------------------------------------------------------------- */}
      {/* ONBOARDER HEADER PROFILE BANNER                                */}
      {/* ------------------------------------------------------------- */}
      <div className="bg-[#111a2e] border border-[#1e293b] rounded-xl p-5 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-cyan-500 to-emerald-500 flex items-center justify-center text-[#080d1a] shadow-lg shadow-cyan-500/20 shrink-0 font-bold text-lg">
            {activeAgent.name.split(' ').map((n) => n[0]).join('').substring(0, 2).toUpperCase()}
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-lg font-bold text-slate-100">{activeAgent.name}</h1>
              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 uppercase tracking-wider">
                {activeAgent.role}
              </span>
            </div>
            <p className="text-xs text-slate-400 flex flex-wrap items-center gap-2 mt-0.5">
              <span>{activeAgent.zone}</span>
              <span>·</span>
              <span>Regional Growth Network</span>
              <span>·</span>
              <span className="font-mono text-slate-300">+91 {activeAgent.phone}</span>
            </p>
          </div>
        </div>

        {/* Action Buttons: Onboard Kirana Store + Onboard Regional Partner */}
        <div className="flex items-center gap-2.5 flex-wrap">
          <button
            onClick={onOpenOnboardAgentModal}
            className="flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl bg-cyan-600/20 hover:bg-cyan-600/30 text-cyan-300 border border-cyan-500/40 text-xs font-semibold shadow-sm transition-all shrink-0 cursor-pointer"
            title="Recruit / Onboard a new regional franchisee or field onboarding agent"
          >
            <UserPlus className="w-4 h-4 text-cyan-400" />
            <span>+ Onboard Regional Partner</span>
          </button>

          <button
            onClick={onOpenOnboardModal}
            className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold shadow-lg shadow-emerald-600/20 transition-all shrink-0 cursor-pointer"
            title="Onboard a new Kirana retail store"
          >
            <Plus className="w-4 h-4" />
            <span>+ Onboard Kirana Store</span>
          </button>
        </div>
      </div>

      {/* ------------------------------------------------------------- */}
      {/* ONBOARDER KPI STATS                                           */}
      {/* ------------------------------------------------------------- */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        {/* Total Stores */}
        <div className="bg-[#111a2e] border border-[#1e293b] rounded-xl p-4 shadow-sm">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-medium">Stores Under Mgmt</span>
            <Building2 className="w-4 h-4 text-cyan-400" />
          </div>
          <div className="text-2xl font-bold text-slate-100 font-mono">{totalStores}</div>
          <div className="text-[11px] text-slate-400 mt-1">Territory retailers</div>
        </div>

        {/* Active Subscriptions */}
        <div className="bg-[#111a2e] border border-[#1e293b] rounded-xl p-4 shadow-sm">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-medium">Active Licenses</span>
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-2xl font-bold text-emerald-400 font-mono">{activeStores}</div>
          <div className="text-[11px] text-slate-400 mt-1">Operational POS terminals</div>
        </div>

        {/* Expired / At-Risk */}
        <div className="bg-[#111a2e] border border-[#1e293b] rounded-xl p-4 shadow-sm">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-medium">Expired / At-Risk</span>
            <AlertTriangle className="w-4 h-4 text-rose-400" />
          </div>
          <div className="text-2xl font-bold text-rose-400 font-mono">{expiredStores}</div>
          <div className="text-[11px] text-rose-300 mt-1">Requires renewal action</div>
        </div>

        {/* Regional GMV */}
        <div className="bg-[#111a2e] border border-[#1e293b] rounded-xl p-4 shadow-sm">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-medium">Regional GMV (30d)</span>
            <TrendingUp className="w-4 h-4 text-cyan-400" />
          </div>
          <div className="text-2xl font-bold text-cyan-400 font-mono">{formatINR(regionalGMV)}</div>
          <div className="text-[11px] text-slate-400 mt-1">Network merchandise sales</div>
        </div>

        {/* Commission Earned */}
        <div className="bg-[#111a2e] border border-[#1e293b] rounded-xl p-4 shadow-sm col-span-2 lg:col-span-1">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-medium">Onboarder Payout</span>
            <DollarSign className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-2xl font-bold text-emerald-400 font-mono">{formatINR(commissionEarned)}</div>
          <div className="text-[11px] text-slate-400 mt-1">SaaS + GMV revenue share</div>
        </div>
      </div>

      {/* ------------------------------------------------------------- */}
      {/* DIRECTORY SECTION: KIRANA STORES OR REGIONAL ONBOARDERS TABLE  */}
      {/* ------------------------------------------------------------- */}
      <div className="bg-[#111a2e] border border-[#1e293b] rounded-xl overflow-hidden shadow-sm space-y-4 p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#1e293b] pb-3">
          <div>
            <h2 className="text-sm font-semibold text-slate-100 flex items-center gap-2">
              <Users className="w-4 h-4 text-cyan-400" />
              <span>Regional Network Administration</span>
            </h2>
            <p className="text-xs text-slate-400">
              {directoryTab === 'STORES' 
                ? 'Manage Kirana merchant stores, license renewals, and POS access.' 
                : 'Manage regional partner agents, franchisees, and cluster growth leads.'}
            </p>
          </div>

          <div className="flex items-center bg-[#080d1a] border border-[#1e293b] rounded-lg p-1 text-xs shrink-0">
            <button
              onClick={() => setDirectoryTab('STORES')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md font-semibold transition-all cursor-pointer ${
                directoryTab === 'STORES'
                  ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 shadow-xs'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Building2 className="w-3.5 h-3.5" />
              <span>Kirana Stores ({stores.length})</span>
            </button>
            <button
              onClick={() => setDirectoryTab('ONBOARDERS')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md font-semibold transition-all cursor-pointer ${
                directoryTab === 'ONBOARDERS'
                  ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 shadow-xs'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <UserCheck className="w-3.5 h-3.5" />
              <span>Onboarders & Agents ({onboarders.length})</span>
            </button>
          </div>
        </div>

        {/* VIEW A: KIRANA STORES DIRECTORY */}
        {directoryTab === 'STORES' && (
          stores.length === 0 ? (
            <div className="p-8 text-center bg-[#080d1a] rounded-xl border border-[#1e293b]">
              <Store className="w-10 h-10 text-cyan-400 mx-auto mb-2 opacity-80" />
              <h3 className="text-sm font-bold text-slate-200">No Kirana Stores Onboarded Yet</h3>
              <p className="text-xs text-slate-400 max-w-md mx-auto mt-1 mb-4">
                Welcome Master Onboarder {activeAgent.name}! All previous demo stores have been deleted as requested. You can now manually onboard stores with their custom Login ID & Password.
              </p>
              <button
                onClick={onOpenOnboardModal}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-600 to-cyan-600 hover:from-emerald-500 hover:to-cyan-500 text-white text-xs font-bold shadow-lg shadow-emerald-600/20 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>+ Onboard First Kirana Store</span>
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#1e293b] bg-[#0c1322] text-slate-400 text-[11px]">
                    <th className="py-3 px-4 font-semibold">Store & Owner</th>
                    <th className="py-3 px-3 font-semibold">Location</th>
                    <th className="py-3 px-3 font-semibold">Plan Tier</th>
                    <th className="py-3 px-3 font-semibold text-center">License Status</th>
                    <th className="py-3 px-3 font-semibold text-center">Validity</th>
                    <th className="py-3 px-3 font-semibold text-center">🔐 Credentials (Admin Only)</th>
                    <th className="py-3 px-3 font-semibold text-right">30d Revenue</th>
                    <th className="py-3 px-3 font-semibold text-right">Khata Due</th>
                    <th className="py-3 px-4 font-semibold text-center">Onboarder Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1e293b]">
                  {stores.map((store) => {
                    const isExpired = store.status === 'EXPIRED';

                    const renewalMsg = `Namaste ${store.ownerName} ji! 🙏 This is ${activeAgent.name} from KiranaFlow Pro. Your store license for ${store.name} is due for renewal. Please clear ₹${store.tier === 'Starter' ? '499' : '999'} to maintain uninterrupted POS billing. Dhanyawad!`;
                    const cleanPhone = store.phone.replace(/\D/g, '');
                    const waUrl = `https://wa.me/91${cleanPhone}?text=${encodeURIComponent(renewalMsg)}`;

                    return (
                      <tr key={store.id} className="hover:bg-[#162238]/40 transition-colors">
                      {/* Store & Owner */}
                      <td className="py-3 px-4">
                        <div className="font-semibold text-slate-200">{store.name}</div>
                        <div className="text-[11px] text-slate-400 flex items-center gap-1.5 mt-0.5">
                          <span>{store.ownerName}</span>
                          <span>·</span>
                          <span className="font-mono">+91 {store.phone}</span>
                        </div>
                      </td>

                      {/* Location */}
                      <td className="py-3 px-3 text-slate-300">
                        <div className="flex items-center gap-1">
                          <MapPin className="w-3 h-3 text-slate-500 shrink-0" />
                          <span className="truncate max-w-[120px]">{store.city}</span>
                        </div>
                      </td>

                      {/* Tier */}
                      <td className="py-3 px-3">
                        <span className="font-mono text-[11px] bg-[#080d1a] border border-[#1e293b] px-2 py-0.5 rounded text-slate-300">
                          {store.tier}
                        </span>
                      </td>

                      {/* Status */}
                      <td className="py-3 px-3 text-center">
                        <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                          isExpired
                            ? 'bg-rose-500/10 text-rose-400 border border-rose-500/25'
                            : store.licenseDaysLeft <= 5
                            ? 'bg-amber-500/10 text-amber-400 border border-amber-500/25'
                            : 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/25'
                        }`}>
                          {isExpired ? 'EXPIRED' : 'ACTIVE'}
                        </span>
                      </td>

                      {/* Validity */}
                      <td className="py-3 px-3 text-center">
                        <div className="font-mono font-bold text-slate-200">
                          {store.licenseDaysLeft} days
                        </div>
                        <div className="text-[10px] text-slate-500 font-mono">
                          Till {store.expiryDateString}
                        </div>
                      </td>

                      {/* Credentials (Admin Only) */}
                      <td className="py-3 px-3">
                        <div className="bg-[#080d1a] border border-[#1e293b] rounded-lg p-2 min-w-[155px]">
                          <div className="flex items-center justify-between text-[11px] mb-1">
                            <span className="text-slate-400 font-medium">ID:</span>
                            <span className="font-mono font-bold text-cyan-300">{store.loginId}</span>
                          </div>
                          <div className="flex items-center justify-between text-[11px]">
                            <span className="text-slate-400 font-medium">Pass:</span>
                            <div className="flex items-center gap-1">
                              <span className="font-mono text-emerald-400 font-medium">
                                {revealedPasswords[store.id] ? store.password : '••••••••'}
                              </span>
                              <button
                                type="button"
                                onClick={() => togglePasswordVisibility(store.id)}
                                className="text-slate-400 hover:text-slate-200 p-0.5 cursor-pointer"
                                title={revealedPasswords[store.id] ? 'Hide password' : 'Show password'}
                              >
                                {revealedPasswords[store.id] ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                              </button>
                              <button
                                type="button"
                                onClick={() => handleCopyCredentials(store.id, `Store: ${store.name}\nLogin ID: ${store.loginId}\nPassword: ${store.password}`)}
                                className="text-slate-400 hover:text-cyan-400 p-0.5 cursor-pointer"
                                title="Copy credentials for shopkeeper"
                              >
                                {copiedCredentialId === store.id ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                              </button>
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Revenue */}
                      <td className="py-3 px-3 text-right font-mono font-semibold text-slate-100">
                        {formatINR(store.monthlyRevenue)}
                      </td>

                      {/* Khata */}
                      <td className="py-3 px-3 text-right font-mono text-amber-400 font-semibold">
                        {formatINR(store.outstandingKhata)}
                      </td>

                      {/* Actions */}
                      <td className="py-3 px-4 text-center">
                        <div className="flex items-center justify-center gap-1.5 flex-wrap">
                          {/* Instant +30d renewal */}
                          <button
                            onClick={() => onRenewStore(store.id, 30)}
                            className="px-2.5 py-1 rounded bg-cyan-600/20 hover:bg-cyan-600/30 text-cyan-300 border border-cyan-500/30 text-[11px] font-semibold transition-colors cursor-pointer"
                            title="Add 30 days to license"
                          >
                            +30d
                          </button>

                          {/* Instant +90d renewal */}
                          <button
                            onClick={() => onRenewStore(store.id, 90)}
                            className="px-2 py-1 rounded bg-[#1e293b] hover:bg-[#2e3b52] text-slate-300 text-[11px] font-medium transition-colors cursor-pointer"
                            title="Add 90 days to license"
                          >
                            +90d
                          </button>

                          {/* Send Payment Link WhatsApp */}
                          <a
                            href={waUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="p-1 text-slate-400 hover:text-emerald-400 hover:bg-emerald-500/10 rounded transition-colors"
                            title="Send renewal payment reminder on WhatsApp"
                          >
                            <Send className="w-3.5 h-3.5" />
                          </a>

                          {/* Switch to this store's POS workspace */}
                          <button
                            onClick={() => {
                              onImpersonateStore(store.id);
                            }}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded bg-[#162238] hover:bg-cyan-600/20 hover:text-cyan-300 text-slate-300 text-[11px] transition-colors border border-transparent hover:border-cyan-500/30 cursor-pointer"
                            title={`Switch to ${store.ownerName}'s POS (${store.name})`}
                          >
                            <span>Switch to POS</span>
                            <ArrowRight className="w-3 h-3" />
                          </button>

                          {/* Delete Store Button */}
                          {onDeleteStore && (
                            <button
                              onClick={() => {
                                if (window.confirm(`Are you sure you want to delete store "${store.name}" (${store.ownerName})? This action cannot be undone.`)) {
                                  onDeleteStore(store.id);
                                }
                              }}
                              className="p-1 text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 rounded transition-colors cursor-pointer"
                              title={`Delete store ${store.name}`}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          )
        )}

        {/* VIEW B: REGIONAL ONBOARDERS DIRECTORY */}
        {directoryTab === 'ONBOARDERS' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#1e293b] bg-[#0c1322] text-slate-400 text-[11px]">
                  <th className="py-3 px-4 font-semibold">Onboarder Partner</th>
                  <th className="py-3 px-3 font-semibold">Territory / Zone</th>
                  <th className="py-3 px-3 font-semibold">Designation</th>
                  <th className="py-3 px-3 font-semibold text-center">Status</th>
                  <th className="py-3 px-3 font-semibold">🔐 Credentials (Admin Only)</th>
                  <th className="py-3 px-3 font-semibold text-center">GMV Commission</th>
                  <th className="py-3 px-3 font-semibold text-center">Retainer Terms</th>
                  <th className="py-3 px-4 font-semibold text-center">Partner Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1e293b]">
                {onboarders.map((agent) => {
                  const cleanPhone = agent.phone.replace(/\D/g, '');
                  const waUrl = `https://wa.me/91${cleanPhone}?text=${encodeURIComponent(`Namaste ${agent.name} ji! Reaching out from KiranaFlow Pro Master Headquarters regarding retail onboarding in ${agent.zone}.`)}`;
                  const isCurrent = currentPersona === agent.id;

                  return (
                    <tr key={agent.id} className="hover:bg-[#162238]/40 transition-colors">
                      {/* Name & Phone */}
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2">
                          <div className="w-7 h-7 rounded-lg bg-cyan-500/20 text-cyan-300 font-bold flex items-center justify-center text-[11px] shrink-0">
                            {agent.name[0]}
                          </div>
                          <div>
                            <div className="font-semibold text-slate-200 flex items-center gap-1.5">
                              <span>{agent.name}</span>
                              {(agent.isMasterAdmin || agent.id === 'master-pranjeet') && (
                                <span className="text-[9px] bg-amber-500/20 text-amber-300 border border-amber-500/40 px-1.5 py-0.2 rounded font-mono font-bold">
                                  👑 MASTER ADMIN
                                </span>
                              )}
                              {isCurrent && (
                                <span className="text-[9px] bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 px-1.5 py-0.2 rounded font-mono">
                                  CURRENT
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] text-slate-400 font-mono">
                              +91 {agent.phone}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Territory */}
                      <td className="py-3 px-3 text-slate-300">
                        <div className="flex items-center gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                          <span className="font-medium">{agent.zone}</span>
                        </div>
                        <span className="text-[10px] text-slate-500 block pl-5">Joined {agent.joinedDate}</span>
                      </td>

                      {/* Designation */}
                      <td className="py-3 px-3">
                        <span className="px-2 py-0.5 rounded text-[11px] font-semibold bg-[#080d1a] border border-[#1e293b] text-slate-200">
                          {agent.role}
                        </span>
                      </td>

                      {/* Status */}
                      <td className="py-3 px-3 text-center">
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/25">
                          ACTIVE
                        </span>
                      </td>

                      {/* Credentials (Admin Only) */}
                      <td className="py-3 px-3">
                        <div className="bg-[#080d1a] border border-[#1e293b] rounded-lg p-2 min-w-[155px]">
                          <div className="flex items-center justify-between text-[11px] mb-1">
                            <span className="text-slate-400 font-medium">ID:</span>
                            <span className="font-mono font-bold text-cyan-300">{agent.loginId}</span>
                          </div>
                          <div className="flex items-center justify-between text-[11px]">
                            <span className="text-slate-400 font-medium">Pass:</span>
                            <div className="flex items-center gap-1">
                              <span className="font-mono text-emerald-400 font-medium">
                                {revealedPasswords[agent.id] ? agent.password : '••••••••'}
                              </span>
                              <button
                                type="button"
                                onClick={() => togglePasswordVisibility(agent.id)}
                                className="text-slate-400 hover:text-slate-200 p-0.5 cursor-pointer"
                                title={revealedPasswords[agent.id] ? 'Hide password' : 'Show password'}
                              >
                                {revealedPasswords[agent.id] ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                              </button>
                              <button
                                type="button"
                                onClick={() => handleCopyCredentials(agent.id, `Partner: ${agent.name}\nLogin ID: ${agent.loginId}\nPassword: ${agent.password}`)}
                                className="text-slate-400 hover:text-cyan-400 p-0.5 cursor-pointer"
                                title="Copy credentials"
                              >
                                {copiedCredentialId === agent.id ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                              </button>
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* GMV Commission */}
                      <td className="py-3 px-3 text-center font-mono font-bold text-cyan-400">
                        {agent.commissionRate}% GMV
                      </td>

                      {/* Retainer */}
                      <td className="py-3 px-3 text-center font-mono text-emerald-400 text-[11px]">
                        ₹200 / store
                      </td>

                      {/* Actions */}
                      <td className="py-3 px-4 text-center">
                        <div className="flex items-center justify-center gap-2">
                          <a
                            href={waUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="p-1.5 text-slate-400 hover:text-emerald-400 hover:bg-emerald-500/10 rounded-lg transition-colors"
                            title={`Chat with ${agent.name} on WhatsApp`}
                          >
                            <Send className="w-3.5 h-3.5" />
                          </a>

                          <button
                            onClick={() => onImpersonateStore(agent.id)}
                            disabled={isCurrent}
                            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded text-[11px] font-medium transition-all cursor-pointer ${
                              isCurrent
                                ? 'bg-cyan-500/10 text-cyan-400 border border-cyan-500/30'
                                : 'bg-[#162238] hover:bg-cyan-600/20 hover:text-cyan-300 text-slate-300 border border-[#1e293b]'
                            }`}
                            title={`Switch active persona to ${agent.name}`}
                          >
                            <span>{isCurrent ? 'Active Persona' : 'Switch to Persona'}</span>
                            <ArrowRight className="w-3 h-3" />
                          </button>

                          {/* Master Admin can delete regional partners */}
                          {onDeleteOnboarder && !agent.isMasterAdmin && agent.id !== 'master-pranjeet' && (
                            <button
                              onClick={() => {
                                if (window.confirm(`Are you sure you want to delete regional partner "${agent.name}" (${agent.zone})?`)) {
                                  onDeleteOnboarder(agent.id);
                                }
                              }}
                              className="p-1.5 text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 rounded-lg transition-colors cursor-pointer"
                              title={`Delete Partner ${agent.name}`}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Territory Analytics & Commission Structure Explainer */}
      <div className="bg-[#111a2e] border border-[#1e293b] rounded-xl p-5 shadow-sm space-y-3">
        <h3 className="text-xs font-semibold text-slate-300 uppercase tracking-wider flex items-center gap-2">
          <Shield className="w-4 h-4 text-emerald-400" />
          <span>Regional Micro-SaaS Commission Structure</span>
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs text-slate-300">
          <div className="p-3 bg-[#080d1a] border border-[#1e293b] rounded-lg">
            <div className="text-[11px] text-slate-400">Fixed License Retainer</div>
            <div className="text-base font-bold text-emerald-400 font-mono mt-0.5">₹200 / Store / Month</div>
            <p className="text-[11px] text-slate-500 mt-1">Earned on every actively licensed Kirana store POS in your assigned pin codes.</p>
          </div>
          <div className="p-3 bg-[#080d1a] border border-[#1e293b] rounded-lg">
            <div className="text-[11px] text-slate-400">GMV Growth Share</div>
            <div className="text-base font-bold text-cyan-400 font-mono mt-0.5">0.25% of Invoiced GMV</div>
            <p className="text-[11px] text-slate-500 mt-1">Direct bonus on total retail turnover billed through the KiranaFlow Pro engine.</p>
          </div>
          <div className="p-3 bg-[#080d1a] border border-[#1e293b] rounded-lg">
            <div className="text-[11px] text-slate-400">Hardware & Thermal Bundle Bonus</div>
            <div className="text-base font-bold text-amber-400 font-mono mt-0.5">₹1,500 One-time / Store</div>
            <p className="text-[11px] text-slate-500 mt-1">Commission on onboarding bundle (Bluetooth thermal printer + barcode scanner).</p>
          </div>
        </div>
      </div>
    </div>
  );
};
