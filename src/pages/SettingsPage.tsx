import { useEffect, useState, type FormEvent } from 'react';
import { LogOut, RefreshCw, Save } from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { AnalysisMode } from '../types/deepshield';

export function SettingsPage() {
  const {
    profile,
    user,
    isDemoSession,
    mode,
    modelStatus,
    refreshModelStatus,
    saveProfileSettings,
    logout,
    showToast,
  } = useApp();

  const [displayName, setDisplayName] = useState(profile?.displayName || user?.displayName || '');
  const [organization, setOrganization] = useState(profile?.organization || '');
  const [preferredMode, setPreferredMode] = useState<AnalysisMode>(profile?.preferredMode || mode);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setDisplayName(profile?.displayName || user?.displayName || '');
    setOrganization(profile?.organization || '');
    setPreferredMode(profile?.preferredMode || mode);
  }, [mode, profile, user]);

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await saveProfileSettings(displayName, organization, preferredMode);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Unable to save settings.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-8 max-w-4xl">
      <div>
        <h2 className="font-display text-2xl font-bold text-white tracking-tight">
          Settings &amp; Model Configuration
        </h2>
        <p className="text-sm text-slate-400 mt-1">
          Manage your profile, default operating mode, and external PyTorch inference integration.
        </p>
      </div>

      {/* Profile Form */}
      <form onSubmit={handleSave} className="glass-surface rounded-xl p-6 space-y-5">
        <div className="border-b border-slate-800 pb-4">
          <h3 className="font-display text-base font-semibold text-white">User Profile</h3>
          <p className="text-xs text-slate-400 mt-0.5">
            {isDemoSession
              ? 'Changes apply only inside this temporary Demo Mode session.'
              : 'Profile fields are stored in owner-isolated Cloud Firestore.'}
          </p>
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="set-name" className="block text-xs font-medium text-slate-300 mb-1.5">
              Display Name
            </label>
            <input
              id="set-name"
              type="text"
              required
              maxLength={80}
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#070E1C] border border-slate-700/80 text-sm text-white focus:border-cyan-400 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="set-org" className="block text-xs font-medium text-slate-300 mb-1.5">
              Institution / Organization
            </label>
            <input
              id="set-org"
              type="text"
              maxLength={100}
              value={organization}
              onChange={(e) => setOrganization(e.target.value)}
              placeholder="Computer Vision Lab"
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#070E1C] border border-slate-700/80 text-sm text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
            />
          </div>
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="set-email" className="block text-xs font-medium text-slate-300 mb-1.5">
              Email Address
            </label>
            <input
              id="set-email"
              type="email"
              disabled
              value={profile?.email || user?.email || ''}
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#070E1C]/60 border border-slate-800 text-sm text-slate-400 cursor-not-allowed"
            />
          </div>

          <div>
            <label htmlFor="set-mode" className="block text-xs font-medium text-slate-300 mb-1.5">
              Default Operating Mode
            </label>
            <select
              id="set-mode"
              value={preferredMode}
              onChange={(e) => setPreferredMode(e.target.value as AnalysisMode)}
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#070E1C] border border-slate-700/80 text-sm text-white focus:border-cyan-400 focus:outline-none"
            >
              <option value="demo">DEMO Mode (Sample Fixtures)</option>
              <option value="production">Production AI Mode (External PyTorch API)</option>
            </select>
          </div>
        </div>

        <div className="pt-2 flex items-center justify-end">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-cyan-400 text-[#060C18] text-sm font-semibold hover:bg-cyan-300 transition-colors disabled:opacity-60 cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? 'Saving...' : 'Save Preferences'}</span>
          </button>
        </div>
      </form>

      {/* Model Integration Info */}
      <div className="glass-surface rounded-xl p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
          <div>
            <h3 className="font-display text-base font-semibold text-white">
              External PyTorch Model Information
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Configured exclusively through server-side environment variables (<code className="font-mono text-cyan-300">INFERENCE_API_URL</code>).
            </p>
          </div>
          <button
            type="button"
            onClick={refreshModelStatus}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0E1A33] border border-slate-700 text-xs text-slate-200 hover:border-cyan-400/50 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Re-check</span>
          </button>
        </div>

        <dl className="divide-y divide-slate-800/70 text-sm">
          <div className="py-3 flex justify-between gap-4">
            <dt className="text-slate-400">External API Configured</dt>
            <dd className={modelStatus?.externalApiConfigured ? 'text-emerald-400 font-medium' : 'text-amber-300 font-medium'}>
              {modelStatus?.externalApiConfigured ? 'Yes' : 'No'}
            </dd>
          </div>
          <div className="py-3 flex justify-between gap-4">
            <dt className="text-slate-400">Service Reachable</dt>
            <dd className={modelStatus?.externalApiReachable ? 'text-emerald-400 font-medium' : 'text-slate-400'}>
              {modelStatus?.externalApiReachable ? 'Connected' : 'Offline / Unconfigured'}
            </dd>
          </div>
          <div className="py-3 flex justify-between gap-4">
            <dt className="text-slate-400">Active Model Version</dt>
            <dd className="font-mono text-xs text-slate-200">{modelStatus?.activeModelVersion || 'Checking...'}</dd>
          </div>
          <div className="py-3 flex justify-between gap-4">
            <dt className="text-slate-400">Target Architecture</dt>
            <dd className="text-slate-200 text-right">EfficientNet-B0 + ViT-B/16 (OpenCV preprocessing)</dd>
          </div>
          <div className="py-3 flex justify-between gap-4">
            <dt className="text-slate-400">Attention Heatmaps</dt>
            <dd className="text-slate-300">
              {modelStatus?.supportedCapabilities.attentionMaps
                ? 'Supported by connected model'
                : 'Disabled (no fake heatmaps)'}
            </dd>
          </div>
        </dl>

        <div className="rounded-lg bg-[#070E1C] border border-slate-800 p-4 text-xs font-mono text-slate-300 space-y-1 overflow-x-auto">
          <div className="text-cyan-400 font-semibold mb-1.5">Expected Backend Endpoints</div>
          <div>POST /api/auth/register · POST /api/auth/login</div>
          <div>POST /api/analyze/image · POST /api/analyze/video</div>
          <div>GET  /api/analysis/history · GET /api/analysis/:id</div>
          <div>DELETE /api/analysis/:id · GET /api/analysis/:id/report</div>
        </div>
      </div>

      {/* Sign Out Card */}
      <div className="glass-surface rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="font-display text-base font-semibold text-white">Session Control</h3>
          <p className="text-xs text-slate-400 mt-0.5">
            Sign out of DeepShield AI on this browser session.
          </p>
        </div>
        <button
          type="button"
          onClick={logout}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#0E1A33] border border-slate-700 text-sm font-medium text-red-300 hover:border-red-400/50 transition-colors cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );
}
