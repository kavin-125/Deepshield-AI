import { useCallback, useEffect, useRef, useState, type DragEvent } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Download,
  FileImage,
  Loader2,
  ShieldAlert,
  Upload,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { DEMO_SAMPLE_PRESETS, type DemoSamplePreset } from '../data/demoSamples';
import { generateAnalysisPdfReport } from '../lib/pdfReport';
import { runProductionImageAnalysis } from '../services/modelService';
import { FIELD_LIMITS, type AnalysisDetail } from '../types/deepshield';

const IMAGE_PRESETS = DEMO_SAMPLE_PRESETS.filter((p) => p.mediaType === 'image');

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function ImageAnalysisPage() {
  const { mode, user, isDemoSession, saveAndOpenAnalysis, openDirectAnalysis, showToast } = useApp();
  const inputRef = useRef<HTMLInputElement>(null);

  const [dragActive, setDragActive] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [dimensions, setDimensions] = useState<{ width: number; height: number } | null>(null);
  const [activePreset, setActivePreset] = useState<DemoSamplePreset | null>(null);

  const [processing, setProcessing] = useState(false);
  const [stageText, setStageText] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [latestResult, setLatestResult] = useState<AnalysisDetail | null>(null);

  useEffect(() => {
    return () => {
      if (previewUrl && previewUrl.startsWith('blob:')) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  const validateAndLoadFile = useCallback((file: File) => {
    setErrorMsg('');
    setLatestResult(null);
    setActivePreset(null);

    const ext = file.name.split('.').pop()?.toLowerCase() || '';
    const allowedMimes = ['image/jpeg', 'image/png'];
    const allowedExts = ['jpg', 'jpeg', 'png'];

    if (!allowedMimes.includes(file.type) || !allowedExts.includes(ext)) {
      setErrorMsg('Unsupported file type. Upload a JPG, JPEG, or PNG image.');
      return;
    }
    if (file.size > FIELD_LIMITS.maxImageBytes) {
      setErrorMsg('File exceeds the 10 MB image upload limit.');
      return;
    }

    if (previewUrl && previewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(previewUrl);
    }
    const url = URL.createObjectURL(file);
    setSelectedFile(file);
    setPreviewUrl(url);

    const img = new Image();
    img.onload = () => setDimensions({ width: img.naturalWidth, height: img.naturalHeight });
    img.onerror = () => setDimensions(null);
    img.src = url;
  }, [previewUrl]);

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragActive(false);
    const file = e.dataTransfer.files?.[0];
    if (file) validateAndLoadFile(file);
  };

  const selectPreset = (preset: DemoSamplePreset) => {
    setErrorMsg('');
    setLatestResult(null);
    if (previewUrl && previewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(previewUrl);
    }
    setSelectedFile(null);
    setActivePreset(preset);
    setPreviewUrl(preset.previewUrl);
    setDimensions({ width: preset.width, height: preset.height });
  };

  const handleAnalyze = async () => {
    setErrorMsg('');
    setLatestResult(null);

    if (mode === 'demo') {
      if (!activePreset) {
        setErrorMsg(
          'Demo Mode only runs labelled sample fixtures and never fabricates predictions for uploaded files. Select a Demo Sample below or switch to Production AI Mode.'
        );
        return;
      }
      setProcessing(true);
      setStageText('Loading DEMO sample fixture...');
      await new Promise((r) => setTimeout(r, 450));
      setStageText('Preparing sample metadata and explainability notice...');
      await new Promise((r) => setTimeout(r, 350));

      const id = `ds_demo_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      const detail: AnalysisDetail = {
        summary: {
          id,
          userId: user?.uid || 'demo_preview_user',
          mediaType: 'image',
          fileName: activePreset.fileName,
          fileSizeBytes: activePreset.fileSizeBytes,
          mimeType: activePreset.mimeType,
          prediction: activePreset.detail.prediction,
          confidenceScore: activePreset.detail.confidenceScore,
          mode: 'demo',
          modelVersion: 'Demo Fixture v1.0',
          frameCount: 1,
          suspiciousFrameCount: activePreset.detail.suspiciousFrameCount,
          sampleAssetKey: activePreset.key,
          createdAt: new Date().toISOString(),
        },
        backboneSummary: activePreset.detail.backboneSummary,
        attentionAvailable: false,
        attentionSummary: activePreset.detail.attentionSummary,
        attentionHeatmapUrl: null,
        explanationSummary: activePreset.detail.explanationSummary,
        limitationsNote: activePreset.detail.limitationsNote,
        frameScores: activePreset.detail.frameScores,
        efficientNetScore: activePreset.detail.efficientNetScore,
        vitScore: activePreset.detail.vitScore,
        fusedScore: activePreset.detail.fusedScore,
        width: activePreset.width,
        height: activePreset.height,
        pipelineStages: activePreset.detail.pipelineStages,
      };
      setLatestResult(detail);
      setProcessing(false);
      setStageText('');
      try {
        await saveAndOpenAnalysis(detail);
      } catch (err) {
        console.error(err);
        showToast('info', 'Sample preview loaded locally (Firestore persistence requires verified sign-in).');
      }
      return;
    }

    // Production AI Mode
    if (!selectedFile) {
      setErrorMsg('Upload a JPG, JPEG, or PNG image to submit to the Production AI inference API.');
      return;
    }
    if (isDemoSession && !user) {
      setErrorMsg('Sign in with Firebase Authentication before submitting files to Production AI Mode.');
      return;
    }

    setProcessing(true);
    setStageText('Uploading image securely and calling external PyTorch inference API...');
    try {
      const result = await runProductionImageAnalysis(selectedFile);
      setLatestResult(result);
      await saveAndOpenAnalysis(result);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Unable to reach Production AI inference service.'
      );
    } finally {
      setProcessing(false);
      setStageText('');
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h2 className="font-display text-2xl font-bold text-white tracking-tight">
          Image Deepfake Analysis
        </h2>
        <p className="text-sm text-slate-400 mt-1">
          {mode === 'demo'
            ? 'Select a labelled DEMO sample image to preview results, or inspect how real JPG/PNG validation behaves.'
            : 'Submit JPG, JPEG, or PNG images directly to your configured EfficientNet-B0 + ViT-B/16 PyTorch service.'}
        </p>
      </div>

      {/* Main 2-column Analysis Studio */}
      <div className="grid lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 space-y-5">
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragActive(true);
            }}
            onDragLeave={() => setDragActive(false)}
            onDrop={handleDrop}
            onClick={() => inputRef.current?.click()}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') inputRef.current?.click();
            }}
            className={`rounded-xl border-2 border-dashed p-10 text-center transition-colors cursor-pointer ${
              dragActive
                ? 'border-cyan-400 bg-cyan-400/8'
                : 'border-slate-700/80 bg-[#0B1528]/70 hover:border-slate-500'
            }`}
          >
            <input
              ref={inputRef}
              type="file"
              accept=".jpg,.jpeg,.png,image/jpeg,image/png"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) validateAndLoadFile(f);
              }}
            />
            <Upload className="w-8 h-8 text-cyan-400 mx-auto mb-3" />
            <div className="font-display text-base font-semibold text-white">
              Drop facial image here, or click to browse
            </div>
            <p className="text-xs text-slate-400 mt-1.5">
              Supports JPG, JPEG, PNG · Maximum file size 10 MB · Temporary server files auto-deleted
            </p>
          </div>

          {errorMsg && (
            <div className="p-4 rounded-xl bg-red-500/10 border border-red-400/30 flex items-start gap-3 text-sm text-red-200 leading-relaxed">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-400" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Clearly labelled Demo Sample Selector */}
          <div className="glass-surface rounded-xl p-5">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-display text-sm font-semibold text-white">
                Labelled Demo Samples (UI Testing)
              </h3>
              <span className="text-xs font-medium text-amber-300">DEMO Fixtures</span>
            </div>
            <div className="grid sm:grid-cols-2 gap-3">
              {IMAGE_PRESETS.map((preset) => {
                const selected = activePreset?.key === preset.key;
                return (
                  <button
                    key={preset.key}
                    type="button"
                    onClick={() => selectPreset(preset)}
                    className={`text-left rounded-lg overflow-hidden border transition-colors cursor-pointer ${
                      selected
                        ? 'border-cyan-400 bg-cyan-400/10'
                        : 'border-slate-700/70 bg-[#070E1C] hover:border-slate-500'
                    }`}
                  >
                    <div className="aspect-[4/3] w-full bg-slate-900 overflow-hidden">
                      <img
                        src={preset.previewUrl}
                        alt={preset.label}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="p-3">
                      <div className="text-xs font-semibold text-white">{preset.label}</div>
                      <div className="text-[11px] text-slate-400 mt-1">
                        Sample verdict: {preset.detail.prediction} · {preset.detail.confidenceScore}%
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Preview & Action Column */}
        <div className="lg:col-span-5 glass-surface rounded-xl p-6 space-y-5">
          <h3 className="font-display text-base font-semibold text-white">Input Preview</h3>

          <div className="aspect-[4/3] w-full rounded-lg overflow-hidden bg-[#070E1C] border border-slate-800 flex items-center justify-center">
            {previewUrl ? (
              <img
                src={previewUrl}
                alt="Selected image preview"
                referrerPolicy="no-referrer"
                className="w-full h-full object-contain"
              />
            ) : (
              <div className="text-center p-6 text-slate-500">
                <FileImage className="w-8 h-8 mx-auto mb-2 opacity-60" />
                <div className="text-xs">No image selected</div>
              </div>
            )}
          </div>

          {(selectedFile || activePreset) && (
            <div className="text-xs space-y-1.5 border-t border-slate-800 pt-4 text-slate-300">
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">File Name</span>
                <span className="truncate font-mono">{selectedFile?.name || activePreset?.fileName}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">Size</span>
                <span className="font-mono tabular-nums">
                  {formatBytes(selectedFile?.size || activePreset?.fileSizeBytes || 0)}
                </span>
              </div>
              {dimensions && (
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500">Dimensions</span>
                  <span className="font-mono tabular-nums">
                    {dimensions.width} × {dimensions.height} px
                  </span>
                </div>
              )}
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">Source</span>
                <span className={activePreset ? 'text-amber-300 font-medium' : 'text-cyan-300 font-medium'}>
                  {activePreset ? 'DEMO Sample Fixture' : 'User Upload'}
                </span>
              </div>
            </div>
          )}

          <button
            type="button"
            disabled={processing || (!selectedFile && !activePreset)}
            onClick={handleAnalyze}
            className="w-full py-3 px-4 rounded-lg bg-cyan-400 text-[#060C18] text-sm font-semibold hover:bg-cyan-300 transition-colors disabled:opacity-50 inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            {processing ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>{stageText || 'Analyzing...'}</span>
              </>
            ) : (
              <span>
                {mode === 'demo' ? 'Inspect Demo Sample' : 'Analyze Image via Production AI'}
              </span>
            )}
          </button>

          {latestResult && (
            <div className="pt-4 border-t border-slate-800 space-y-3">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-sm font-semibold">
                  {latestResult.summary.prediction === 'REAL' ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  ) : latestResult.summary.prediction === 'FAKE' ? (
                    <ShieldAlert className="w-4 h-4 text-red-400" />
                  ) : (
                    <AlertTriangle className="w-4 h-4 text-amber-400" />
                  )}
                  <span className="text-white">{latestResult.summary.prediction}</span>
                </span>
                <span className="font-mono text-sm text-cyan-300 tabular-nums">
                  {latestResult.summary.confidenceScore.toFixed(1)}%
                </span>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => openDirectAnalysis(latestResult)}
                  className="flex-1 py-2 rounded-lg bg-[#0E1A33] border border-slate-700 text-xs font-medium text-white hover:border-cyan-400/50 cursor-pointer"
                >
                  Open Full Results
                </button>
                <button
                  type="button"
                  onClick={() => generateAnalysisPdfReport(latestResult)}
                  className="px-3 py-2 rounded-lg bg-[#0E1A33] border border-slate-700 text-xs font-medium text-cyan-300 hover:border-cyan-400/50 inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>PDF</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
