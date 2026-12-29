import { auth } from '../lib/firebase';
import type { AnalysisDetail, ModelServiceStatus } from '../types/deepshield';

async function getBearerHeader(): Promise<Record<string, string>> {
  const user = auth.currentUser;
  if (!user) return {};
  try {
    const token = await user.getIdToken();
    return { Authorization: `Bearer ${token}` };
  } catch {
    return {};
  }
}

export async function checkModelServiceStatus(): Promise<ModelServiceStatus> {
  const res = await fetch('/api/model/status');
  if (!res.ok) {
    throw new Error(`Model status check failed with HTTP ${res.status}.`);
  }
  return (await res.json()) as ModelServiceStatus;
}

export async function runProductionImageAnalysis(file: File): Promise<AnalysisDetail> {
  const headers = await getBearerHeader();
  if (!headers.Authorization) {
    throw new Error('Please sign in before submitting media to the Production AI API.');
  }
  const form = new FormData();
  form.append('file', file);
  form.append('mode', 'production');

  const res = await fetch('/api/analyze/image', {
    method: 'POST',
    headers,
    body: form,
  });
  const payload = (await res.json().catch(() => ({}))) as { error?: string } & AnalysisDetail;
  if (!res.ok) {
    throw new Error(
      payload.error ||
        `Production AI inference failed (HTTP ${res.status}). Verify INFERENCE_API_URL is running and reachable.`
    );
  }
  return payload;
}

export async function runProductionVideoAnalysis(file: File): Promise<AnalysisDetail> {
  const headers = await getBearerHeader();
  if (!headers.Authorization) {
    throw new Error('Please sign in before submitting video to the Production AI API.');
  }
  const form = new FormData();
  form.append('file', file);
  form.append('mode', 'production');

  const res = await fetch('/api/analyze/video', {
    method: 'POST',
    headers,
    body: form,
  });
  const payload = (await res.json().catch(() => ({}))) as { error?: string } & AnalysisDetail;
  if (!res.ok) {
    throw new Error(
      payload.error ||
        `Production AI video inference failed (HTTP ${res.status}). Verify INFERENCE_API_URL is running and reachable.`
    );
  }
  return payload;
}
