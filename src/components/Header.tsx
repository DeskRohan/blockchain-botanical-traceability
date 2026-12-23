import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext.js';
import { NotificationCenter } from './NotificationCenter.js';
import { WalletConnectButton } from './WalletConnectButton.js';
import { PwaInstallButton } from './PwaInstallButton.js';
import {
  Leaf,
  LogOut,
  User as UserIcon,
  LayoutDashboard,
  PlusCircle,
  ShieldCheck,
  Clock,
  CheckCircle2,
  Lock,
  QrCode,
  Menu,
  X,
  Home,
  ChevronRight,
} from 'lucide-react';

interface HeaderProps {
  currentScreen: string;
  onNavigate: (screen: string) => void;
  hasSidebar?: boolean;
}

const SCREEN_TITLES: Record<string, { title: string; subtitle: string }> = {
  dashboard: { title: 'Dashboard', subtitle: 'Supply-chain overview & active batches' },
  'new-batch': { title: 'Register Batch', subtitle: 'Issue geo-tagged harvest origin record' },
  'batch-details': { title: 'Batch Provenance', subtitle: 'Custody timeline & blockchain proofs' },
  profile: { title: 'Profile & KYC', subtitle: 'Account identity, wallet & verification' },
  'kyc-admin': { title: 'KYC Review Portal', subtitle: 'Stakeholder identity audit & approvals' },
  verify: { title: 'Public QR Verifier', subtitle: 'Independent Sepolia integrity verification' },
  landing: { title: 'FarmsGo', subtitle: 'Botanical Traceability & Verification' },
};

export const Header: React.FC<HeaderProps> = ({
  currentScreen,
  onNavigate,
  hasSidebar = false,
}) => {
  const { user, isAuthenticated, logout } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const isKycAdmin =
    isAuthenticated &&
    user &&
    (user.role === 'KYC Admin' || user.email === 'kyc@farmsgo.in' || user.isAdmin);
  const isSystemAdmin =
    isAuthenticated &&
    user &&
    (user.role === 'System Admin' || user.email === 'admin@farmsgo.in');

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
  } catch {
    // Ignore storage errors
  }

  const status = effectiveStatus;
  const pageMeta = SCREEN_TITLES[currentScreen] || {
    title: 'FarmsGo',
    subtitle: 'Botanical Traceability',
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileMenuOpen(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  useEffect(() => {
    document.body.style.overflow = mobileMenuOpen ? 'hidden' : '';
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
      <header className="sticky top-0 z-40 h-16 bg-white/95 backdrop-blur-md border-b border-botani-border transition-colors">
        <div
          className={`${
            hasSidebar ? 'px-4 sm:px-6 lg:px-8' : 'max-w-7xl mx-auto px-4 sm:px-6 md:px-10'
          } h-full flex items-center justify-between gap-3`}
        >
          {/* Left: Brand Logo (public / mobile) OR Page Title (desktop with sidebar) */}
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => handleNav('landing')}
              className={`flex items-center gap-2.5 group shrink-0 text-left ${
                hasSidebar ? 'lg:hidden' : ''
              }`}
            >
              <div className="relative w-9 h-9 rounded-xl bg-[#0053E2] text-white flex items-center justify-center shrink-0 shadow-sm">
                <Leaf className="w-[18px] h-[18px]" />
                <span
                  className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-[#FFC220] border-2 border-white"
                  aria-hidden="true"
                />
              </div>
              <div>
                <div className="font-brand text-xl sm:text-2xl font-bold tracking-wide flex items-center gap-2 leading-none">
                  <span>FarmsGo</span>
                  {isKycAdmin && (
                    <span className="hidden xs:inline px-2 py-0.5 rounded-md bg-[#0053E2]/10 text-[#0053E2] text-[10px] font-sans font-semibold uppercase tracking-wider">
                      KYC
                    </span>
                  )}
                </div>
                <div className="hidden sm:block text-[10px] uppercase tracking-wider text-[#66635C] font-medium mt-0.5">
                  {isKycAdmin ? 'Verification Unit' : 'Herbal Traceability'}
                </div>
              </div>
            </button>

            {hasSidebar && (
              <div className="hidden lg:block min-w-0">
                <div className="flex items-center gap-2.5">
                  <h1 className="font-serif text-lg font-bold text-[#302D2B] leading-tight truncate">
                    {isSystemAdmin && currentScreen === 'dashboard'
                      ? 'System Administration'
                      : pageMeta.title}
                  </h1>
                  {user?.role && (
                    <span className="px-2 py-0.5 rounded-md bg-[#F3F0E9] border border-botani-border text-[10px] font-semibold uppercase tracking-wider text-[#66635C] shrink-0">
                      {user.role}
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-[#66635C] truncate leading-tight">
                  {pageMeta.subtitle}
                </p>
              </div>
            )}
          </div>

          {/* Right: Actions Toolbar */}
          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            {/* Public / unauthenticated desktop navigation */}
            {!hasSidebar && !isAuthenticated && (
              <nav className="hidden md:flex items-center gap-1 mr-1">
                <button
                  type="button"
                  onClick={() => handleNav('verify')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors ${
                    currentScreen === 'verify'
                      ? 'bg-[#0053E2]/10 text-[#0053E2]'
                      : 'text-[#4A4742] hover:bg-[#F3F0E9] hover:text-[#302D2B]'
                  }`}
                >
                  <QrCode className="w-3.5 h-3.5 text-[#0053E2]" />
                  <span>Verify Product</span>
                </button>
                <div className="w-px h-4 bg-botani-border mx-1.5" />
                <button
                  type="button"
                  onClick={() => handleNav('login')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                    currentScreen === 'login'
                      ? 'text-[#0053E2] bg-[#0053E2]/10'
                      : 'text-[#302D2B] hover:bg-[#F3F0E9]'
                  }`}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => handleNav('register')}
                  className="px-3.5 py-1.5 rounded-lg text-xs font-semibold text-white bg-[#0053E2] hover:bg-[#003EB0] transition-colors flex items-center gap-1.5"
                >
                  <span>Register</span>
                </button>
              </nav>
            )}

            {/* Authenticated non-sidebar view (e.g., landing / verify while logged in) */}
            {!hasSidebar && isAuthenticated && user && (
              <nav className="hidden md:flex items-center gap-1.5 mr-1">
                <button
                  type="button"
                  onClick={() => handleNav(isKycAdmin ? 'kyc-admin' : 'dashboard')}
                  className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#0053E2] hover:bg-[#003EB0] text-white transition-colors flex items-center gap-1.5"
                >
                  <LayoutDashboard className="w-3.5 h-3.5" />
                  <span>Dashboard</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleNav('verify')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors flex items-center gap-1.5 ${
                    currentScreen === 'verify'
                      ? 'bg-[#0053E2]/10 border-[#0053E2]/30 text-[#0053E2]'
                      : 'border-botani-border text-[#302D2B] hover:bg-[#F3F0E9]'
                  }`}
                >
                  <QrCode className="w-3.5 h-3.5 text-[#0053E2]" />
                  <span>QR Verifier</span>
                </button>
                <button
                  type="button"
                  onClick={handleLogout}
                  title="Sign out"
                  aria-label="Sign out"
                  className="p-2 rounded-lg text-[#66635C] hover:text-red-600 hover:bg-red-50 transition-colors"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </nav>
            )}

            {/* Install App button (auto-hidden if installed or unsupported) */}
            <PwaInstallButton variant="desktop" />

            {/* MetaMask / Sepolia Wallet Control */}
            <WalletConnectButton />

            {/* Notification Center (authenticated users) */}
            {isAuthenticated && user && (
              <NotificationCenter userId={user.userId} onNavigate={onNavigate} />
            )}

            {/* Mobile Drawer Toggle */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className={`${
                hasSidebar ? 'lg:hidden' : 'md:hidden'
              } p-2 rounded-lg bg-white border border-botani-border hover:bg-[#F3F0E9] text-[#302D2B] transition-colors flex items-center justify-center touch-target`}
              aria-label={mobileMenuOpen ? 'Close Navigation Menu' : 'Open Navigation Menu'}
              aria-expanded={mobileMenuOpen}
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </header>

      {/* Responsive Slide-out Navigation Drawer */}
      {mobileMenuOpen && (
        <div
          className={`fixed inset-0 z-50 flex justify-end ${
            hasSidebar ? 'lg:hidden' : 'md:hidden'
          }`}
        >
          <div
            className="fixed inset-0 bg-[#302D2B]/40 backdrop-blur-[2px]"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />

          <div className="relative w-full max-w-xs sm:max-w-sm bg-white border-l border-botani-border h-full flex flex-col shadow-2xl z-10 overflow-y-auto safe-top safe-bottom">
            <div className="px-5 h-16 border-b border-botani-border flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="relative w-8 h-8 rounded-lg bg-[#0053E2] text-white flex items-center justify-center">
                  <Leaf className="w-4 h-4" />
                  <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-[#FFC220] border border-white" />
                </div>
                <div>
                  <div className="font-brand text-lg font-bold leading-tight">
                    FarmsGo
                  </div>
                  <div className="text-[10px] uppercase tracking-wider text-[#66635C]">
                    Menu
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="p-2 rounded-lg hover:bg-[#F3F0E9] text-[#66635C] hover:text-[#302D2B] transition-colors touch-target"
                aria-label="Close menu"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {isAuthenticated && user && (
              <div className="p-4 mx-4 mt-4 rounded-xl bg-[#FCFAF6] border border-botani-border space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-[#66635C]">
                    Signed in as
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded-md text-[10px] font-semibold flex items-center gap-1 ${
                      status === 'APPROVED'
                        ? 'bg-[#0053E2]/10 text-[#0053E2]'
                        : status === 'UNDER_REVIEW'
                        ? 'bg-[#FFC220]/25 text-[#302D2B]'
                        : 'bg-[#F3F0E9] text-[#66635C]'
                    }`}
                  >
                    {status === 'APPROVED' ? (
                      <CheckCircle2 className="w-3 h-3" />
                    ) : (
                      <Clock className="w-3 h-3" />
                    )}
                    <span>{status === 'APPROVED' ? 'Verified' : status}</span>
                  </span>
                </div>
                <div className="font-serif text-base font-bold text-[#302D2B] truncate">
                  {user.name}
                </div>
                <div className="text-xs text-[#66635C] flex items-center justify-between gap-2">
                  <span className="truncate">{user.role}</span>
                  <span className="font-mono text-[10px] truncate">{user.email}</span>
                </div>
              </div>
            )}

            <div className="p-4 flex-1 space-y-1">
              <div className="text-[10px] font-semibold uppercase tracking-widest text-[#827F77] px-3 py-1.5">
                Navigation
              </div>

              {!isAuthenticated || !user ? (
                <>
                  <button
                    type="button"
                    onClick={() => handleNav('landing')}
                    className={`w-full px-3.5 py-2.5 rounded-xl text-left text-sm font-medium transition-colors flex items-center justify-between touch-target ${
                      currentScreen === 'landing'
                        ? 'bg-[#0053E2] text-white'
                        : 'text-[#302D2B] hover:bg-[#F3F0E9]'
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <Home className="w-4 h-4" />
                      <span>Home &amp; Ecosystem</span>
                    </span>
                    <ChevronRight className="w-4 h-4 opacity-50" />
                  </button>

                  <button
                    type="button"
                    onClick={() => handleNav('verify')}
                    className={`w-full px-3.5 py-2.5 rounded-xl text-left text-sm font-medium transition-colors flex items-center justify-between touch-target ${
                      currentScreen === 'verify'
                        ? 'bg-[#0053E2] text-white'
                        : 'text-[#302D2B] hover:bg-[#F3F0E9]'
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <QrCode className="w-4 h-4" />
                      <span>Public QR Verifier</span>
                    </span>
                    <ChevronRight className="w-4 h-4 opacity-50" />
                  </button>

                  <button
                    type="button"
                    onClick={() => handleNav('login')}
                    className={`w-full px-3.5 py-2.5 rounded-xl text-left text-sm font-medium transition-colors flex items-center justify-between touch-target ${
                      currentScreen === 'login'
                        ? 'bg-[#0053E2] text-white'
                        : 'text-[#302D2B] hover:bg-[#F3F0E9]'
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <Lock className="w-4 h-4" />
                      <span>Sign In</span>
                    </span>
                    <ChevronRight className="w-4 h-4 opacity-50" />
                  </button>

                  <button
                    type="button"
                    onClick={() => handleNav('register')}
                    className="w-full px-3.5 py-2.5 rounded-xl text-left text-sm font-semibold bg-[#0053E2] hover:bg-[#003EB0] text-white transition-colors flex items-center justify-between touch-target mt-2"
                  >
                    <span className="flex items-center gap-3">
                      <Leaf className="w-4 h-4" />
                      <span>Register Stakeholder</span>
                    </span>
                    <ChevronRight className="w-4 h-4 opacity-70" />
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => handleNav(isKycAdmin ? 'kyc-admin' : 'dashboard')}
                    className={`w-full px-3.5 py-2.5 rounded-xl text-left text-sm font-medium transition-colors flex items-center justify-between touch-target ${
                      currentScreen === 'dashboard' || currentScreen === 'kyc-admin'
                        ? 'bg-[#0053E2] text-white'
                        : 'text-[#302D2B] hover:bg-[#F3F0E9]'
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      {isKycAdmin ? (
                        <ShieldCheck className="w-4 h-4" />
                      ) : (
                        <LayoutDashboard className="w-4 h-4" />
                      )}
                      <span>{isKycAdmin ? 'KYC Review Portal' : `${user.role} Dashboard`}</span>
                    </span>
                    <ChevronRight className="w-4 h-4 opacity-50" />
                  </button>

                  {!isKycAdmin &&
                    (!user.role || user.role === 'Farmer' || user.role === 'Wild Collector') && (
                      <button
                        type="button"
                        onClick={() => handleNav('new-batch')}
                        className={`w-full px-3.5 py-2.5 rounded-xl text-left text-sm font-medium transition-colors flex items-center justify-between touch-target ${
                          currentScreen === 'new-batch'
                            ? 'bg-[#0053E2] text-white'
                            : 'text-[#302D2B] hover:bg-[#F3F0E9]'
                        }`}
                      >
                        <span className="flex items-center gap-3">
                          <PlusCircle className="w-4 h-4" />
                          <span>Register New Batch</span>
                        </span>
                        <ChevronRight className="w-4 h-4 opacity-50" />
                      </button>
                    )}

                  {!isKycAdmin && (
                    <button
                      type="button"
                      onClick={() => handleNav('profile')}
                      className={`w-full px-3.5 py-2.5 rounded-xl text-left text-sm font-medium transition-colors flex items-center justify-between touch-target ${
                        currentScreen === 'profile'
                          ? 'bg-[#0053E2] text-white'
                          : 'text-[#302D2B] hover:bg-[#F3F0E9]'
                      }`}
                    >
                      <span className="flex items-center gap-3">
                        <UserIcon className="w-4 h-4" />
                        <span>Profile &amp; KYC Status</span>
                      </span>
                      <ChevronRight className="w-4 h-4 opacity-50" />
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => handleNav('verify')}
                    className={`w-full px-3.5 py-2.5 rounded-xl text-left text-sm font-medium transition-colors flex items-center justify-between touch-target ${
                      currentScreen === 'verify'
                        ? 'bg-[#0053E2] text-white'
                        : 'text-[#302D2B] hover:bg-[#F3F0E9]'
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <QrCode className="w-4 h-4" />
                      <span>Public QR Verifier</span>
                    </span>
                    <ChevronRight className="w-4 h-4 opacity-50" />
                  </button>

                  {!isKycAdmin && (
                    <button
                      type="button"
                      onClick={() => handleNav('landing')}
                      className={`w-full px-3.5 py-2.5 rounded-xl text-left text-sm font-medium transition-colors flex items-center justify-between touch-target ${
                        currentScreen === 'landing'
                          ? 'bg-[#0053E2] text-white'
                          : 'text-[#302D2B] hover:bg-[#F3F0E9]'
                      }`}
                    >
                      <span className="flex items-center gap-3">
                        <Home className="w-4 h-4" />
                        <span>Overview</span>
                      </span>
                      <ChevronRight className="w-4 h-4 opacity-50" />
                    </button>
                  )}
                </>
              )}
            </div>

            <div className="p-4 border-t border-botani-border space-y-2.5 bg-[#FCFAF6]">
              <PwaInstallButton variant="mobile" onAction={() => setMobileMenuOpen(false)} />

              {isAuthenticated && (
                <button
                  type="button"
                  onClick={handleLogout}
                  className="w-full py-2.5 px-4 rounded-xl border border-red-200 text-red-700 bg-white hover:bg-red-50 font-semibold text-sm flex items-center justify-center gap-2 transition-colors touch-target"
                >
                  <LogOut className="w-4 h-4" />
                  <span>{isKycAdmin ? 'Exit KYC Portal' : 'Sign Out'}</span>
                </button>
              )}

              <div className="text-center text-[10px] text-[#66635C]">
                FarmsGo • Ethereum Sepolia Traceability
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
