import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Download,
  EyeOff,
  ShieldAlert,
  Trash2,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useApp } from '../context/AppContext';
import { getSamplePreviewByKey } from '../data/demoSamples';
import { generateAnalysisPdfReport } from '../lib/pdfReport';

export function ResultsPage() {
  const { selectedAnalysis, navigate, removeAnalysis } = useApp();

  if (!selectedAnalysis) {
    return (
      <div className="glass-surface rounded-xl p-12 text-center">
        <p className="text-sm text-slate-400 mb-4">
          Select an analysis record from History or run a new scan to inspect detailed results.
        </p>
        <button
          type="button"
          onClick={() => navigate('history')}
          className="px-4 py-2 rounded-lg bg-cyan-400 text-[#060C18] text-xs font-semibold hover:bg-cyan-300 cursor-pointer"
        >
          Open History
        </button>
      </div>
    );
  }

  const { summary } = selectedAnalysis;
  const previewSrc = getSamplePreviewByKey(summary.sampleAssetKey);

  const verdictTone =
    summary.prediction === 'REAL'
      ? { text: 'text-emerald-400', bg: 'bg-emerald-500/10 border-emerald-400/30', icon: CheckCircle2 }
      : summary.prediction === 'FAKE'
      ? { text: 'text-red-400', bg: 'bg-red-500/10 border-red-400/30', icon: ShieldAlert }
      : { text: 'text-amber-400', bg: 'bg-amber-500/10 border-amber-400/30', icon: AlertTriangle };

  const VerdictIcon = verdictTone.icon;

  const chartData = selectedAnalysis.frameScores.map((f) => ({
    name: `${f.timestampSeconds.toFixed(0)}s`,
    fakePct: Number((f.fakeProbability * 100).toFixed(1)),
    suspicious: f.suspicious,
  }));

  const handleDelete = async () => {
    await removeAnalysis(summary.id);
    navigate('history');
  };

  return (
    <div className="space-y-7">
      {/* Header Actions */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <button
          type="button"
          onClick={() => navigate('history')}
          className="inline-flex items-center gap-2 text-sm text-slate-400 hover:text-white cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to History</span>
        </button>
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => generateAnalysisPdfReport(selectedAnalysis)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-cyan-400 text-[#060C18] text-xs font-semibold hover:bg-cyan-300 transition-colors cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download PDF Report</span>
          </button>
          <button
            type="button"
            onClick={handleDelete}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0E1A33] border border-slate-700 text-xs font-medium text-red-300 hover:border-red-400/50 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Delete</span>
          </button>
        </div>
      </div>

      {/* Verdict Banner */}
      <div className={`rounded-xl border p-6 lg:p-7 ${verdictTone.bg}`}>
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-start gap-4">
            <VerdictIcon className={`w-8 h-8 shrink-0 mt-1 ${verdictTone.text}`} />
            <div>
              <div className="text-xs text-slate-300 mb-1">
                {summary.mode === 'demo' ? 'DEMO MODE SAMPLE RESULT' : 'PRODUCTION AI RESULT'} ·{' '}
                <span className="font-mono">{summary.id}</span>
              </div>
              <h2 className={`font-display text-3xl font-bold tracking-tight ${verdictTone.text}`}>
                {summary.prediction}
              </h2>
              <p className="text-sm text-slate-200 mt-1">{summary.fileName}</p>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-6 text-left md:text-right">
            <div>
              <div className="text-xs text-slate-300">Confidence Score</div>
              <div className="font-display text-2xl font-bold text-white tabular-nums mt-0.5">
                {summary.confidenceScore.toFixed(1)}%
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-300">Frames Analysed</div>
              <div className="font-display text-2xl font-bold text-white tabular-nums mt-0.5">
                {summary.frameCount}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-300">Suspicious</div>
              <div className="font-display text-2xl font-bold text-amber-300 tabular-nums mt-0.5">
                {summary.suspiciousFrameCount}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Metadata + Explainability */}
      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 glass-surface rounded-xl p-6 space-y-5">
          <h3 className="font-display text-base font-semibold text-white">Analysis Metadata</h3>

          {previewSrc && (
            <div className="aspect-[16/10] rounded-lg overflow-hidden border border-slate-800 bg-[#070E1C]">
              <img
                src={previewSrc}
                alt={summary.fileName}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
          )}

          <dl className="divide-y divide-slate-800/80 text-xs">
            {[
              ['Model Version', summary.modelVersion],
              ['Media Type', summary.mediaType.toUpperCase()],
              ['Operating Mode', summary.mode === 'demo' ? 'DEMO (Sample Fixture)' : 'Production AI'],
              ['Analysis Date', new Date(summary.createdAt).toLocaleString()],
              ...(typeof selectedAnalysis.efficientNetScore === 'number'
                ? [['EfficientNet-B0 Score', `${selectedAnalysis.efficientNetScore.toFixed(1)}%`]]
                : []),
              ...(typeof selectedAnalysis.vitScore === 'number'
                ? [['ViT-B/16 Score', `${selectedAnalysis.vitScore.toFixed(1)}%`]]
                : []),
              ...(typeof selectedAnalysis.fusedScore === 'number'
                ? [['Fused Classification Score', `${selectedAnalysis.fusedScore.toFixed(1)}%`]]
                : []),
            ].map(([label, val]) => (
              <div key={label} className="py-2.5 flex justify-between gap-4">
                <dt className="text-slate-400">{label}</dt>
                <dd className="text-slate-100 font-mono text-right tabular-nums">{val}</dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="lg:col-span-7 space-y-6">
          <div className="glass-surface rounded-xl p-6">
            <h3 className="font-display text-base font-semibold text-white mb-2">
              Explainable AI &amp; Attention Visualisation
            </h3>
            <p className="text-xs font-mono text-cyan-300 mb-3">{selectedAnalysis.backboneSummary}</p>
            <p className="text-sm text-slate-300 leading-relaxed mb-5">
              {selectedAnalysis.explanationSummary}
            </p>

            {selectedAnalysis.attentionAvailable && selectedAnalysis.attentionHeatmapUrl ? (
              <div className="rounded-lg overflow-hidden border border-slate-700 bg-[#070E1C]">
                <img
                  src={selectedAnalysis.attentionHeatmapUrl}
                  alt="Vision Transformer attention rollout heatmap returned by model"
                  referrerPolicy="no-referrer"
                  className="w-full h-auto"
                />
              </div>
            ) : (
              <div className="rounded-lg border border-slate-700/80 bg-[#070E1C] p-5 flex items-start gap-3">
                <EyeOff className="w-5 h-5 text-slate-400 shrink-0 mt-0.5" />
                <div>
                  <div className="text-xs font-semibold text-slate-200">
                    Attention heatmap not available for this record
                  </div>
                  <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                    {selectedAnalysis.attentionSummary ||
                      'DeepShield AI never generates synthetic heatmaps. Connect a PyTorch ViT-B/16 backend returning real attention rollout tensors to display overlays.'}
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Limitations Warning */}
          <div className="rounded-xl bg-amber-500/8 border border-amber-400/25 p-5 flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
            <div>
              <h4 className="font-display text-sm font-semibold text-amber-200">
                Important Limitations &amp; Responsible Use Notice
              </h4>
              <p className="text-xs text-amber-100/80 mt-1 leading-relaxed">
                {selectedAnalysis.limitationsNote}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Frame-Level Timeline Chart & Table */}
      {selectedAnalysis.frameScores.length > 0 && (
        <div className="glass-surface rounded-xl p-6 space-y-6">
          <div>
            <h3 className="font-display text-base font-semibold text-white">
              Frame-Level Analysis
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Manipulation probability per sampled frame (dashed threshold at 50%)
            </p>
          </div>

          {selectedAnalysis.frameScores.length > 1 && (
            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 10, right: 12, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                  <XAxis dataKey="name" tick={{ fill: '#94A3B8', fontSize: 11 }} axisLine={false} tickLine={false} />
                  <YAxis domain={[0, 100]} tick={{ fill: '#94A3B8', fontSize: 11 }} axisLine={false} tickLine={false} unit="%" />
                  <Tooltip
                    formatter={(val: unknown) => [`${Number(val).toFixed(1)}%`, 'Fake Prob.']}
                    contentStyle={{
                      backgroundColor: '#0B1528',
                      borderColor: 'rgba(148,163,184,0.22)',
                      borderRadius: '8px',
                      fontSize: '12px',
                      color: '#F1F5F9',
                    }}
                  />
                  <ReferenceLine y={50} stroke="#F59E0B" strokeDasharray="4 4" />
                  <Bar dataKey="fakePct" radius={[4, 4, 0, 0]}>
                    {chartData.map((entry, idx) => (
                      <Cell key={idx} fill={entry.suspicious ? '#EF4444' : '#22D3EE'} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-800 text-slate-400">
                <tr>
                  <th className="py-2.5 pr-4 font-medium">Frame</th>
                  <th className="py-2.5 pr-4 font-medium">Timestamp</th>
                  <th className="py-2.5 pr-4 font-medium">Face Detected</th>
                  <th className="py-2.5 pr-4 font-medium">Classification</th>
                  <th className="py-2.5 pr-4 font-medium text-right">Fake Prob.</th>
                  <th className="py-2.5 font-medium text-right">Confidence</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {selectedAnalysis.frameScores.map((f) => (
                  <tr key={f.frameIndex}>
                    <td className="py-2.5 pr-4 font-mono text-slate-200 tabular-nums">#{f.frameIndex + 1}</td>
                    <td className="py-2.5 pr-4 font-mono text-slate-400 tabular-nums">{f.timestampSeconds.toFixed(1)}s</td>
                    <td className="py-2.5 pr-4 text-slate-300">{f.faceDetected ? 'Yes' : 'No'}</td>
                    <td
                      className={`py-2.5 pr-4 font-semibold ${
                        f.label === 'REAL'
                          ? 'text-emerald-400'
                          : f.label === 'FAKE'
                          ? 'text-red-400'
                          : 'text-amber-400'
                      }`}
                    >
                      {f.label}
                    </td>
                    <td className="py-2.5 pr-4 text-right font-mono text-slate-300 tabular-nums">
                      {f.fakeProbability.toFixed(3)}
                    </td>
                    <td className="py-2.5 text-right font-mono text-slate-100 tabular-nums">
                      {f.confidenceScore.toFixed(1)}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
