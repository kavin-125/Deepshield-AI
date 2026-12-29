import { X } from 'lucide-react';
import { AppShell } from './components/AppShell';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AppProvider, useApp } from './context/AppContext';
import { AuthPage } from './pages/AuthPage';
import { DashboardPage } from './pages/DashboardPage';
import { HistoryPage } from './pages/HistoryPage';
import { ImageAnalysisPage } from './pages/ImageAnalysisPage';
import { LandingPage } from './pages/LandingPage';
import { ResultsPage } from './pages/ResultsPage';
import { SettingsPage } from './pages/SettingsPage';
import { VideoAnalysisPage } from './pages/VideoAnalysisPage';

const PROTECTED_ROUTES = new Set([
  'dashboard',
  'analyze-image',
  'analyze-video',
  'results',
  'history',
  'settings',
]);

function RouterView() {
  const { route, authReady, user, isDemoSession, toast, clearToast } = useApp();

  const isAuthenticated = Boolean(user) || isDemoSession;

  let content = <LandingPage />;

  if (route === 'landing') {
    content = <LandingPage />;
  } else if (route === 'login' || route === 'register' || route === 'forgot-password') {
    content = <AuthPage />;
  } else if (PROTECTED_ROUTES.has(route)) {
    if (!authReady) {
      content = (
        <div className="min-h-screen bg-[#060C18] flex items-center justify-center text-sm text-slate-400">
          Initializing DeepShield AI workspace...
        </div>
      );
    } else if (!isAuthenticated) {
      content = <AuthPage />;
    } else {
      content = (
        <AppShell>
          {route === 'dashboard' && <DashboardPage />}
          {route === 'analyze-image' && <ImageAnalysisPage />}
          {route === 'analyze-video' && <VideoAnalysisPage />}
          {route === 'results' && <ResultsPage />}
          {route === 'history' && <HistoryPage />}
          {route === 'settings' && <SettingsPage />}
        </AppShell>
      );
    }
  }

  return (
    <>
      {content}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed bottom-5 right-5 z-50 max-w-sm rounded-xl border px-4 py-3 shadow-xl flex items-start gap-3 text-xs leading-relaxed backdrop-blur-md ${
            toast.type === 'success'
              ? 'bg-[#091A18]/95 border-emerald-400/35 text-emerald-200'
              : toast.type === 'error'
              ? 'bg-[#1B0D12]/95 border-red-400/35 text-red-200'
              : 'bg-[#0B1528]/95 border-cyan-400/30 text-slate-200'
          }`}
        >
          <span className="flex-1">{toast.message}</span>
          <button
            type="button"
            onClick={clearToast}
            aria-label="Dismiss notification"
            className="text-slate-400 hover:text-white cursor-pointer shrink-0"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppProvider>
        <RouterView />
      </AppProvider>
    </ErrorBoundary>
  );
}
