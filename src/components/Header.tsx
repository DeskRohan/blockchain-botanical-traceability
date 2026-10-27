import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext.js';
import { NotificationCenter } from './NotificationCenter.js';
import { WalletConnectButton } from './WalletConnectButton.js';
import {
  Leaf,
  LogOut,
  User as UserIcon,
  MapPin,
  PlusCircle,
  ShieldCheck,
  Clock,
  ShieldAlert,
  CheckCircle2,
  Lock,
  QrCode,
  Menu,
  X,
  Building2,
  FlaskConical,
  Factory,
  Boxes,
  Home,
  ChevronRight,
  ExternalLink,
} from 'lucide-react';

interface HeaderProps {
  currentScreen: string;
  onNavigate: (screen: string) => void;
}

export const Header: React.FC<HeaderProps> = ({ currentScreen, onNavigate }) => {
  const { user, isAuthenticated, logout } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const isKycAdmin = isAuthenticated && user && (user.role === 'KYC Admin' || user.email === 'kyc@farmsgo.in' || user.isAdmin);
  
  let effectiveStatus = user?.verificationStatus || 'NOT_SUBMITTED';
  try {
    const kycMapRaw = localStorage.getItem('farmsgo_kyc_statuses') || '{}';
    const kycMap = JSON.parse(kycMapRaw);
    const override =
      (user?.userId && kycMap[user.userId]) ||
      (user?.email && kycMap[user.email.trim().toLowerCase()]);
    if (override?.verificationStatus) {
      effectiveStatus = override.verificationStatus;
    }
  } catch (e) {}

  const status = effectiveStatus;

  // Close mobile drawer when pressing Escape or when route changes
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileMenuOpen(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Prevent body scrolling when mobile drawer is open
  useEffect(() => {
    if (mobileMenuOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [mobileMenuOpen]);

  const handleNav = (screen: string) => {
    setMobileMenuOpen(false);
    onNavigate(screen);
  };

  const handleLogout = () => {
    setMobileMenuOpen(false);
    logout();
  };

  return (
    <>
      <header className="sticky top-0 z-40 h-16 sm:h-20 bg-botani-surface/95 backdrop-blur-md border-b border-botani-border transition-all">
        <div className="max-w-7xl mx-auto h-full px-3.5 sm:px-6 md:px-12 flex items-center justify-between gap-2">
          
          {/* Brand Logo */}
          <div 
            onClick={() => handleNav('landing')}
            className="flex items-center gap-2 sm:gap-3 cursor-pointer group shrink-0"
          >
            <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl bg-botani-green/10 border border-botani-green/30 flex items-center justify-center text-botani-green group-hover:bg-botani-green group-hover:text-white transition-all shrink-0">
              <Leaf className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
            <div>
              <div className="font-serif text-xl sm:text-2xl font-semibold tracking-tight text-botani-text group-hover:text-botani-green transition-colors flex items-center gap-1.5 sm:gap-2">
                <span>FarmsGo</span>
                {isKycAdmin && (
                  <span className="hidden xs:inline px-2 py-0.5 rounded-full bg-botani-green text-white text-[9px] sm:text-[10px] font-sans font-bold uppercase tracking-wider">
                    KYC Portal
                  </span>
                )}
              </div>
              <div className="hidden sm:block text-[10px] sm:text-[11px] uppercase tracking-widest text-botani-muted font-medium truncate max-w-[140px] md:max-w-none">
                {isKycAdmin ? 'Government & Audit Unit' : 'Ayurvedic Traceability'}
              </div>
            </div>
          </div>

          {/* Action Controls & Navigation */}
          <div className="flex items-center gap-1.5 sm:gap-3 md:gap-4 shrink-0">
            {/* Ethereum Sepolia / MetaMask Wallet Button */}
            <WalletConnectButton />

            {/* Notification Center (for authenticated users) */}
            {isAuthenticated && user && (
              <NotificationCenter userId={user.userId} onNavigate={onNavigate} />
            )}

            {/* Desktop Navigation Links */}
            {isAuthenticated && user ? (
              isKycAdmin ? (
                /* KYC Officer Desktop Header */
                <div className="hidden md:flex items-center gap-3">
                  <div className="flex items-center gap-2.5 pr-2 border-r border-botani-border">
                    <div className="w-8 h-8 rounded-xl bg-botani-green/15 border border-botani-green/30 text-botani-green flex items-center justify-center font-bold">
                      <ShieldCheck className="w-4 h-4" />
                    </div>
                    <div className="text-right">
                      <div className="text-xs font-bold text-botani-text">KYC Officer</div>
                      <div className="text-[10px] text-botani-muted font-mono">kyc@farmsgo.in</div>
                    </div>
                  </div>

                  <button
                    onClick={handleLogout}
                    className="px-3.5 py-1.5 rounded-full border border-botani-border text-botani-muted hover:text-red-600 hover:border-red-300 text-xs font-semibold flex items-center gap-1.5 transition-all touch-target"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Exit</span>
                  </button>
                </div>
              ) : (
                /* Standard Authenticated Desktop Header */
                <div className="hidden md:flex items-center gap-2">
                  <button
                    onClick={() => handleNav('dashboard')}
                    className={`px-3 py-1.5 text-xs font-medium rounded-full transition-all flex items-center gap-1.5 ${
                      currentScreen === 'dashboard'
                        ? 'bg-botani-green text-white shadow-sm'
                        : 'text-botani-text hover:bg-botani-bg'
                    }`}
                  >
                    <MapPin className="w-3.5 h-3.5" />
                    <span>Dashboard</span>
                  </button>

                  {(!user.role || user.role === 'Farmer' || user.role === 'Wild Collector') && (
                    <button
                      onClick={() => handleNav('new-batch')}
                      className={`px-3 py-1.5 text-xs font-medium rounded-full transition-all flex items-center gap-1.5 ${
                        currentScreen === 'new-batch'
                          ? 'bg-botani-green text-white shadow-sm'
                          : 'bg-botani-text text-white hover:bg-botani-green-dark shadow-card'
                      }`}
                    >
                      <PlusCircle className="w-3.5 h-3.5" />
                      <span>Register Batch</span>
                    </button>
                  )}

                  <button
                    onClick={() => handleNav('profile')}
                    className={`px-3 py-1.5 text-xs font-medium rounded-full transition-all flex items-center gap-1.5 ${
                      currentScreen === 'profile'
                        ? 'bg-botani-green text-white shadow-sm'
                        : 'text-botani-text hover:bg-botani-bg border border-botani-border'
                    }`}
                  >
                    <UserIcon className="w-3.5 h-3.5" />
                    <span>Profile & KYC</span>
                  </button>

                  <button
                    onClick={() => handleNav('verify')}
                    className={`px-3 py-1.5 text-xs font-medium rounded-full transition-all flex items-center gap-1.5 ${
                      currentScreen === 'verify'
                        ? 'bg-botani-green text-white shadow-sm'
                        : 'text-botani-text hover:bg-botani-bg border border-botani-border'
                    }`}
                    title="Open Public QR Code Verifier"
                  >
                    <QrCode className="w-3.5 h-3.5 text-botani-green" />
                    <span>QR Verifier</span>
                  </button>

                  {/* User Profile Pill */}
                  <div className="flex items-center gap-2 pl-2 border-l border-botani-border">
                    <div className="text-right">
                      <div className="text-xs font-semibold text-botani-text flex items-center gap-1 justify-end">
                        <span className="truncate max-w-[100px]">{user.name}</span>
                        {status === 'APPROVED' ? (
                          <span title="Verified"><CheckCircle2 className="w-3.5 h-3.5 text-botani-green" /></span>
                        ) : status === 'UNDER_REVIEW' ? (
                          <span title="KYC Under Review"><Clock className="w-3.5 h-3.5 text-amber-600" /></span>
                        ) : (
                          <span title="Unverified"><ShieldAlert className="w-3.5 h-3.5 text-botani-muted" /></span>
                        )}
                      </div>
                      <div className="text-[10px] text-botani-muted flex items-center justify-end gap-1">
                        <span className={`inline-block w-1.5 h-1.5 rounded-full ${
                          status === 'APPROVED' ? 'bg-botani-green' : status === 'UNDER_REVIEW' ? 'bg-amber-500' : 'bg-botani-muted'
                        }`}></span>
                        <span className="truncate max-w-[100px]">{user.role}</span>
                      </div>
                    </div>
                    
                    <button
                      onClick={handleLogout}
                      title="Logout"
                      className="p-1.5 rounded-full text-botani-muted hover:text-red-600 hover:bg-botani-bg transition-colors"
                      aria-label="Log out"
                    >
                      <LogOut className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )
            ) : (
              /* Unauthenticated Desktop Links */
              <div className="hidden md:flex items-center gap-2">
                <button
                  onClick={() => handleNav('verify')}
                  className="px-3.5 py-1.5 text-xs font-semibold uppercase tracking-wider text-botani-forest bg-parchment/60 border border-botani-border hover:bg-parchment rounded-full transition-colors flex items-center gap-1.5"
                  title="Public QR Code Verification"
                >
                  <QrCode className="w-3.5 h-3.5 text-botani-green" />
                  <span>Public QR</span>
                </button>
                <div className="w-px h-5 bg-botani-border"></div>
                <button
                  onClick={() => handleNav('login')}
                  className="px-4 py-1.5 text-xs font-semibold text-botani-forest hover:text-botani-green transition-colors"
                >
                  Sign In
                </button>
                <button
                  onClick={() => handleNav('register')}
                  className="px-4 py-1.5 text-xs font-medium text-white bg-botani-forest hover:bg-botani-green rounded-full shadow-sm transition-all flex items-center gap-1.5"
                >
                  <span>Register</span>
                  <Leaf className="w-3 h-3 text-sage" />
                </button>
              </div>
            )}

            {/* Mobile Navigation Drawer Toggle Button (Always visible on mobile / tablet < md) */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="md:hidden p-2 rounded-xl bg-botani-surface border border-botani-border hover:bg-botani-bg text-botani-text transition-colors flex items-center justify-center touch-target"
              aria-label={mobileMenuOpen ? 'Close Navigation Menu' : 'Open Navigation Menu'}
              aria-expanded={mobileMenuOpen}
            >
              {mobileMenuOpen ? <X className="w-5 h-5 text-botani-text" /> : <Menu className="w-5 h-5 text-botani-text" />}
            </button>
          </div>

        </div>
      </header>

      {/* ============================================================== */}
      {/* MOBILE NAVIGATION DRAWER (Slide-out with backdrop blur)        */}
      {/* ============================================================== */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex justify-end">
          {/* Backdrop */}
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-sm transition-opacity"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />

          {/* Drawer Body */}
          <div className="relative w-full max-w-sm bg-botani-surface border-l border-botani-border h-full flex flex-col shadow-2xl z-10 overflow-y-auto safe-top safe-bottom">
            
            {/* Drawer Header */}
            <div className="p-5 border-b border-botani-border flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-botani-green/10 border border-botani-green/20 text-botani-green flex items-center justify-center">
                  <Leaf className="w-4 h-4" />
                </div>
                <div>
                  <div className="font-serif font-bold text-lg text-botani-text">FarmsGo Menu</div>
                  <div className="text-[10px] uppercase tracking-wider text-botani-muted">Traceability Ecosystem</div>
                </div>
              </div>

              <button
                onClick={() => setMobileMenuOpen(false)}
                className="p-2 rounded-full hover:bg-botani-bg text-botani-muted hover:text-botani-text transition-colors touch-target"
                aria-label="Close menu"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* User Profile Card (if authenticated) */}
            {isAuthenticated && user && (
              <div className="p-4 mx-4 mt-4 rounded-2xl bg-botani-bg border border-botani-border space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-botani-muted">
                    Logged in as
                  </span>
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold flex items-center gap-1 ${
                    status === 'APPROVED'
                      ? 'bg-emerald-100 text-emerald-800'
                      : status === 'UNDER_REVIEW'
                      ? 'bg-amber-100 text-amber-800'
                      : 'bg-zinc-200 text-zinc-700'
                  }`}>
                    {status === 'APPROVED' ? <CheckCircle2 className="w-3 h-3 text-emerald-600" /> : <Clock className="w-3 h-3" />}
                    <span>{status === 'APPROVED' ? 'Verified' : status}</span>
                  </span>
                </div>

                <div className="font-serif text-base font-bold text-botani-text truncate">
                  {user.name}
                </div>
                <div className="text-xs text-botani-muted font-medium flex items-center justify-between">
                  <span>{user.role}</span>
                  <span className="font-mono text-[11px] truncate max-w-[150px]">{user.email}</span>
                </div>
              </div>
            )}

            {/* Navigation Options List */}
            <div className="p-4 flex-1 space-y-1.5">
              <div className="text-[10px] font-bold uppercase tracking-wider text-botani-muted px-3 py-1">
                Navigation
              </div>

              {/* Unauthenticated Links */}
              {!isAuthenticated && (
                <>
                  <button
                    onClick={() => handleNav('landing')}
                    className={`w-full px-4 py-3 rounded-xl text-left text-sm font-semibold transition-all flex items-center justify-between touch-target ${
                      currentScreen === 'landing'
                        ? 'bg-botani-green text-white shadow-sm'
                        : 'text-botani-text hover:bg-botani-bg'
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <Home className="w-4 h-4" />
                      <span>Home & Ecosystem</span>
                    </span>
                    <ChevronRight className="w-4 h-4 opacity-50" />
                  </button>

                  <button
                    onClick={() => handleNav('verify')}
                    className={`w-full px-4 py-3 rounded-xl text-left text-sm font-semibold transition-all flex items-center justify-between touch-target ${
                      currentScreen === 'verify'
                        ? 'bg-botani-green text-white shadow-sm'
                        : 'text-botani-text hover:bg-botani-bg'
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <QrCode className="w-4 h-4 text-botani-green" />
                      <span>Public QR Verifier</span>
                    </span>
                    <ChevronRight className="w-4 h-4 opacity-50" />
                  </button>

                  <button
                    onClick={() => handleNav('login')}
                    className={`w-full px-4 py-3 rounded-xl text-left text-sm font-semibold transition-all flex items-center justify-between touch-target ${
                      currentScreen === 'login'
                        ? 'bg-botani-green text-white shadow-sm'
                        : 'text-botani-text hover:bg-botani-bg'
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <Lock className="w-4 h-4" />
                      <span>Sign In to Portal</span>
                    </span>
                    <ChevronRight className="w-4 h-4 opacity-50" />
                  </button>

                  <button
                    onClick={() => handleNav('register')}
                    className={`w-full px-4 py-3 rounded-xl text-left text-sm font-semibold transition-all flex items-center justify-between touch-target ${
                      currentScreen === 'register'
                        ? 'bg-botani-green text-white shadow-sm'
                        : 'bg-botani-text text-white hover:bg-botani-green-dark'
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <Leaf className="w-4 h-4" />
                      <span>Register Stakeholder</span>
                    </span>
                    <ChevronRight className="w-4 h-4 opacity-50" />
                  </button>
                </>
              )}

              {/* Authenticated Links */}
              {isAuthenticated && user && (
                <>
                  <button
                    onClick={() => handleNav('dashboard')}
                    className={`w-full px-4 py-3 rounded-xl text-left text-sm font-semibold transition-all flex items-center justify-between touch-target ${
                      currentScreen === 'dashboard'
                        ? 'bg-botani-green text-white shadow-sm'
                        : 'text-botani-text hover:bg-botani-bg'
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <MapPin className="w-4 h-4" />
                      <span>{user.role} Dashboard</span>
                    </span>
                    <ChevronRight className="w-4 h-4 opacity-50" />
                  </button>

                  {(!user.role || user.role === 'Farmer' || user.role === 'Wild Collector') && (
                    <button
                      onClick={() => handleNav('new-batch')}
                      className={`w-full px-4 py-3 rounded-xl text-left text-sm font-semibold transition-all flex items-center justify-between touch-target ${
                        currentScreen === 'new-batch'
                          ? 'bg-botani-green text-white shadow-sm'
                          : 'text-botani-text hover:bg-botani-bg'
                      }`}
                    >
                      <span className="flex items-center gap-3">
                        <PlusCircle className="w-4 h-4 text-botani-green" />
                        <span>Register New Batch</span>
                      </span>
                      <ChevronRight className="w-4 h-4 opacity-50" />
                    </button>
                  )}

                  <button
                    onClick={() => handleNav('profile')}
                    className={`w-full px-4 py-3 rounded-xl text-left text-sm font-semibold transition-all flex items-center justify-between touch-target ${
                      currentScreen === 'profile'
                        ? 'bg-botani-green text-white shadow-sm'
                        : 'text-botani-text hover:bg-botani-bg'
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <UserIcon className="w-4 h-4" />
                      <span>Profile & KYC Status</span>
                    </span>
                    <ChevronRight className="w-4 h-4 opacity-50" />
                  </button>

                  <button
                    onClick={() => handleNav('verify')}
                    className={`w-full px-4 py-3 rounded-xl text-left text-sm font-semibold transition-all flex items-center justify-between touch-target ${
                      currentScreen === 'verify'
                        ? 'bg-botani-green text-white shadow-sm'
                        : 'text-botani-text hover:bg-botani-bg'
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <QrCode className="w-4 h-4 text-botani-green" />
                      <span>Public QR Verifier</span>
                    </span>
                    <ChevronRight className="w-4 h-4 opacity-50" />
                  </button>
                </>
              )}
            </div>

            {/* Drawer Footer with Logout button */}
            <div className="p-4 border-t border-botani-border space-y-3 bg-botani-surface">
              {isAuthenticated && (
                <button
                  onClick={handleLogout}
                  className="w-full py-3 px-4 rounded-xl border border-red-200 text-red-700 bg-red-50 hover:bg-red-100 font-semibold text-sm flex items-center justify-center gap-2 transition-all touch-target"
                >
                  <LogOut className="w-4 h-4 text-red-600" />
                  <span>Sign Out of FarmsGo</span>
                </button>
              )}

              <div className="text-center text-[10px] text-botani-muted">
                <span>FarmsGo Botanical Traceability</span> • <span>Ethereum Sepolia Anchored</span>
              </div>
            </div>

          </div>
        </div>
      )}
    </>
  );
};


