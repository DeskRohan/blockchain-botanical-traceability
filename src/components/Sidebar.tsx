import React from 'react';
import { useAuth } from '../context/AuthContext.js';
import { PwaInstallButton } from './PwaInstallButton.js';
import {
  Leaf,
  LayoutDashboard,
  PlusCircle,
  User as UserIcon,
  QrCode,
  ShieldCheck,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  CheckCircle2,
  Clock,
  ShieldAlert,
  Home,
  Link2,
} from 'lucide-react';

interface SidebarProps {
  currentScreen: string;
  onNavigate: (screen: string) => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  currentScreen,
  onNavigate,
  collapsed,
  onToggleCollapse,
}) => {
  const { user, logout } = useAuth();

  if (!user) return null;

  const isKycAdmin =
    user.role === 'KYC Admin' || user.email === 'kyc@farmsgo.in' || Boolean(user.isAdmin);
  const isSystemAdmin = user.role === 'System Admin' || user.email === 'admin@farmsgo.in';
  const isFarmerOrCollector =
    !user.role || user.role === 'Farmer' || user.role === 'Wild Collector';

  let effectiveStatus = user.verificationStatus || 'NOT_SUBMITTED';
  try {
    const kycMapRaw = localStorage.getItem('farmsgo_kyc_statuses') || '{}';
    const kycMap = JSON.parse(kycMapRaw);
    const override =
      (user.userId && kycMap[user.userId]) ||
      (user.email && kycMap[user.email.trim().toLowerCase()]);
    if (override?.verificationStatus) {
      effectiveStatus = override.verificationStatus;
    }
  } catch {
    // Ignore malformed local storage
  }

  const initials = (user.name || 'FG')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('');

  const navItemClass = (active: boolean) =>
    `w-full flex items-center ${collapsed ? 'justify-center px-0' : 'px-3'} py-2.5 rounded-xl text-[13px] font-medium transition-all group relative ${
      active
        ? 'bg-[#0053E2] text-white shadow-sm'
        : 'text-[#4A4742] hover:bg-[#F3F0E9] hover:text-[#302D2B]'
    }`;

  return (
    <aside
      aria-label="Primary navigation"
      className={`hidden lg:flex flex-col shrink-0 bg-white border-r border-botani-border fixed inset-y-0 left-0 z-30 transition-[width] duration-200 ${
        collapsed ? 'w-[76px]' : 'w-[256px]'
      }`}
    >
      {/* Brand header */}
      <div
        className={`h-16 border-b border-botani-border flex items-center ${
          collapsed ? 'justify-center px-2' : 'justify-between px-4'
        }`}
      >
        <button
          type="button"
          onClick={() => onNavigate('landing')}
          className="flex items-center gap-2.5 min-w-0 text-left group"
          title="FarmsGo Home"
        >
          <div className="relative w-9 h-9 rounded-xl bg-[#0053E2] text-white flex items-center justify-center shrink-0 shadow-sm">
            <Leaf className="w-[18px] h-[18px]" />
            <span
              className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-[#FFC220] border-2 border-white"
              aria-hidden="true"
            />
          </div>
          {!collapsed && (
            <div className="min-w-0">
              <div className="font-brand text-xl font-bold tracking-wide leading-tight truncate">
                FarmsGo
              </div>
              <div className="text-[10px] font-semibold uppercase tracking-wider text-[#66635C] truncate">
                {isKycAdmin
                  ? 'KYC Audit Portal'
                  : isSystemAdmin
                  ? 'Admin Console'
                  : 'Traceability'}
              </div>
            </div>
          )}
        </button>

        {!collapsed && (
          <button
            type="button"
            onClick={onToggleCollapse}
            title="Collapse sidebar"
            aria-label="Collapse sidebar"
            className="p-1.5 rounded-lg text-[#66635C] hover:text-[#302D2B] hover:bg-[#F3F0E9] transition-colors shrink-0"
          >
            <PanelLeftClose className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Expand trigger when collapsed */}
      {collapsed && (
        <div className="px-2 pt-3 flex justify-center">
          <button
            type="button"
            onClick={onToggleCollapse}
            title="Expand sidebar"
            aria-label="Expand sidebar"
            className="p-2 rounded-lg text-[#66635C] hover:text-[#302D2B] hover:bg-[#F3F0E9] transition-colors"
          >
            <PanelLeftOpen className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Navigation sections */}
      <nav className="flex-1 overflow-y-auto px-3 py-5 space-y-6 custom-scrollbar">
        {isKycAdmin ? (
          <div className="space-y-1">
            {!collapsed && (
              <div className="px-3 mb-2 text-[10px] font-semibold uppercase tracking-widest text-[#827F77]">
                Audit Unit
              </div>
            )}
            <button
              type="button"
              onClick={() => onNavigate('kyc-admin')}
              title="KYC Verification Panel"
              className={navItemClass(
                currentScreen === 'kyc-admin' || currentScreen === 'dashboard'
              )}
            >
              <ShieldCheck className="w-4 h-4 shrink-0" />
              {!collapsed && <span className="ml-2.5 truncate">KYC Review Portal</span>}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('verify')}
              title="Public QR Verifier"
              className={navItemClass(currentScreen === 'verify')}
            >
              <QrCode className="w-4 h-4 shrink-0" />
              {!collapsed && <span className="ml-2.5 truncate">Public QR Verifier</span>}
            </button>
          </div>
        ) : (
          <>
            <div className="space-y-1">
              {!collapsed && (
                <div className="px-3 mb-2 text-[10px] font-semibold uppercase tracking-widest text-[#827F77]">
                  Workspace
                </div>
              )}

              <button
                type="button"
                onClick={() => onNavigate('dashboard')}
                title="Dashboard"
                className={navItemClass(
                  currentScreen === 'dashboard' || currentScreen === 'batch-details'
                )}
              >
                <LayoutDashboard className="w-4 h-4 shrink-0" />
                {!collapsed && (
                  <span className="ml-2.5 truncate">
                    {isSystemAdmin ? 'Admin Console' : 'Dashboard'}
                  </span>
                )}
              </button>

              {isSystemAdmin && (
                <button
                  type="button"
                  onClick={() => onNavigate('blockchain-explorer')}
                  title="Blockchain Explorer"
                  className={navItemClass(currentScreen === 'blockchain-explorer')}
                >
                  <Link2 className="w-4 h-4 shrink-0" />
                  {!collapsed && <span className="ml-2.5 truncate">Blockchain Explorer</span>}
                </button>
              )}

              {isFarmerOrCollector && (
                <button
                  type="button"
                  onClick={() => onNavigate('new-batch')}
                  title="Register Batch"
                  className={navItemClass(currentScreen === 'new-batch')}
                >
                  <PlusCircle className="w-4 h-4 shrink-0" />
                  {!collapsed && <span className="ml-2.5 truncate">Register Batch</span>}
                </button>
              )}

              <button
                type="button"
                onClick={() => onNavigate('landing')}
                title="Ecosystem Overview"
                className={navItemClass(currentScreen === 'landing')}
              >
                <Home className="w-4 h-4 shrink-0" />
                {!collapsed && <span className="ml-2.5 truncate">Overview</span>}
              </button>
            </div>

            <div className="space-y-1">
              {!collapsed && (
                <div className="px-3 mb-2 text-[10px] font-semibold uppercase tracking-widest text-[#827F77]">
                  Compliance
                </div>
              )}

              <button
                type="button"
                onClick={() => onNavigate('profile')}
                title="Profile & KYC"
                className={navItemClass(currentScreen === 'profile')}
              >
                <UserIcon className="w-4 h-4 shrink-0" />
                {!collapsed && <span className="ml-2.5 truncate">Profile &amp; KYC</span>}
              </button>

              <button
                type="button"
                onClick={() => onNavigate('verify')}
                title="Public QR Verifier"
                className={navItemClass(currentScreen === 'verify')}
              >
                <QrCode className="w-4 h-4 shrink-0" />
                {!collapsed && <span className="ml-2.5 truncate">QR Verifier</span>}
              </button>
            </div>
          </>
        )}
      </nav>

      {/* Bottom account panel */}
      <div className="p-3 border-t border-botani-border bg-[#FCFAF6] space-y-2.5">
        {!collapsed && <PwaInstallButton variant="mobile" />}

        <div
          className={`flex items-center ${
            collapsed ? 'justify-center' : 'gap-2.5 px-2 py-1.5'
          } rounded-xl bg-white border border-botani-border`}
        >
          <div
            className="w-8 h-8 rounded-lg bg-[#0053E2]/10 text-[#0053E2] font-semibold text-xs flex items-center justify-center shrink-0"
            title={user.name}
          >
            {initials || 'FG'}
          </div>
          {!collapsed && (
            <div className="min-w-0 flex-1">
              <div className="text-xs font-semibold text-[#302D2B] truncate flex items-center gap-1">
                <span className="truncate">{user.name}</span>
                {effectiveStatus === 'APPROVED' ? (
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#0053E2] shrink-0" />
                ) : effectiveStatus === 'UNDER_REVIEW' ? (
                  <Clock className="w-3.5 h-3.5 text-[#B45309] shrink-0" />
                ) : (
                  <ShieldAlert className="w-3.5 h-3.5 text-[#A3AA98] shrink-0" />
                )}
              </div>
              <div className="text-[10px] text-[#66635C] truncate">{user.role}</div>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={logout}
          title={isKycAdmin ? 'Exit KYC Portal' : 'Sign Out'}
          className={`w-full flex items-center justify-center gap-2 ${
            collapsed ? 'py-2' : 'py-2 px-3'
          } rounded-xl border border-botani-border bg-white hover:bg-red-50 hover:border-red-200 text-[#66635C] hover:text-red-700 text-xs font-semibold transition-colors`}
        >
          <LogOut className="w-3.5 h-3.5 shrink-0" />
          {!collapsed && <span>{isKycAdmin ? 'Exit Portal' : 'Sign Out'}</span>}
        </button>
      </div>
    </aside>
  );
};
