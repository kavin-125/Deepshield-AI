import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import {
  FIELD_LIMITS,
  type AnalysisDetail,
  type AnalysisMode,
  type AnalysisSummary,
  type FrameScore,
  type UserProfile,
} from '../types/deepshield';

function toIsoString(val: unknown): string {
  if (val instanceof Timestamp) return val.toDate().toISOString();
  if (typeof val === 'string') return val;
  return new Date().toISOString();
}

function clampString(value: string | undefined, max: number, fallback = ''): string {
  return (value ?? fallback).slice(0, max);
}

export async function fetchUserProfile(uid: string): Promise<UserProfile | null> {
  const path = `users/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    if (!snap.exists()) return null;
    const data = snap.data();
    return {
      uid: String(data.uid),
      displayName: String(data.displayName),
      email: String(data.email),
      organization: typeof data.organization === 'string' ? data.organization : '',
      preferredMode: data.preferredMode === 'production' ? 'production' : 'demo',
      createdAt: toIsoString(data.createdAt),
      updatedAt: toIsoString(data.updatedAt),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function ensureUserProfile(params: {
  uid: string;
  displayName: string;
  email: string;
  emailVerified: boolean;
}): Promise<UserProfile | null> {
  if (!params.emailVerified) return null;
  const existing = await fetchUserProfile(params.uid);
  if (existing) return existing;

  const path = `users/${params.uid}`;
  try {
    const safeName = clampString(params.displayName || params.email.split('@')[0] || 'Researcher', FIELD_LIMITS.displayNameMax);
    const safeEmail = clampString(params.email, FIELD_LIMITS.emailMax);
    await setDoc(doc(db, 'users', params.uid), {
      uid: params.uid,
      displayName: safeName,
      email: safeEmail,
      organization: '',
      preferredMode: 'demo' as AnalysisMode,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    const nowIso = new Date().toISOString();
    return {
      uid: params.uid,
      displayName: safeName,
      email: safeEmail,
      organization: '',
      preferredMode: 'demo',
      createdAt: nowIso,
      updatedAt: nowIso,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateUserProfile(
  uid: string,
  updates: { displayName: string; organization?: string; preferredMode: AnalysisMode }
): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      displayName: clampString(updates.displayName.trim() || 'Researcher', FIELD_LIMITS.displayNameMax),
      organization: clampString((updates.organization || '').trim(), FIELD_LIMITS.organizationMax),
      preferredMode: updates.preferredMode,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function listUserAnalyses(uid: string): Promise<AnalysisSummary[]> {
  const path = 'analyses';
  try {
    const q = query(collection(db, path), where('userId', '==', uid), limit(100));
    const snap = await getDocs(q);
    const items: AnalysisSummary[] = snap.docs.map((d) => {
      const data = d.data();
      return {
        id: String(data.id),
        userId: String(data.userId),
        mediaType: data.mediaType === 'video' ? 'video' : 'image',
        fileName: String(data.fileName),
        fileSizeBytes: Number(data.fileSizeBytes) || 0,
        mimeType: String(data.mimeType),
        prediction:
          data.prediction === 'REAL' || data.prediction === 'FAKE'
            ? data.prediction
            : 'INCONCLUSIVE',
        confidenceScore: Number(data.confidenceScore) || 0,
        mode: data.mode === 'production' ? 'production' : 'demo',
        modelVersion: String(data.modelVersion),
        frameCount: Number(data.frameCount) || 1,
        suspiciousFrameCount: Number(data.suspiciousFrameCount) || 0,
        sampleAssetKey: typeof data.sampleAssetKey === 'string' ? data.sampleAssetKey : undefined,
        createdAt: toIsoString(data.createdAt),
      };
    });
    return items.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveAnalysisAtomically(detail: AnalysisDetail): Promise<void> {
  const { summary } = detail;
  const path = `analyses/${summary.id}`;
  try {
    const batch = writeBatch(db);
    const summaryRef = doc(db, 'analyses', summary.id);
    const resultRef = doc(db, 'analysis_results', summary.id);

    const summaryPayload: Record<string, unknown> = {
      id: summary.id,
      userId: summary.userId,
      mediaType: summary.mediaType,
      fileName: clampString(summary.fileName, FIELD_LIMITS.fileNameMax, 'media_file'),
      fileSizeBytes: Math.max(0, Math.round(summary.fileSizeBytes)),
      mimeType: clampString(summary.mimeType, 64, 'application/octet-stream'),
      prediction: summary.prediction,
      confidenceScore: Math.max(0, Math.min(100, Number(summary.confidenceScore))),
      mode: summary.mode,
      modelVersion: clampString(summary.modelVersion, FIELD_LIMITS.modelVersionMax, 'Demo Fixture'),
      frameCount: Math.max(1, Math.min(300, Math.round(summary.frameCount))),
      suspiciousFrameCount: Math.max(
        0,
        Math.min(Math.round(summary.frameCount), Math.round(summary.suspiciousFrameCount))
      ),
      createdAt: serverTimestamp(),
    };
    if (summary.sampleAssetKey) {
      summaryPayload.sampleAssetKey = clampString(summary.sampleAssetKey, 64);
    }

    const boundedFrames = detail.frameScores.slice(0, FIELD_LIMITS.maxFrameScores).map((f: FrameScore) => ({
      frameIndex: f.frameIndex,
      timestampSeconds: f.timestampSeconds,
      label: f.label,
      confidenceScore: Number(f.confidenceScore),
      fakeProbability: Number(f.fakeProbability),
      faceDetected: Boolean(f.faceDetected),
      suspicious: Boolean(f.suspicious),
      ...(f.note ? { note: clampString(f.note, 120) } : {}),
    }));

    const resultPayload: Record<string, unknown> = {
      analysisId: summary.id,
      userId: summary.userId,
      mode: summary.mode,
      modelVersion: clampString(summary.modelVersion, FIELD_LIMITS.modelVersionMax, 'Demo Fixture'),
      backboneSummary: clampString(detail.backboneSummary, FIELD_LIMITS.backboneSummaryMax, 'N/A'),
      attentionAvailable: Boolean(detail.attentionAvailable),
      explanationSummary: clampString(detail.explanationSummary, FIELD_LIMITS.explanationSummaryMax, 'N/A'),
      limitationsNote: clampString(detail.limitationsNote, FIELD_LIMITS.limitationsNoteMax, 'Review carefully.'),
      frameScores: boundedFrames,
      createdAt: serverTimestamp(),
    };
    if (detail.attentionSummary) {
      resultPayload.attentionSummary = clampString(detail.attentionSummary, FIELD_LIMITS.attentionSummaryMax);
    }
    if (typeof detail.efficientNetScore === 'number') resultPayload.efficientNetScore = detail.efficientNetScore;
    if (typeof detail.vitScore === 'number') resultPayload.vitScore = detail.vitScore;
    if (typeof detail.fusedScore === 'number') resultPayload.fusedScore = detail.fusedScore;
    if (typeof detail.durationSeconds === 'number') resultPayload.durationSeconds = detail.durationSeconds;
    if (typeof detail.width === 'number') resultPayload.width = Math.round(detail.width);
    if (typeof detail.height === 'number') resultPayload.height = Math.round(detail.height);

    batch.set(summaryRef, summaryPayload);
    batch.set(resultRef, resultPayload);
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchAnalysisDetail(summary: AnalysisSummary): Promise<AnalysisDetail | null> {
  const path = `analysis_results/${summary.id}`;
  try {
    const snap = await getDoc(doc(db, 'analysis_results', summary.id));
    if (!snap.exists()) return null;
    const data = snap.data();
    return {
      summary,
      backboneSummary: String(data.backboneSummary || ''),
      attentionAvailable: Boolean(data.attentionAvailable),
      attentionSummary: typeof data.attentionSummary === 'string' ? data.attentionSummary : undefined,
      attentionHeatmapUrl: null,
      explanationSummary: String(data.explanationSummary || ''),
      limitationsNote: String(data.limitationsNote || ''),
      frameScores: Array.isArray(data.frameScores) ? (data.frameScores as FrameScore[]) : [],
      efficientNetScore: typeof data.efficientNetScore === 'number' ? data.efficientNetScore : undefined,
      vitScore: typeof data.vitScore === 'number' ? data.vitScore : undefined,
      fusedScore: typeof data.fusedScore === 'number' ? data.fusedScore : undefined,
      durationSeconds: typeof data.durationSeconds === 'number' ? data.durationSeconds : undefined,
      width: typeof data.width === 'number' ? data.width : undefined,
      height: typeof data.height === 'number' ? data.height : undefined,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function deleteAnalysisAtomically(analysisId: string): Promise<void> {
  const path = `analyses/${analysisId}`;
  try {
    const batch = writeBatch(db);
    batch.delete(doc(db, 'analyses', analysisId));
    batch.delete(doc(db, 'analysis_results', analysisId));
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
