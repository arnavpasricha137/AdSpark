import type { User } from 'firebase/auth';
import {
  Building2,
  CalendarDays,
  Cloud,
  FolderKanban,
  HardDrive,
  LayoutDashboard,
  LogIn,
  LogOut,
  PlusCircle,
  Share2,
  X,
} from 'lucide-react';
import type { ActiveRoute, BusinessProfile } from '../types/campaign';

interface SidebarProps {
  activeRoute: ActiveRoute;
  onNavigate: (route: ActiveRoute) => void;
  campaignCount: number;
  business: BusinessProfile;
  user: User | null;
  authLoading: boolean;
  cloudSyncState: 'local' | 'syncing' | 'connected' | 'error';
  onSignIn: () => void;
  onSignOut: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export function Sidebar({
  activeRoute,
  onNavigate,
  campaignCount,
  business,
  user,
  authLoading,
  cloudSyncState,
  onSignIn,
  onSignOut,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const navItems: {
    id: ActiveRoute;
    label: string;
    icon: typeof LayoutDashboard;
    count?: number;
  }[] = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'create', label: 'New Campaign', icon: PlusCircle },
    { id: 'campaigns', label: 'Campaigns', icon: FolderKanban, count: campaignCount },
    { id: 'calendar', label: '7-Day Calendar', icon: CalendarDays },
    { id: 'onboarding', label: 'Business Profile', icon: Building2 },
    { id: 'integrations', label: 'Facebook Integration', icon: Share2 },
  ];

  const handleNav = (id: ActiveRoute) => {
    onNavigate(id);
    onCloseMobile();
  };

  const sidebarContent = (
    <div className="flex flex-col h-full bg-white border-r border-slate-200 w-[264px]">
      {/* Brand Header */}
      <div className="h-16 px-5 flex items-center justify-between border-b border-slate-200 shrink-0">
        <button
          type="button"
          onClick={() => handleNav('overview')}
          className="flex items-center gap-2.5 text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-indigo-600 rounded"
        >
          <span className="w-8 h-8 rounded-lg bg-slate-900 text-white flex items-center justify-center shrink-0">
            <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" aria-hidden="true">
              <path
                d="M13.5 3L5.5 13.5H12L10.5 21L18.5 10.5H12L13.5 3Z"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </span>
          <span className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap">
            AdSpark AI
          </span>
        </button>

        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close navigation menu"
          className="lg:hidden p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Active Business Summary */}
      <div className="px-5 py-4 border-b border-slate-100">
        <p className="text-[11px] font-medium text-slate-500 mb-1">Active Business</p>
        <button
          type="button"
          onClick={() => handleNav('onboarding')}
          className="w-full text-left group cursor-pointer"
        >
          <p className="text-sm font-semibold text-slate-900 truncate group-hover:text-indigo-700 transition-colors">
            {business.businessName}
          </p>
          <p className="text-xs text-slate-500 truncate mt-0.5">
            {business.city}, {business.state}
            {business.isSample ? ' · Sample Profile' : ''}
          </p>
        </button>
      </div>

      {/* Primary Navigation */}
      <nav aria-label="Workspace navigation" className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeRoute === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNav(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-indigo-600 ${
                isActive
                  ? 'bg-indigo-50 text-indigo-800'
                  : 'text-slate-600 hover:bg-slate-100/80 hover:text-slate-900'
              }`}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <Icon
                  className={`w-4 h-4 shrink-0 ${
                    isActive ? 'text-indigo-700' : 'text-slate-400'
                  }`}
                />
                <span className="truncate">{item.label}</span>
              </span>
              {typeof item.count === 'number' && (
                <span
                  className={`text-xs font-mono tabular-nums ${
                    isActive ? 'text-indigo-700 font-semibold' : 'text-slate-400'
                  }`}
                >
                  {item.count}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Account & Storage Footer */}
      <div className="p-4 border-t border-slate-200 bg-slate-50/70 shrink-0">
        {user ? (
          <div className="space-y-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-full bg-indigo-700 text-white flex items-center justify-center text-xs font-semibold shrink-0">
                {(user.displayName || user.email || 'U').charAt(0).toUpperCase()}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold text-slate-900 truncate">
                  {user.displayName || 'Workspace Operator'}
                </p>
                <p className="text-[11px] text-slate-500 truncate">{user.email}</p>
              </div>
            </div>
            <div className="flex items-center justify-between text-[11px] text-slate-600 pt-2 border-t border-slate-200/80">
              <span
                className={`inline-flex items-center gap-1.5 font-medium ${
                  cloudSyncState === 'error'
                    ? 'text-rose-700'
                    : cloudSyncState === 'connected'
                      ? 'text-emerald-700'
                      : 'text-slate-600'
                }`}
              >
                <Cloud className="w-3.5 h-3.5" />
                {cloudSyncState === 'syncing'
                  ? 'Syncing Firestore...'
                  : cloudSyncState === 'error'
                    ? 'Firestore Sync Error'
                    : 'Firestore Connected'}
              </span>
              <button
                type="button"
                onClick={onSignOut}
                className="inline-flex items-center gap-1 text-slate-600 hover:text-slate-900 font-medium cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                Sign out
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-2.5">
            <div className="flex items-center gap-1.5 text-[11px] text-slate-600">
              <HardDrive className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span>Local browser storage active</span>
            </div>
            <button
              type="button"
              disabled={authLoading}
              onClick={onSignIn}
              className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-60 transition-colors cursor-pointer"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>{authLoading ? 'Connecting...' : 'Sign in with Google'}</span>
            </button>
            <p className="text-[11px] text-slate-500 leading-snug">
              Sign in to save profiles & campaigns across devices in Firestore.
            </p>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop fixed sidebar */}
      <aside className="hidden lg:block shrink-0 h-screen sticky top-0">{sidebarContent}</aside>

      {/* Mobile slide-over sidebar */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-[1px]"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 h-full">{sidebarContent}</div>
        </div>
      )}
    </>
  );
}
