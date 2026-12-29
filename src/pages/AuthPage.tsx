import { useState, type FormEvent } from 'react';
import { ArrowLeft, CheckCircle2, Mail, ShieldCheck } from 'lucide-react';
import { DeepShieldLogo } from '../components/Logo';
import { useApp } from '../context/AppContext';

export function AuthPage() {
  const {
    route,
    navigate,
    signInWithGoogle,
    signInEmail,
    registerEmail,
    resetPassword,
    enterDemoPreview,
  } = useApp();

  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  const isLogin = route === 'login';
  const isRegister = route === 'register';
  const isForgot = route === 'forgot-password';

  const formatAuthError = (err: unknown): string => {
    const raw = err instanceof Error ? err.message : String(err);
    if (raw.includes('auth/operation-not-allowed')) {
      return 'Email/Password sign-in is not yet enabled in the Firebase Console. Use Google Sign-In or enable Email/Password under Firebase Authentication → Sign-in method.';
    }
    if (raw.includes('auth/invalid-credential') || raw.includes('auth/wrong-password') || raw.includes('auth/user-not-found')) {
      return 'Invalid email address or password.';
    }
    if (raw.includes('auth/email-already-in-use')) {
      return 'An account with this email already exists.';
    }
    if (raw.includes('auth/weak-password')) {
      return 'Password must be at least 6 characters.';
    }
    if (raw.includes('auth/popup-closed-by-user')) {
      return 'Sign-in popup was closed before completing authentication.';
    }
    return raw.replace(/^Firebase:\s*/i, '');
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setInfo('');
    setBusy(true);
    try {
      if (isForgot) {
        if (!email.trim()) throw new Error('Please enter your email address.');
        await resetPassword(email);
        setInfo('Password reset email dispatched if an account exists for that address.');
      } else if (isRegister) {
        if (displayName.trim().length < 2) throw new Error('Please enter your full name (at least 2 characters).');
        if (password.length < 6) throw new Error('Password must be at least 6 characters.');
        await registerEmail(displayName, email, password);
      } else {
        await signInEmail(email, password);
      }
    } catch (err) {
      setError(formatAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleGoogle = async () => {
    setError('');
    setInfo('');
    setBusy(true);
    try {
      await signInWithGoogle();
    } catch (err) {
      setError(formatAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#060C18] subtle-grid flex flex-col">
      <header className="h-16 px-6 max-w-[1200px] w-full mx-auto flex items-center justify-between">
        <button
          type="button"
          onClick={() => navigate('landing')}
          className="inline-flex items-center gap-2 text-sm text-slate-400 hover:text-white transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Overview</span>
        </button>
        <DeepShieldLogo />
      </header>

      <main className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="glass-surface rounded-2xl w-full max-w-md p-8">
          <div className="mb-7">
            <h1 className="font-display text-2xl font-bold text-white tracking-tight">
              {isForgot ? 'Reset your password' : isRegister ? 'Create your account' : 'Sign in to DeepShield AI'}
            </h1>
            <p className="text-sm text-slate-400 mt-1.5">
              {isForgot
                ? 'Enter your account email to receive a Firebase password reset link.'
                : 'Access protected analysis dashboards, history, and PDF reporting.'}
            </p>
          </div>

          {error && (
            <div className="mb-5 p-3.5 rounded-lg bg-red-500/10 border border-red-400/30 text-xs text-red-200 leading-relaxed">
              {error}
            </div>
          )}

          {info && (
            <div className="mb-5 p-3.5 rounded-lg bg-emerald-500/10 border border-emerald-400/30 text-xs text-emerald-200 flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{info}</span>
            </div>
          )}

          {!isForgot && (
            <>
              <button
                type="button"
                disabled={busy}
                onClick={handleGoogle}
                className="w-full py-2.5 px-4 rounded-lg bg-white text-slate-900 font-semibold text-sm hover:bg-slate-100 transition-colors flex items-center justify-center gap-2.5 disabled:opacity-60 cursor-pointer"
              >
                <ShieldCheck className="w-4 h-4 text-cyan-600" />
                <span>Continue with Google</span>
              </button>

              <div className="my-5 flex items-center gap-3 text-xs text-slate-500">
                <div className="h-px flex-1 bg-slate-800" />
                <span>or with email</span>
                <div className="h-px flex-1 bg-slate-800" />
              </div>
            </>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {isRegister && (
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5" htmlFor="auth-name">
                  Full Name
                </label>
                <input
                  id="auth-name"
                  type="text"
                  required
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Dr. Maya Patel"
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#070E1C] border border-slate-700/80 text-sm text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5" htmlFor="auth-email">
                Email Address
              </label>
              <input
                id="auth-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="researcher@university.edu"
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#070E1C] border border-slate-700/80 text-sm text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
              />
            </div>

            {!isForgot && (
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-medium text-slate-300" htmlFor="auth-password">
                    Password
                  </label>
                  {isLogin && (
                    <button
                      type="button"
                      onClick={() => navigate('forgot-password')}
                      className="text-xs text-cyan-400 hover:text-cyan-300 cursor-pointer"
                    >
                      Forgot password?
                    </button>
                  )}
                </div>
                <input
                  id="auth-password"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#070E1C] border border-slate-700/80 text-sm text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
                />
              </div>
            )}

            <button
              type="submit"
              disabled={busy}
              className="w-full py-2.5 px-4 rounded-lg bg-cyan-400 text-[#060C18] text-sm font-semibold hover:bg-cyan-300 transition-colors disabled:opacity-60 inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              {isForgot && <Mail className="w-4 h-4" />}
              <span>
                {busy
                  ? 'Please wait...'
                  : isForgot
                  ? 'Send Reset Link'
                  : isRegister
                  ? 'Create Account'
                  : 'Sign In'}
              </span>
            </button>
          </form>

          <div className="mt-5 pt-5 border-t border-slate-800/80 space-y-3 text-center">
            <button
              type="button"
              onClick={enterDemoPreview}
              className="w-full py-2 px-4 rounded-lg bg-amber-500/10 border border-amber-400/25 text-xs font-semibold text-amber-300 hover:bg-amber-500/15 transition-colors cursor-pointer"
            >
              Continue in Demo Mode (Sample Fixtures Only)
            </button>

            <p className="text-xs text-slate-400">
              {isLogin ? (
                <>
                  New to DeepShield AI?{' '}
                  <button
                    type="button"
                    onClick={() => navigate('register')}
                    className="text-cyan-400 hover:text-cyan-300 font-medium cursor-pointer"
                  >
                    Create an account
                  </button>
                </>
              ) : (
                <>
                  Already have an account?{' '}
                  <button
                    type="button"
                    onClick={() => navigate('login')}
                    className="text-cyan-400 hover:text-cyan-300 font-medium cursor-pointer"
                  >
                    Sign in
                  </button>
                </>
              )}
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
