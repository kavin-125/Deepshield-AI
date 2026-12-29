import { useCallback, useEffect, useRef, useState, type DragEvent } from 'react';
import {
  AlertCircle,
  Download,
  FileVideo,
  Film,
  Loader2,
  Upload,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { DEMO_SAMPLE_PRESETS, type DemoSamplePreset } from '../data/demoSamples';
import { generateAnalysisPdfReport } from '../lib/pdfReport';
import { runProductionVideoAnalysis } from '../services/modelService';
import { FIELD_LIMITS, type AnalysisDetail } from '../types/deepshield';

const VIDEO_PRESET = DEMO_SAMPLE_PRESETS.find((p) => p.mediaType === 'video') as DemoSamplePreset;

interface ExtractedThumb {
  index: number;
  timeSeconds: number;
  dataUrl: string;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function VideoAnalysisPage() {
  const { mode, user, isDemoSession, saveAndOpenAnalysis, showToast } = useApp();
  const inputRef = useRef<HTMLInputElement>(null);

  const [dragActive, setDragActive] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [duration, setDuration] = useState<number | null>(null);
  const [thumbs, setThumbs] = useState<ExtractedThumb[]>([]);
  const [extracting, setExtracting] = useState(false);
  const [usingPreset, setUsingPreset] = useState(false);

  const [processing, setProcessing] = useState(false);
  const [progressText, setProgressText] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [latestResult, setLatestResult] = useState<AnalysisDetail | null>(null);

  useEffect(() => {
    return () => {
      if (videoUrl && videoUrl.startsWith('blob:')) {
        URL.revokeObjectURL(videoUrl);
      }
    };
  }, [videoUrl]);

  const extractFramesClientSide = useCallback(async (objectUrl: string) => {
    setExtracting(true);
    setThumbs([]);
    try {
      const video = document.createElement('video');
      video.src = objectUrl;
      video.muted = true;
      video.playsInline = true;
      video.preload = 'auto';

      await new Promise<void>((resolve, reject) => {
        video.onloadedmetadata = () => resolve();
        video.onerror = () => reject(new Error('Could not decode video metadata in browser.'));
      });

      const dur = Number.isFinite(video.duration) ? video.duration : 0;
      setDuration(dur);

      if (dur <= 0) {
        setExtracting(false);
        return;
      }

      const canvas = document.createElement('canvas');
      canvas.width = 240;
      canvas.height = 135;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const count = Math.min(8, Math.max(2, Math.floor(dur / 1.5) || 4));
      const collected: ExtractedThumb[] = [];

      for (let i = 0; i < count; i += 1) {
        const target = Math.min(dur - 0.05, (dur / count) * i + 0.1);
        await new Promise<void>((resolve) => {
          video.onseeked = () => resolve();
          video.currentTime = Math.max(0, target);
        });
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        collected.push({
          index: i,
          timeSeconds: Number(target.toFixed(1)),
          dataUrl: canvas.toDataURL('image/jpeg', 0.72),
        });
      }
      setThumbs(collected);
    } catch {
      // Non-fatal preview extraction failure
    } finally {
      setExtracting(false);
    }
  }, []);

  const validateAndLoadFile = useCallback(
    (file: File) => {
      setErrorMsg('');
      setLatestResult(null);
      setUsingPreset(false);

      const ext = file.name.split('.').pop()?.toLowerCase() || '';
      const allowedMimes = ['video/mp4', 'video/quicktime'];
      const allowedExts = ['mp4', 'mov'];

      if (!allowedMimes.includes(file.type) || !allowedExts.includes(ext)) {
        setErrorMsg('Unsupported video format. Upload an MP4 or MOV file.');
        return;
      }
      if (file.size > FIELD_LIMITS.maxVideoBytes) {
        setErrorMsg('Video exceeds the 50 MB upload limit.');
        return;
      }

      if (videoUrl && videoUrl.startsWith('blob:')) {
        URL.revokeObjectURL(videoUrl);
      }
      const url = URL.createObjectURL(file);
      setSelectedFile(file);
      setVideoUrl(url);
      extractFramesClientSide(url);
    },
    [extractFramesClientSide, videoUrl]
  );

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragActive(false);
    const file = e.dataTransfer.files?.[0];
    if (file) validateAndLoadFile(file);
  };

  const selectDemoVideo = () => {
    setErrorMsg('');
    setLatestResult(null);
    if (videoUrl && videoUrl.startsWith('blob:')) {
      URL.revokeObjectURL(videoUrl);
    }
    setSelectedFile(null);
    setVideoUrl(null);
    setDuration(VIDEO_PRESET.durationSeconds || 24);
    setThumbs([]);
    setUsingPreset(true);
  };

  const handleAnalyze = async () => {
    setErrorMsg('');
    setLatestResult(null);

    if (mode === 'demo') {
      if (!usingPreset) {
        setErrorMsg(
          'Demo Mode only loads labelled sample fixtures and never produces fake frame scores for uploaded videos. Select the Demo Broadcast Segment below or switch to Production AI Mode.'
        );
        return;
      }
      setProcessing(true);
      setProgressText('Loading 12-frame DEMO broadcast fixture...');
      await new Promise((r) => setTimeout(r, 500));
      setProgressText('Aggregating sample temporal scores...');
      await new Promise((r) => setTimeout(r, 400));

      const id = `ds_vdemo_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      const detail: AnalysisDetail = {
        summary: {
          id,
          userId: user?.uid || 'demo_preview_user',
          mediaType: 'video',
          fileName: VIDEO_PRESET.fileName,
          fileSizeBytes: VIDEO_PRESET.fileSizeBytes,
          mimeType: VIDEO_PRESET.mimeType,
          prediction: VIDEO_PRESET.detail.prediction,
          confidenceScore: VIDEO_PRESET.detail.confidenceScore,
          mode: 'demo',
          modelVersion: 'Demo Fixture v1.0',
          frameCount: VIDEO_PRESET.detail.frameCount,
          suspiciousFrameCount: VIDEO_PRESET.detail.suspiciousFrameCount,
          sampleAssetKey: VIDEO_PRESET.key,
          createdAt: new Date().toISOString(),
        },
        backboneSummary: VIDEO_PRESET.detail.backboneSummary,
        attentionAvailable: false,
        attentionSummary: VIDEO_PRESET.detail.attentionSummary,
        attentionHeatmapUrl: null,
        explanationSummary: VIDEO_PRESET.detail.explanationSummary,
        limitationsNote: VIDEO_PRESET.detail.limitationsNote,
        frameScores: VIDEO_PRESET.detail.frameScores,
        efficientNetScore: VIDEO_PRESET.detail.efficientNetScore,
        vitScore: VIDEO_PRESET.detail.vitScore,
        fusedScore: VIDEO_PRESET.detail.fusedScore,
        durationSeconds: VIDEO_PRESET.durationSeconds,
        width: VIDEO_PRESET.width,
        height: VIDEO_PRESET.height,
        pipelineStages: VIDEO_PRESET.detail.pipelineStages,
      };
      setLatestResult(detail);
      setProcessing(false);
      setProgressText('');
      try {
        await saveAndOpenAnalysis(detail);
      } catch {
        showToast('info', 'Demo video fixture loaded locally.');
      }
      return;
    }

    if (!selectedFile) {
      setErrorMsg('Upload an MP4 or MOV video to submit to the Production AI API.');
      return;
    }
    if (isDemoSession && !user) {
      setErrorMsg('Sign in with Firebase Authentication before submitting videos to Production AI Mode.');
      return;
    }

    setProcessing(true);
    setProgressText('Uploading video securely and running PyTorch frame-level inference...');
    try {
      const result = await runProductionVideoAnalysis(selectedFile);
      setLatestResult(result);
      await saveAndOpenAnalysis(result);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Unable to reach the Production AI video inference API.'
      );
    } finally {
      setProcessing(false);
      setProgressText('');
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h2 className="font-display text-2xl font-bold text-white tracking-tight">
          Video Frame-Level Analysis
        </h2>
        <p className="text-sm text-slate-400 mt-1">
          {mode === 'demo'
            ? 'Preview real client-side frame extraction on your MP4/MOV clips, or load the labelled 12-frame DEMO broadcast segment.'
            : 'Submit MP4 or MOV videos to your configured Python PyTorch service for temporal frame-by-frame analysis.'}
        </p>
      </div>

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
            className={`rounded-xl border-2 border-dashed p-9 text-center transition-colors cursor-pointer ${
              dragActive
                ? 'border-cyan-400 bg-cyan-400/8'
                : 'border-slate-700/80 bg-[#0B1528]/70 hover:border-slate-500'
            }`}
          >
            <input
              ref={inputRef}
              type="file"
              accept=".mp4,.mov,video/mp4,video/quicktime"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) validateAndLoadFile(f);
              }}
            />
            <Upload className="w-8 h-8 text-cyan-400 mx-auto mb-3" />
            <div className="font-display text-base font-semibold text-white">
              Drop MP4 or MOV video here, or click to browse
            </div>
            <p className="text-xs text-slate-400 mt-1.5">
              Maximum size 50 MB · Browser extracts key-frame previews locally without uploading to Firestore
            </p>
          </div>

          {errorMsg && (
            <div className="p-4 rounded-xl bg-red-500/10 border border-red-400/30 flex items-start gap-3 text-sm text-red-200 leading-relaxed">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-400" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Extracted Frame Timeline (Client-Side) */}
          {(extracting || thumbs.length > 0) && (
            <div className="glass-surface rounded-xl p-5">
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-display text-sm font-semibold text-white inline-flex items-center gap-2">
                  <Film className="w-4 h-4 text-cyan-400" />
                  <span>Extracted Frame Preview Timeline</span>
                </h3>
                {extracting && <span className="text-xs text-cyan-300">Extracting frames...</span>}
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {thumbs.map((t) => (
                  <div key={t.index} className="rounded-lg overflow-hidden border border-slate-800 bg-[#070E1C]">
                    <img src={t.dataUrl} alt={`Frame at ${t.timeSeconds}s`} className="w-full aspect-video object-cover" />
                    <div className="px-2 py-1 text-[11px] font-mono text-slate-400 flex justify-between tabular-nums">
                      <span>F{t.index + 1}</span>
                      <span>{t.timeSeconds.toFixed(1)}s</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Labelled Demo Video Sample */}
          <div className="glass-surface rounded-xl p-5">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-display text-sm font-semibold text-white">
                Labelled Demo Video Sample
              </h3>
              <span className="text-xs font-medium text-amber-300">DEMO Fixture</span>
            </div>
            <button
              type="button"
              onClick={selectDemoVideo}
              className={`w-full text-left rounded-lg overflow-hidden border transition-colors flex flex-col sm:flex-row cursor-pointer ${
                usingPreset
                  ? 'border-cyan-400 bg-cyan-400/10'
                  : 'border-slate-700/70 bg-[#070E1C] hover:border-slate-500'
              }`}
            >
              <img
                src={VIDEO_PRESET.previewUrl}
                alt={VIDEO_PRESET.label}
                referrerPolicy="no-referrer"
                className="sm:w-48 aspect-video object-cover shrink-0"
              />
              <div className="p-4 flex flex-col justify-center">
                <div className="text-sm font-semibold text-white">{VIDEO_PRESET.label}</div>
                <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                  {VIDEO_PRESET.description}
                </p>
                <div className="text-[11px] font-mono text-amber-300 mt-2 tabular-nums">
                  12 sample frames · 4 flagged · INCONCLUSIVE (61.4%)
                </div>
              </div>
            </button>
          </div>
        </div>

        {/* Preview & Controls Column */}
        <div className="lg:col-span-5 glass-surface rounded-xl p-6 space-y-5">
          <h3 className="font-display text-base font-semibold text-white">Video Preview</h3>

          <div className="aspect-video w-full rounded-lg overflow-hidden bg-[#070E1C] border border-slate-800 flex items-center justify-center">
            {videoUrl ? (
              <video src={videoUrl} controls className="w-full h-full object-contain" />
            ) : usingPreset ? (
              <div className="relative w-full h-full">
                <img
                  src={VIDEO_PRESET.previewUrl}
                  alt="Demo broadcast segment key frame"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent flex items-end p-3">
                  <span className="text-xs text-amber-300 font-medium">
                    DEMO Sample Key-Frame Preview (24s · 12 frames)
                  </span>
                </div>
              </div>
            ) : (
              <div className="text-center p-6 text-slate-500">
                <FileVideo className="w-8 h-8 mx-auto mb-2 opacity-60" />
                <div className="text-xs">No video selected</div>
              </div>
            )}
          </div>

          {(selectedFile || usingPreset) && (
            <div className="text-xs space-y-1.5 border-t border-slate-800 pt-4 text-slate-300">
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">File Name</span>
                <span className="truncate font-mono">{selectedFile?.name || VIDEO_PRESET.fileName}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">Size</span>
                <span className="font-mono tabular-nums">
                  {formatBytes(selectedFile?.size || VIDEO_PRESET.fileSizeBytes)}
                </span>
              </div>
              {duration !== null && duration > 0 && (
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500">Duration</span>
                  <span className="font-mono tabular-nums">{duration.toFixed(1)} s</span>
                </div>
              )}
            </div>
          )}

          <button
            type="button"
            disabled={processing || (!selectedFile && !usingPreset)}
            onClick={handleAnalyze}
            className="w-full py-3 px-4 rounded-lg bg-cyan-400 text-[#060C18] text-sm font-semibold hover:bg-cyan-300 transition-colors disabled:opacity-50 inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            {processing ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>{progressText || 'Processing...'}</span>
              </>
            ) : (
              <span>
                {mode === 'demo' ? 'Run Demo Frame Timeline' : 'Analyze Video via Production AI'}
              </span>
            )}
          </button>

          {latestResult && (
            <button
              type="button"
              onClick={() => generateAnalysisPdfReport(latestResult)}
              className="w-full py-2.5 rounded-lg bg-[#0E1A33] border border-slate-700 text-xs font-medium text-cyan-300 hover:border-cyan-400/50 inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download PDF Report</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
