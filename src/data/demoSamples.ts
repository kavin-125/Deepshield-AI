import type { AnalysisDetail } from '../types/deepshield';

export const HERO_VISUAL_URL = '/src/assets/images/hero_forensic_pipeline_1798526435040.jpg';

export interface DemoSamplePreset {
  key: string;
  label: string;
  description: string;
  mediaType: 'image' | 'video';
  fileName: string;
  fileSizeBytes: number;
  mimeType: string;
  previewUrl: string;
  width: number;
  height: number;
  durationSeconds?: number;
  detail: Omit<AnalysisDetail, 'summary'> & {
    prediction: 'REAL' | 'FAKE' | 'INCONCLUSIVE';
    confidenceScore: number;
    frameCount: number;
    suspiciousFrameCount: number;
  };
}

export const DEMO_SAMPLE_PRESETS: DemoSamplePreset[] = [
  {
    key: 'demo-real-portrait',
    label: 'Studio Portrait (Authentic Reference)',
    description: 'High-resolution single-face portrait used to demonstrate a sample REAL classification layout.',
    mediaType: 'image',
    fileName: 'sample_portrait_authentic.jpg',
    fileSizeBytes: 1_842_304,
    mimeType: 'image/jpeg',
    previewUrl: '/src/assets/images/sample_portrait_real_1798526434291.jpg',
    width: 1280,
    height: 960,
    detail: {
      prediction: 'REAL',
      confidenceScore: 94.2,
      frameCount: 1,
      suspiciousFrameCount: 0,
      backboneSummary: 'DEMO SAMPLE — EfficientNet-B0 + ViT-B/16 fusion interface preview (no live model weights loaded)',
      attentionAvailable: false,
      attentionHeatmapUrl: null,
      attentionSummary:
        'Attention maps are intentionally omitted in Demo Mode. Connect a trained PyTorch ViT-B/16 inference API in Production AI Mode to display genuine attention rollout overlays.',
      explanationSummary:
        'This clearly labelled sample illustrates how an authentic classification appears in DeepShield AI. In a connected Production AI deployment, EfficientNet-B0 evaluates local skin-texture and edge artifacts while ViT-B/16 checks global facial consistency before producing a calibrated probability.',
      limitationsNote:
        'Demo Mode displays static sample metadata solely for UI evaluation. It does not inspect uploaded pixels or represent trained neural network inference.',
      efficientNetScore: 93.4,
      vitScore: 95.0,
      fusedScore: 94.2,
      width: 1280,
      height: 960,
      frameScores: [
        {
          frameIndex: 0,
          timestampSeconds: 0,
          label: 'REAL',
          confidenceScore: 94.2,
          fakeProbability: 0.058,
          faceDetected: true,
          suspicious: false,
          note: 'Sample reference frame — UI preview only',
        },
      ],
      pipelineStages: [
        { name: 'File Validation', status: 'completed', detail: 'JPEG format and size bounds checked (1.76 MB).' },
        { name: 'Face Detection & Alignment', status: 'completed', detail: 'Demo fixture simulates 1 centered frontal face crop (224x224).' },
        { name: 'EfficientNet-B0 Branch', status: 'skipped', detail: 'Sample fixture value shown; no PyTorch checkpoint connected.' },
        { name: 'ViT-B/16 Global Branch', status: 'skipped', detail: 'Sample fixture value shown; connect Production API for live inference.' },
        { name: 'Explainability Layer', status: 'unavailable', detail: 'Disabled in Demo Mode so fabricated heatmaps are never displayed.' },
      ],
    },
  },
  {
    key: 'demo-synthetic-portrait',
    label: 'Frontal Portrait (Flagged Sample)',
    description: 'Studio headshot fixture demonstrating how a FAKE verdict and review warnings appear.',
    mediaType: 'image',
    fileName: 'sample_portrait_flagged.jpg',
    fileSizeBytes: 1_518_920,
    mimeType: 'image/jpeg',
    previewUrl: '/src/assets/images/sample_portrait_synthetic_1798526434772.jpg',
    width: 1280,
    height: 960,
    detail: {
      prediction: 'FAKE',
      confidenceScore: 87.6,
      frameCount: 1,
      suspiciousFrameCount: 1,
      backboneSummary: 'DEMO SAMPLE — EfficientNet-B0 + ViT-B/16 fusion interface preview (no live model weights loaded)',
      attentionAvailable: false,
      attentionHeatmapUrl: null,
      attentionSummary:
        'No synthetic heatmap is generated in Demo Mode. Real ViT attention rollout maps appear here only when returned by an authenticated PyTorch inference service.',
      explanationSummary:
        'This sample demonstrates the high-risk alert state and forensic report workflow. Once connected to a fine-tuned model (e.g., trained on FaceForensics++ or DFDC), this panel presents actual feature-fusion weights and suspicious facial region summaries.',
      limitationsNote:
        'Demo Mode fixture only. Do not use this sample classification for evidentiary, academic evaluation, or authenticity decisions.',
      efficientNetScore: 85.1,
      vitScore: 89.4,
      fusedScore: 87.6,
      width: 1280,
      height: 960,
      frameScores: [
        {
          frameIndex: 0,
          timestampSeconds: 0,
          label: 'FAKE',
          confidenceScore: 87.6,
          fakeProbability: 0.876,
          faceDetected: true,
          suspicious: true,
          note: 'Sample flagged fixture — UI preview only',
        },
      ],
      pipelineStages: [
        { name: 'File Validation', status: 'completed', detail: 'JPEG metadata validated against upload policy (1.45 MB).' },
        { name: 'Face Detection & Alignment', status: 'completed', detail: 'Demo fixture simulates 1 aligned face bounding box.' },
        { name: 'EfficientNet-B0 Branch', status: 'skipped', detail: 'Sample fixture value shown; PyTorch service offline.' },
        { name: 'ViT-B/16 Global Branch', status: 'skipped', detail: 'Sample fixture value shown; connect external inference URL.' },
        { name: 'Explainability Layer', status: 'unavailable', detail: 'No fabricated heatmap displayed; awaits real model output.' },
      ],
    },
  },
  {
    key: 'demo-broadcast-video',
    label: 'Broadcast Segment (Frame-Level Sample)',
    description: '12-frame broadcast studio sample illustrating video timeline aggregation and suspicious frame markers.',
    mediaType: 'video',
    fileName: 'sample_broadcast_segment.mp4',
    fileSizeBytes: 14_820_416,
    mimeType: 'video/mp4',
    previewUrl: '/src/assets/images/sample_video_frame_1798526436096.jpg',
    width: 1920,
    height: 1080,
    durationSeconds: 24,
    detail: {
      prediction: 'INCONCLUSIVE',
      confidenceScore: 61.4,
      frameCount: 12,
      suspiciousFrameCount: 4,
      backboneSummary: 'DEMO SAMPLE — Frame-level EfficientNet-B0 + ViT-B/16 aggregation preview (no live model connected)',
      attentionAvailable: false,
      attentionHeatmapUrl: null,
      attentionSummary:
        'Attention maps are unavailable in Demo Mode. Production AI Mode displays per-frame ViT attention overlays returned directly by the Python PyTorch backend.',
      explanationSummary:
        'This video sample illustrates how DeepShield AI visualizes temporal frame sampling, flags outlier frames, and aggregates frame-level scores into an overall verdict. Four sample frames cross the 0.50 suspicion threshold, demonstrating an INCONCLUSIVE review status.',
      limitationsNote:
        'Demo Mode displays structured sample frame scores for UI testing only. Video compression, lighting shifts, and occlusion can degrade real detector performance.',
      efficientNetScore: 59.8,
      vitScore: 62.7,
      fusedScore: 61.4,
      durationSeconds: 24,
      width: 1920,
      height: 1080,
      frameScores: [
        { frameIndex: 0, timestampSeconds: 0, label: 'REAL', confidenceScore: 88.2, fakeProbability: 0.118, faceDetected: true, suspicious: false, note: 'Sample frame' },
        { frameIndex: 1, timestampSeconds: 2, label: 'REAL', confidenceScore: 84.5, fakeProbability: 0.155, faceDetected: true, suspicious: false, note: 'Sample frame' },
        { frameIndex: 2, timestampSeconds: 4, label: 'REAL', confidenceScore: 79.1, fakeProbability: 0.209, faceDetected: true, suspicious: false, note: 'Sample frame' },
        { frameIndex: 3, timestampSeconds: 6, label: 'INCONCLUSIVE', confidenceScore: 54.0, fakeProbability: 0.460, faceDetected: true, suspicious: false, note: 'Sample motion blur' },
        { frameIndex: 4, timestampSeconds: 8, label: 'FAKE', confidenceScore: 67.3, fakeProbability: 0.673, faceDetected: true, suspicious: true, note: 'Sample flagged frame' },
        { frameIndex: 5, timestampSeconds: 10, label: 'FAKE', confidenceScore: 74.8, fakeProbability: 0.748, faceDetected: true, suspicious: true, note: 'Sample flagged frame' },
        { frameIndex: 6, timestampSeconds: 12, label: 'FAKE', confidenceScore: 71.2, fakeProbability: 0.712, faceDetected: true, suspicious: true, note: 'Sample flagged frame' },
        { frameIndex: 7, timestampSeconds: 14, label: 'FAKE', confidenceScore: 63.5, fakeProbability: 0.635, faceDetected: true, suspicious: true, note: 'Sample flagged frame' },
        { frameIndex: 8, timestampSeconds: 16, label: 'INCONCLUSIVE', confidenceScore: 52.8, fakeProbability: 0.472, faceDetected: true, suspicious: false, note: 'Sample angle change' },
        { frameIndex: 9, timestampSeconds: 18, label: 'REAL', confidenceScore: 81.6, fakeProbability: 0.184, faceDetected: true, suspicious: false, note: 'Sample frame' },
        { frameIndex: 10, timestampSeconds: 20, label: 'REAL', confidenceScore: 86.0, fakeProbability: 0.140, faceDetected: true, suspicious: false, note: 'Sample frame' },
        { frameIndex: 11, timestampSeconds: 22, label: 'REAL', confidenceScore: 87.9, fakeProbability: 0.121, faceDetected: true, suspicious: false, note: 'Sample frame' },
      ],
      pipelineStages: [
        { name: 'File Validation', status: 'completed', detail: 'MP4 container validated (14.13 MB, 24s sample fixture).' },
        { name: 'Frame Sampling', status: 'completed', detail: 'Demo fixture represents 12 uniformly sampled frames (0.5 fps).' },
        { name: 'Face Detection & Alignment', status: 'completed', detail: '12/12 sample frames annotated as frontal speaker detected.' },
        { name: 'EfficientNet-B0 + ViT-B/16', status: 'skipped', detail: 'Sample fixture scores loaded; external PyTorch service not connected.' },
        { name: 'Temporal Score Aggregation', status: 'completed', detail: 'Demo preview aggregates 4 flagged frames into INCONCLUSIVE status.' },
      ],
    },
  },
];

export function getSamplePreviewByKey(key?: string): string | null {
  if (!key) return null;
  const match = DEMO_SAMPLE_PRESETS.find((preset) => preset.key === key);
  return match ? match.previewUrl : null;
}

export function getSamplePresetByKey(key?: string): DemoSamplePreset | undefined {
  if (!key) return undefined;
  return DEMO_SAMPLE_PRESETS.find((preset) => preset.key === key);
}
