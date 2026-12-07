import React, { useState, useEffect } from 'react';
import { 
  Store, 
  ShieldCheck, 
  Lock, 
  User, 
  Eye, 
  EyeOff, 
  AlertCircle, 
  ArrowRight,
  KeyRound,
  X
} from 'lucide-react';
import { StoreProfile, OnboarderProfile, AuthSession } from '../types';
import { authenticateLogin } from '../utils/auth';

interface LoginModalProps {
  isOpen: boolean;
  onClose?: () => void;
  stores: StoreProfile[];
  onboarders: OnboarderProfile[];
  onLoginSuccess: (session: AuthSession) => void;
  defaultTab?: 'SHOPKEEPER' | 'ADMIN';
  isMandatoryLock?: boolean; // When logged out, cannot be dismissed
}

export const LoginModal: React.FC<LoginModalProps> = ({
  isOpen,
  onClose,
  stores,
  onboarders,
  onLoginSuccess,
  defaultTab = 'SHOPKEEPER',
  isMandatoryLock = false,
}) => {
  const [activeTab, setActiveTab] = useState<'SHOPKEEPER' | 'ADMIN'>(defaultTab);
  const [loginId, setLoginId] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setActiveTab(defaultTab);
      setErrorMessage(null);
    }
  }, [isOpen, defaultTab]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    const result = authenticateLogin({
      role: activeTab,
      loginId,
      password,
      stores,
      onboarders,
    });

    if (!result.ok || !result.session) {
      setErrorMessage(result.error || 'Authentication failed.');
      return;
    }

    onLoginSuccess(result.session);
    setLoginId('');
    setPassword('');
    setErrorMessage(null);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="login-gate-heading"
      className={`fixed inset-0 z-50 flex items-center justify-center p-4 animate-in fade-in duration-200 ${
        isMandatoryLock
          ? 'bg-[#080d1a] bg-[radial-gradient(ellipse_at_top,_rgba(6,182,212,0.12),_transparent_60%)]'
          : 'bg-black/85 backdrop-blur-md'
      }`}
    >
      <div className="relative w-full max-w-lg bg-[#111a2e] border border-[#1e293b] rounded-2xl shadow-2xl overflow-hidden flex flex-col">
        {/* Top Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#1e293b] bg-[#0c1322]">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-cyan-500 to-emerald-500 flex items-center justify-center shadow-lg shadow-cyan-500/20 text-[#080d1a] font-bold">
              <Store className="w-5 h-5 stroke-[2.5]" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 id="login-gate-heading" className="text-base font-bold text-slate-100">
                  KiranaFlow Pro
                </h1>
                <span className="text-[10px] font-semibold uppercase tracking-wider text-cyan-400 bg-cyan-500/10 px-2 py-0.5 rounded border border-cyan-500/20">
                  Secure Access
                </span>
              </div>
              <p className="text-[11px] text-slate-400">ID & Password Protected Operating System</p>
            </div>
          </div>

          {!isMandatoryLock && onClose && (
            <button
              onClick={onClose}
              aria-label="Close login modal"
              className="p-1.5 text-slate-400 hover:text-slate-100 hover:bg-[#1e293b] rounded-lg transition-colors cursor-pointer"
              title="Close"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        {/* Tab Selection: Shopkeeper vs Admin */}
        <div className="grid grid-cols-2 p-1.5 bg-[#080d1a] border-b border-[#1e293b]">
          <button
            type="button"
            onClick={() => {
              setActiveTab('SHOPKEEPER');
              setErrorMessage(null);
            }}
            className={`flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
              activeTab === 'SHOPKEEPER'
                ? 'bg-[#162238] text-emerald-300 shadow-sm border border-emerald-500/30'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Store className="w-4 h-4 text-emerald-400" />
            <span>🏪 Shopkeeper Login</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab('ADMIN');
              setErrorMessage(null);
            }}
            className={`flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
              activeTab === 'ADMIN'
                ? 'bg-[#162238] text-cyan-300 shadow-sm border border-cyan-500/30'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <ShieldCheck className="w-4 h-4 text-cyan-400" />
            <span>👑 Admin / Onboarder</span>
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {errorMessage && (
            <div role="alert" className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-start gap-2 animate-in fade-in">
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* Login ID field */}
          <div>
            <label htmlFor="login-id-input" className="block text-xs font-medium text-slate-300 mb-1 flex items-center justify-between">
              <span>{activeTab === 'SHOPKEEPER' ? 'Shopkeeper Login ID *' : 'Admin / Onboarder ID *'}</span>
              <span className="text-[10px] text-slate-500 font-mono">case-sensitive</span>
            </label>
            <div className="relative">
              <User className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                id="login-id-input"
                type="text"
                required
                autoFocus
                autoComplete="username"
                value={loginId}
                onChange={(e) => setLoginId(e.target.value)}
                placeholder={
                  activeTab === 'SHOPKEEPER'
                    ? 'Enter your Shop Login ID...'
                    : 'Enter Admin / Onboarder ID...'
                }
                className="w-full bg-[#080d1a] border border-[#1e293b] rounded-xl pl-9 pr-3 py-2.5 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-cyan-500 font-mono"
              />
            </div>
          </div>

          {/* Password field */}
          <div>
            <label htmlFor="login-password-input" className="block text-xs font-medium text-slate-300 mb-1 flex items-center justify-between">
              <span>Password *</span>
              <span className="text-[10px] text-slate-500 font-mono">sensitive</span>
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                id="login-password-input"
                type={showPassword ? 'text' : 'password'}
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter account password..."
                className="w-full bg-[#080d1a] border border-[#1e293b] rounded-xl pl-9 pr-10 py-2.5 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-cyan-500 font-mono"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-200 transition-colors cursor-pointer"
                title={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            className={`w-full py-2.5 px-4 rounded-xl text-xs font-bold text-white shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer ${
              activeTab === 'SHOPKEEPER'
                ? 'bg-emerald-600 hover:bg-emerald-500 shadow-emerald-600/25'
                : 'bg-cyan-600 hover:bg-cyan-500 shadow-cyan-600/25'
            }`}
          >
            <KeyRound className="w-4 h-4" />
            <span>
              {activeTab === 'SHOPKEEPER' ? 'Unlock My Shop Profile' : 'Authenticate & Open Admin Console'}
            </span>
            <ArrowRight className="w-4 h-4 ml-1" />
          </button>

          {/* Privacy & Guardrail Notice */}
          <div className="p-3 rounded-lg bg-[#080d1a] border border-[#1e293b] text-[10px] text-slate-400 leading-relaxed">
            <span className="font-semibold text-slate-300">🔒 Security & Isolation Policy: </span>
            When logged into your shop, you can only see and manage your own store profile. Only Master Admin Pranjeet can manage onboarders, provision shops, and view store credentials.
          </div>
        </form>
      </div>
    </div>
  );
};
