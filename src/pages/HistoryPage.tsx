import { useMemo, useState } from 'react';
import { Eye, Search, Trash2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { MediaType, PredictionLabel } from '../types/deepshield';

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function HistoryPage() {
  const { analyses, historyLoading, openAnalysis, removeAnalysis, navigate } = useApp();
  const [query, setQuery] = useState('');
  const [mediaFilter, setMediaFilter] = useState<'all' | MediaType>('all');
  const [verdictFilter, setVerdictFilter] = useState<'all' | PredictionLabel>('all');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return analyses.filter((item) => {
      if (mediaFilter !== 'all' && item.mediaType !== mediaFilter) return false;
      if (verdictFilter !== 'all' && item.prediction !== verdictFilter) return false;
      if (q && !item.fileName.toLowerCase().includes(q) && !item.id.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [analyses, mediaFilter, query, verdictFilter]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-white tracking-tight">
            Analysis History
          </h2>
          <p className="text-sm text-slate-400 mt-1">
            Review, filter, and delete your previous image and video classifications.
          </p>
        </div>
        <div className="text-xs text-slate-400 tabular-nums">
          {filtered.length} of {analyses.length} records
        </div>
      </div>

      {/* Filters Toolbar */}
      <div className="glass-surface rounded-xl p-4 flex flex-col lg:flex-row lg:items-center gap-4">
        <div className="relative flex-1 min-w-0">
          <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by file name or analysis ID..."
            className="w-full pl-10 pr-4 py-2 rounded-lg bg-[#070E1C] border border-slate-700/80 text-sm text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center p-1 rounded-lg bg-[#070E1C] border border-slate-800">
            {(['all', 'image', 'video'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setMediaFilter(tab)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium capitalize transition-colors whitespace-nowrap cursor-pointer ${
                  mediaFilter === tab
                    ? 'bg-slate-800 text-white'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>

          <select
            aria-label="Filter by prediction"
            value={verdictFilter}
            onChange={(e) => setVerdictFilter(e.target.value as 'all' | PredictionLabel)}
            className="px-3 py-2 rounded-lg bg-[#070E1C] border border-slate-700/80 text-xs text-slate-200 focus:border-cyan-400 focus:outline-none"
          >
            <option value="all">All Verdicts</option>
            <option value="REAL">REAL</option>
            <option value="FAKE">FAKE</option>
            <option value="INCONCLUSIVE">INCONCLUSIVE</option>
          </select>
        </div>
      </div>

      {/* Results Table */}
      <div className="glass-surface rounded-xl overflow-hidden">
        {historyLoading ? (
          <div className="p-8 space-y-3">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="h-11 rounded bg-slate-800/50 animate-pulse" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-12 text-center">
            <p className="text-sm text-slate-400 mb-4">
              {analyses.length === 0
                ? 'No saved analyses yet. Inspect a sample image or video to populate history.'
                : 'No records match your current search or filters.'}
            </p>
            {analyses.length === 0 && (
              <button
                type="button"
                onClick={() => navigate('analyze-image')}
                className="px-4 py-2 rounded-lg bg-cyan-400 text-[#060C18] text-xs font-semibold hover:bg-cyan-300 cursor-pointer"
              >
                Go to Image Analysis
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-800 text-xs text-slate-400">
                <tr>
                  <th className="px-6 py-3 font-medium">File</th>
                  <th className="px-4 py-3 font-medium">Type</th>
                  <th className="px-4 py-3 font-medium">Mode</th>
                  <th className="px-4 py-3 font-medium">Verdict</th>
                  <th className="px-4 py-3 font-medium text-right">Confidence</th>
                  <th className="px-4 py-3 font-medium text-right">Date</th>
                  <th className="px-6 py-3 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {filtered.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-800/35 transition-colors">
                    <td className="px-6 py-3.5 max-w-[260px]">
                      <div className="text-slate-100 font-medium truncate">{item.fileName}</div>
                      <div className="text-[11px] font-mono text-slate-500 mt-0.5 truncate">
                        {item.id} · {formatBytes(item.fileSizeBytes)}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-slate-400 capitalize text-xs">{item.mediaType}</td>
                    <td className="px-4 py-3.5 text-xs font-medium">
                      <span className={item.mode === 'demo' ? 'text-amber-300' : 'text-cyan-300'}>
                        {item.mode === 'demo' ? 'DEMO' : 'Production'}
                      </span>
                    </td>
                    <td
                      className={`px-4 py-3.5 text-xs font-semibold ${
                        item.prediction === 'REAL'
                          ? 'text-emerald-400'
                          : item.prediction === 'FAKE'
                          ? 'text-red-400'
                          : 'text-amber-400'
                      }`}
                    >
                      {item.prediction}
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono text-xs text-slate-200 tabular-nums">
                      {item.confidenceScore.toFixed(1)}%
                    </td>
                    <td className="px-4 py-3.5 text-right text-xs text-slate-400 tabular-nums whitespace-nowrap">
                      {new Date(item.createdAt).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-3.5 text-right whitespace-nowrap">
                      {confirmDeleteId === item.id ? (
                        <div className="inline-flex items-center gap-2 text-xs">
                          <button
                            type="button"
                            onClick={async () => {
                              await removeAnalysis(item.id);
                              setConfirmDeleteId(null);
                            }}
                            className="text-red-400 font-semibold hover:text-red-300 cursor-pointer"
                          >
                            Confirm
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="text-slate-400 hover:text-white cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <div className="inline-flex items-center gap-3">
                          <button
                            type="button"
                            onClick={() => openAnalysis(item)}
                            className="inline-flex items-center gap-1 text-xs font-medium text-cyan-400 hover:text-cyan-300 cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>View</span>
                          </button>
                          <button
                            type="button"
                            aria-label={`Delete ${item.fileName}`}
                            onClick={() => setConfirmDeleteId(item.id)}
                            className="text-slate-500 hover:text-red-400 transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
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
