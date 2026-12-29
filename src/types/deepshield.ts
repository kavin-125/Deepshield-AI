export type AnalysisMode = 'demo' | 'production';
export type MediaType = 'image' | 'video';
export type PredictionLabel = 'REAL' | 'FAKE' | 'INCONCLUSIVE';

export type AppRoute =
  | 'landing'
  | 'login'
  | 'register'
  | 'forgot-password'
  | 'dashboard'
  | 'analyze-image'
  | 'analyze-video'
  | 'results'
  | 'history'
  | 'settings';

export interface FrameScore {
  frameIndex: number;
  timestampSeconds: number;
  label: PredictionLabel;
  confidenceScore: number; // 0-100
  fakeProbability: number; // 0-1
  faceDetected: boolean;
  suspicious: boolean;
  note?: string;
}

export interface PipelineStageResult {
  name: string;
  status: 'completed' | 'skipped' | 'unavailable';
  detail: string;
}

export interface AnalysisSummary {
  id: string;
  userId: string;
  mediaType: MediaType;
  fileName: string;
  fileSizeBytes: number;
  mimeType: string;
  prediction: PredictionLabel;
  confidenceScore: number; // 0-100
  mode: AnalysisMode;
  modelVersion: string;
  frameCount: number;
  suspiciousFrameCount: number;
  sampleAssetKey?: string;
  createdAt: string; // ISO string for UI
}

export interface AnalysisDetail {
  summary: AnalysisSummary;
  backboneSummary: string;
  attentionAvailable: boolean;
  attentionSummary?: string;
  attentionHeatmapUrl?: string | null; // Strictly null unless returned by real model
  explanationSummary: string;
  limitationsNote: string;
  frameScores: FrameScore[];
  efficientNetScore?: number;
  vitScore?: number;
  fusedScore?: number;
  durationSeconds?: number;
  width?: number;
  height?: number;
  pipelineStages?: PipelineStageResult[];
}

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  organization?: string;
  preferredMode: AnalysisMode;
  createdAt: string;
  updatedAt: string;
}

export interface ModelServiceStatus {
  mode: AnalysisMode;
  externalApiConfigured: boolean;
  externalApiReachable: boolean;
  endpointHost: string | null;
  activeModelVersion: string;
  supportedCapabilities: {
    imageAnalysis: boolean;
    videoAnalysis: boolean;
    attentionMaps: boolean;
    faceDetection: boolean;
  };
  message: string;
  checkedAt: string;
}

export const FIELD_LIMITS = {
  idPattern: /^[a-zA-Z0-9_-]+$/,
  displayNameMax: 80,
  emailMax: 160,
  organizationMax: 100,
  fileNameMax: 180,
  modelVersionMax: 80,
  backboneSummaryMax: 240,
  attentionSummaryMax: 600,
  explanationSummaryMax: 1200,
  limitationsNoteMax: 600,
  maxFrameScores: 32,
  maxImageBytes: 10 * 1024 * 1024, // 10 MB
  maxVideoBytes: 50 * 1024 * 1024, // 50 MB
} as const;
