import { useMemo } from 'react';
import {
  ArrowRight,
  FileImage,
  FileVideo,
  RefreshCw,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useApp } from '../context/AppContext';

export function DashboardPage() {
  const {
    analyses,
    historyLoading,
    modelStatus,
    mode,
    refreshModelStatus,
    navigate,
    openAnalysis,
  } = useApp();

  const stats = useMemo(() => {
    const total = analyses.length;
    const images = analyses.filter((a) => a.mediaType === 'image').length;
    const videos = analyses.filter((a) => a.mediaType === 'video').length;
    const real = analyses.filter((a) => a.prediction === 'REAL').length;
    const fake = analyses.filter((a) => a.prediction === 'FAKE').length;
    const inconclusive = analyses.filter((a) => a.prediction === 'INCONCLUSIVE').length;
    return { total, images, videos, real, fake, inconclusive };
  }, [analyses]);

  const verdictDistribution = useMemo(
    () => [
      { label: 'REAL', count: stats.real, color: '#10B981' },
      { label: 'FAKE', count: stats.fake, color: '#EF4444' },
      { label: 'INCONCLUSIVE', count: stats.inconclusive, color: '#F59E0B' },
    ],
    [stats]
  );

  const activitySeries = useMemo(() => {
    const bucket = new Map<string, number>();
    for (let i = 6; i >= 0; i -= 1) {
      const d = new Date(Date.now() - i * 86_400_000);
      const key = d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
      bucket.set(key, 0);
    }
    for (const item of analyses) {
      const key = new Date(item.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
      if (bucket.has(key)) {
        bucket.set(key, (bucket.get(key) || 0) + 1);
      }
    }
    return Array.from(bucket.entries()).map(([date, count]) => ({ date, count }));
  }, [analyses]);

  const recent = analyses.slice(0, 6);

  return (
    <div className="space-y-8">
      {/* Top Action Strip */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-white tracking-tight">
            Forensic Overview
          </h2>
          <p className="text-sm text-slate-400 mt-1">
            {mode === 'demo'
              ? 'Showing sample DEMO records and workspace metrics.'
              : 'Showing your authenticated Production AI and saved Firestore analyses.'}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => navigate('analyze-image')}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-cyan-400 text-[#060C18] text-sm font-semibold hover:bg-cyan-300 transition-colors whitespace-nowrap cursor-pointer"
          >
            <FileImage className="w-4 h-4" />
            <span>Analyze Image</span>
          </button>
          <button
            type="button"
            onClick={() => navigate('analyze-video')}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#0E1A33] text-slate-100 border border-slate-700/80 text-sm font-medium hover:border-cyan-400/50 transition-colors whitespace-nowrap cursor-pointer"
          >
            <FileVideo className="w-4 h-4" />
            <span>Analyze Video</span>
          </button>
        </div>
      </div>

      {/* KPI Summary Strip */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        {[
          { label: 'Total Analyses', value: stats.total, tone: 'text-white' },
          { label: 'Images Analysed', value: stats.images, tone: 'text-cyan-300' },
          { label: 'Videos Analysed', value: stats.videos, tone: 'text-sky-300' },
          { label: 'Real Predictions', value: stats.real, tone: 'text-emerald-400' },
          { label: 'Fake Predictions', value: stats.fake, tone: 'text-red-400' },
        ].map((kpi) => (
          <div key={kpi.label} className="glass-surface rounded-xl p-5">
            <div className="text-xs text-slate-400 mb-2">{kpi.label}</div>
            <div className={`font-display text-3xl font-bold tabular-nums ${kpi.tone}`}>
              {kpi.value}
            </div>
          </div>
        ))}
      </div>

      {/* Charts Row */}
      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 glass-surface rounded-xl p-6">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h3 className="font-display text-base font-semibold text-white">Analysis Activity</h3>
              <p className="text-xs text-slate-400 mt-0.5">Items recorded over the last 7 days</p>
            </div>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={activitySeries} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                <defs>
                  <linearGradient id="cyanAreaFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#22D3EE" stopOpacity={0.32} />
                    <stop offset="95%" stopColor="#22D3EE" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                <XAxis dataKey="date" tick={{ fill: '#94A3B8', fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fill: '#94A3B8', fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0B1528',
                    borderColor: 'rgba(148,163,184,0.22)',
                    borderRadius: '8px',
                    fontSize: '12px',
                    color: '#F1F5F9',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="count"
                  name="Analyses"
                  stroke="#22D3EE"
                  strokeWidth={2}
                  fill="url(#cyanAreaFill)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 glass-surface rounded-xl p-6">
          <div className="mb-5">
            <h3 className="font-display text-base font-semibold text-white">Prediction Distribution</h3>
            <p className="text-xs text-slate-400 mt-0.5">Breakdown across classification verdicts</p>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={verdictDistribution} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                <XAxis dataKey="label" tick={{ fill: '#94A3B8', fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fill: '#94A3B8', fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0B1528',
                    borderColor: 'rgba(148,163,184,0.22)',
                    borderRadius: '8px',
                    fontSize: '12px',
                    color: '#F1F5F9',
                  }}
                />
                <Bar dataKey="count" name="Records" radius={[6, 6, 0, 0]}>
                  {verdictDistribution.map((entry) => (
                    <Cell key={entry.label} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Model Backend Connection Summary */}
      <div className="glass-surface rounded-xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h3 className="font-display text-base font-semibold text-white">
            Inference Service Connection
          </h3>
          <p className="text-sm text-slate-400 mt-1">
            {modelStatus?.externalApiReachable
              ? `Connected to ${modelStatus.endpointHost} · ${modelStatus.activeModelVersion}`
              : modelStatus?.message || 'Checking backend inference service configuration...'}
          </p>
        </div>
        <button
          type="button"
          onClick={refreshModelStatus}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#0E1A33] border border-slate-700/80 text-xs font-medium text-slate-200 hover:border-cyan-400/50 transition-colors whitespace-nowrap self-start md:self-auto cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Refresh Status</span>
        </button>
      </div>

      {/* Recent Analysis Table */}
      <div className="glass-surface rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-800/80 flex items-center justify-between">
          <h3 className="font-display text-base font-semibold text-white">Recent Analysis History</h3>
          <button
            type="button"
            onClick={() => navigate('history')}
            className="inline-flex items-center gap-1 text-xs font-medium text-cyan-400 hover:text-cyan-300 cursor-pointer"
          >
            <span>View all</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {historyLoading ? (
          <div className="p-8 space-y-3">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-10 rounded bg-slate-800/50 animate-pulse" />
            ))}
          </div>
        ) : recent.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-sm text-slate-400 mb-4">
              No analyses recorded yet. Run a Demo Mode sample fixture or connect Production AI to scan media.
            </p>
            <button
              type="button"
              onClick={() => navigate('analyze-image')}
              className="px-4 py-2 rounded-lg bg-cyan-400 text-[#060C18] text-xs font-semibold hover:bg-cyan-300 transition-colors cursor-pointer"
            >
              Start First Analysis
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-800/80 text-xs text-slate-400">
                <tr>
                  <th className="px-6 py-3 font-medium">File</th>
                  <th className="px-4 py-3 font-medium">Type</th>
                  <th className="px-4 py-3 font-medium">Mode</th>
                  <th className="px-4 py-3 font-medium">Prediction</th>
                  <th className="px-4 py-3 font-medium text-right">Confidence</th>
                  <th className="px-6 py-3 font-medium text-right">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {recent.map((item) => (
                  <tr
                    key={item.id}
                    onClick={() => openAnalysis(item)}
                    className="hover:bg-slate-800/40 transition-colors cursor-pointer"
                  >
                    <td className="px-6 py-3.5 text-slate-100 font-medium max-w-[240px] truncate">
                      {item.fileName}
                    </td>
                    <td className="px-4 py-3.5 text-slate-400 capitalize">{item.mediaType}</td>
                    <td className="px-4 py-3.5 text-xs font-medium">
                      <span className={item.mode === 'demo' ? 'text-amber-300' : 'text-cyan-300'}>
                        {item.mode === 'demo' ? 'DEMO' : 'Production'}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 font-semibold text-xs">
                      <span
                        className={
                          item.prediction === 'REAL'
                            ? 'text-emerald-400'
                            : item.prediction === 'FAKE'
                            ? 'text-red-400'
                            : 'text-amber-400'
                        }
                      >
                        {item.prediction}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono text-slate-200 tabular-nums">
                      {item.confidenceScore.toFixed(1)}%
                    </td>
                    <td className="px-6 py-3.5 text-right text-xs text-slate-400 tabular-nums whitespace-nowrap">
                      {new Date(item.createdAt).toLocaleDateString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
