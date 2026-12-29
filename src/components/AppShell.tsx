import { useState, type ReactNode } from 'react';
import {
  Clock,
  FileImage,
  FileVideo,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { AppRoute } from '../types/deepshield';
import { DeepShieldLogo } from './Logo';

interface NavItem {
  route: AppRoute;
  label: string;
  icon: typeof LayoutDashboard;
}

const NAV_ITEMS: NavItem[] = [
  { route: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { route: 'analyze-image', label: 'Image Analysis', icon: FileImage },
  { route: 'analyze-video', label: 'Video Analysis', icon: FileVideo },
  { route: 'history', label: 'History', icon: Clock },
  { route: 'settings', label: 'Settings', icon: Settings },
];

const ROUTE_TITLES: Record<AppRoute, string> = {
  landing: 'Overview',
  login: 'Sign In',
  register: 'Create Account',
  'forgot-password': 'Reset Password',
  dashboard: 'Dashboard',
  'analyze-image': 'Image Analysis',
  'analyze-video': 'Video Analysis',
  results: 'Analysis Results',
  history: 'Analysis History',
  settings: 'Settings',
};

export function AppShell({ children }: { children: ReactNode }) {
  const {
    route,
    navigate,
    mode,
    setMode,
    profile,
    user,
    isDemoSession,
    resendVerificationEmail,
    logout,
  } = useApp();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleNav = (target: AppRoute) => {
    navigate(target);
    setMobileOpen(false);
  };

  const renderSidebarContent = () => (
    <div className="flex flex-col h-full bg-[#091122] border-r border-slate-800/80">
      <div className="h-16 px-5 flex items-center justify-between border-b border-slate-800/70">
        <button
          type="button"
          onClick={() => handleNav('landing')}
          className="cursor-pointer"
          aria-label="Go to DeepShield AI home"
        >
          <DeepShieldLogo />
        </button>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="lg:hidden p-1.5 text-slate-400 hover:text-white cursor-pointer"
          aria-label="Close navigation"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 px-3 py-5 space-y-1" aria-label="Workspace navigation">
        {NAV_ITEMS.map(({ route: itemRoute, label, icon: Icon }) => {
          const active = route === itemRoute || (route === 'results' && itemRoute === 'history');
          return (
            <button
              key={itemRoute}
              type="button"
              onClick={() => handleNav(itemRoute)}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                active
                  ? 'bg-cyan-400/12 text-cyan-300 border border-cyan-400/25'
                  : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/50 border border-transparent'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{label}</span>
            </button>
          );
        })}
      </nav>

      <div className="p-4 border-t border-slate-800/70 space-y-3">
        <div className="px-2">
          <div className="text-sm font-medium text-slate-100 truncate">
            {profile?.displayName || user?.displayName || 'Researcher'}
          </div>
          <div className="text-xs text-slate-400 truncate mt-0.5">
            {profile?.email || user?.email || ''}
          </div>
        </div>
        <button
          type="button"
          onClick={logout}
          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm text-slate-400 hover:text-white hover:bg-slate-800/60 transition-colors cursor-pointer"
        >
          <LogOut className="w-4 h-4 shrink-0" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#060C18] text-slate-100 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        {renderSidebarContent()}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative w-72 max-w-[82vw] h-full z-10">
            {renderSidebarContent()}
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 h-16 bg-[#060C18]/90 backdrop-blur-md border-b border-slate-800/80 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-lg text-slate-300 hover:bg-slate-800/70 cursor-pointer"
              aria-label="Open navigation menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-slate-500 hidden sm:inline whitespace-nowrap">Workspace</span>
              <span className="text-slate-600 hidden sm:inline">/</span>
              <h1 className="font-display font-semibold text-slate-100 truncate">
                {ROUTE_TITLES[route]}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div
              className="flex items-center p-1 rounded-lg bg-[#0B1528] border border-slate-700/70"
              role="group"
              aria-label="Operating mode selector"
            >
              <button
                type="button"
                onClick={() => setMode('demo')}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  mode === 'demo'
                    ? 'bg-amber-500/20 text-amber-300 border border-amber-400/35'
                    : 'text-slate-400 hover:text-slate-200 border border-transparent'
                }`}
              >
                DEMO
              </button>
              <button
                type="button"
                onClick={() => setMode('production')}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  mode === 'production'
                    ? 'bg-cyan-400/20 text-cyan-300 border border-cyan-400/35'
                    : 'text-slate-400 hover:text-slate-200 border border-transparent'
                }`}
              >
                Production AI
              </button>
            </div>
          </div>
        </header>

        {/* Unverified email reminder banner for real email/password users */}
        {user && !user.emailVerified && !isDemoSession && (
          <div className="px-4 sm:px-6 lg:px-8 py-2.5 bg-amber-500/10 border-b border-amber-400/25 flex flex-wrap items-center justify-between gap-3 text-xs text-amber-200">
            <span>
              Verify your email ({user.email}) to enable persistent Firestore history writes and profile updates.
            </span>
            <button
              type="button"
              onClick={resendVerificationEmail}
              className="font-semibold text-amber-300 underline hover:text-amber-100 cursor-pointer whitespace-nowrap"
            >
              Resend Verification Email
            </button>
          </div>
        )}

        {/* Explicit DEMO Mode disclosure bar */}
        {mode === 'demo' && (
          <div className="px-4 sm:px-6 lg:px-8 py-2 bg-[#0B1528]/80 border-b border-slate-800/70 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
            <span>
              <strong className="text-amber-300 font-semibold">DEMO Mode active:</strong> Displays clearly labelled sample fixtures for UI evaluation. No fabricated predictions are generated for live uploads.
            </span>
            <button
              type="button"
              onClick={() => setMode('production')}
              className="text-cyan-400 hover:text-cyan-300 font-medium whitespace-nowrap cursor-pointer"
            >
              Check Production AI
            </button>
          </div>
        )}

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1280px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
