import React from 'react';
import { 
  Lock, 
  ShieldAlert, 
  Store, 
  MapPin, 
  ArrowRight, 
  RefreshCw, 
  AlertCircle,
  KeyRound,
  Send
} from 'lucide-react';
import { StoreProfile } from '../types';
import { formatINR } from '../utils/calculations';

interface ExpiredLockScreenProps {
  store: StoreProfile;
  onOpenLoginModal: () => void;
  onSimulateRenewal: () => void;
}

export const ExpiredLockScreen: React.FC<ExpiredLockScreenProps> = ({
  store,
  onOpenLoginModal,
  onSimulateRenewal,
}) => {
  const cleanPhone = '9876543210';
  const waContactUrl = `https://wa.me/91${cleanPhone}?text=${encodeURIComponent(`Namaste Vikram ji! My store ${store.name} (${store.ownerName}) license has expired. Please assist with license renewal token.`)}`;

  return (
    <div className="min-h-[80vh] flex items-center justify-center p-4 sm:p-6 lg:p-8">
      <div className="w-full max-w-2xl bg-[#111a2e] border border-[#1e293b] rounded-2xl shadow-2xl p-6 sm:p-8 relative overflow-hidden">
        {/* Subtle decorative glow */}
        <div className="absolute -top-24 -right-24 w-48 h-48 bg-rose-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -left-24 w-48 h-48 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />

        {/* Lock Icon & Badge */}
        <div className="flex flex-col items-center text-center">
          <div className="w-16 h-16 rounded-2xl bg-rose-500/10 border border-rose-500/30 flex items-center justify-center mb-4 text-rose-400 shadow-lg shadow-rose-500/10">
            <Lock className="w-8 h-8" />
          </div>

          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs font-semibold mb-3">
            <ShieldAlert className="w-3.5 h-3.5" />
            <span>SUBSCRIPTION EXPIRED (0 DAYS REMAINING)</span>
          </div>

          <h2 className="text-2xl font-bold text-slate-100 mb-1">
            Store POS Access Suspended
          </h2>
          <p className="text-xs sm:text-sm text-slate-400 max-w-md">
            The KiranaFlow Pro operating license for this general store expired on <span className="text-slate-200 font-medium">{store.expiryDateString}</span>. Invoicing and inventory modifications are restricted.
          </p>
        </div>

        {/* Store Profile Card */}
        <div className="my-6 p-4 bg-[#080d1a] border border-[#1e293b] rounded-xl">
          <div className="flex items-center justify-between pb-3 border-b border-[#1e293b]">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-[#162238] border border-[#1e293b] flex items-center justify-center text-slate-300">
                <Store className="w-5 h-5 text-amber-400" />
              </div>
              <div className="text-left">
                <div className="text-sm font-semibold text-slate-100">{store.name}</div>
                <div className="text-xs text-slate-400 flex items-center gap-1">
                  <MapPin className="w-3 h-3 text-slate-500" />
                  <span>{store.address}, {store.city}</span>
                </div>
              </div>
            </div>
            <div className="text-right">
              <span className="text-[11px] font-mono bg-rose-500/10 text-rose-400 border border-rose-500/20 px-2 py-0.5 rounded">
                Tier: {store.tier}
              </span>
            </div>
          </div>

          {/* Frozen Data Metrics */}
          <div className="grid grid-cols-3 gap-2 pt-3 text-center">
            <div>
              <div className="text-[11px] text-slate-500">Total Bills Issued</div>
              <div className="text-sm font-bold text-slate-200 font-mono mt-0.5">{store.totalInvoices}</div>
            </div>
            <div>
              <div className="text-[11px] text-slate-500">Unsettled Khata</div>
              <div className="text-sm font-bold text-amber-400 font-mono mt-0.5">{formatINR(store.outstandingKhata)}</div>
            </div>
            <div>
              <div className="text-[11px] text-slate-500">Owner Contact</div>
              <div className="text-xs font-medium text-slate-300 mt-1">{store.ownerName}</div>
            </div>
          </div>
        </div>

        {/* Role-Based Guardrail Explanation Notice */}
        <div className="p-4 bg-amber-500/10 border border-amber-500/20 rounded-xl mb-6 text-left flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
          <div className="text-xs text-amber-200 space-y-1">
            <p className="font-semibold text-amber-100">
              Role-Based Password Protection & License Policy
            </p>
            <p className="leading-relaxed">
              Kirana shopkeepers cannot bypass platform expiry or access other shops. Renewal must be authorized by your regional onboarding partner. Only authenticated platform admins can view shop credentials or unlock accounts.
            </p>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
          <a
            href={waContactUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full sm:w-auto flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold shadow-lg shadow-emerald-600/20 transition-all cursor-pointer"
          >
            <Send className="w-4 h-4" />
            <span>Contact Vikram on WhatsApp</span>
          </a>

          <button
            onClick={onOpenLoginModal}
            className="w-full sm:w-auto flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold shadow-lg shadow-cyan-600/20 transition-all cursor-pointer"
          >
            <KeyRound className="w-4 h-4" />
            <span>Admin Login / Switch Account</span>
            <ArrowRight className="w-4 h-4" />
          </button>

          <button
            onClick={onSimulateRenewal}
            className="w-full sm:w-auto flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#162238] hover:bg-[#1e2d4a] border border-[#1e293b] text-slate-200 text-xs font-medium transition-colors cursor-pointer"
            title="Demo quick renewal helper"
          >
            <RefreshCw className="w-3.5 h-3.5 text-emerald-400" />
            <span>Simulate +30d Renewal</span>
          </button>
        </div>
      </div>
    </div>
  );
};
