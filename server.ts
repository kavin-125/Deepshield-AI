import crypto from 'crypto';
import dotenv from 'dotenv';
import express, { type NextFunction, type Request, type Response } from 'express';
import fs from 'fs';
import multer from 'multer';
import os from 'os';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { z } from 'zod';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function resolvePort(): number {
  const portFlagIdx = process.argv.indexOf('--port');
  if (portFlagIdx !== -1 && process.argv[portFlagIdx + 1]) {
    const cliPort = Number(process.argv[portFlagIdx + 1]);
    if (Number.isInteger(cliPort) && cliPort > 0 && cliPort < 65536) return cliPort;
  }
  const envDefault = Number(process.env.DEFAULT_APP_PORT);
  if (Number.isInteger(envDefault) && envDefault > 0 && envDefault < 65536) return envDefault;
  const envPort = Number(process.env.PORT);
  const nginxPort = Number(process.env.NGINX_PORT);
  if (Number.isInteger(envPort) && envPort > 0 && envPort < 65536 && envPort !== nginxPort) {
    return envPort;
  }
  return 3000;
}

const PORT = resolvePort();
const UPLOAD_DIR = path.resolve(os.tmpdir(), 'deepshield-ai-uploads');
if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

// Read Firebase public projectId from generated applet config for ID token verification
let FIREBASE_PROJECT_ID = '';
try {
  const cfgPath = path.resolve(__dirname, 'firebase-applet-config.json');
  if (fs.existsSync(cfgPath)) {
    const parsed = JSON.parse(fs.readFileSync(cfgPath, 'utf-8')) as { projectId?: string };
    FIREBASE_PROJECT_ID = parsed.projectId || '';
  }
} catch {
  FIREBASE_PROJECT_ID = '';
}

// Ephemeral session secret fallback if SESSION_SECRET is unset
const SESSION_SECRET =
  process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 16
    ? process.env.SESSION_SECRET
    : crypto.randomBytes(32).toString('hex');

// Allowed image and video extensions/MIME types
const IMAGE_MIMES = new Set(['image/jpeg', 'image/png']);
const VIDEO_MIMES = new Set(['video/mp4', 'video/quicktime']);
const IMAGE_EXTS = new Set(['.jpg', '.jpeg', '.png']);
const VIDEO_EXTS = new Set(['.mp4', '.mov']);

const MAX_IMAGE_BYTES = 10 * 1024 * 1024; // 10 MB
const MAX_VIDEO_BYTES = 50 * 1024 * 1024; // 50 MB

// Multer storage with randomized filenames strictly confined to UPLOAD_DIR
const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOAD_DIR),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    const safeExt = /^[.a-z0-9]{1,8}$/.test(ext) ? ext : '';
    const token = crypto.randomBytes(16).toString('hex');
    cb(null, `upload_${Date.now()}_${token}${safeExt}`);
  },
});

const imageUpload = multer({
  storage,
  limits: { fileSize: MAX_IMAGE_BYTES, files: 1 },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    if (!IMAGE_MIMES.has(file.mimetype) || !IMAGE_EXTS.has(ext)) {
      return cb(new Error('Only JPG, JPEG, and PNG images are permitted.'));
    }
    cb(null, true);
  },
});

const videoUpload = multer({
  storage,
  limits: { fileSize: MAX_VIDEO_BYTES, files: 1 },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    if (!VIDEO_MIMES.has(file.mimetype) || !VIDEO_EXTS.has(ext)) {
      return cb(new Error('Only MP4 and MOV videos are permitted.'));
    }
    cb(null, true);
  },
});

async function safeUnlink(filePath?: string): Promise<void> {
  if (!filePath) return;
  const resolved = path.resolve(filePath);
  if (!resolved.startsWith(UPLOAD_DIR + path.sep)) return;
  try {
    await fs.promises.unlink(resolved);
  } catch {
    // Ignore already removed temp files
  }
}

async function verifyMagicBytes(filePath: string, kind: 'image' | 'video'): Promise<boolean> {
  const fh = await fs.promises.open(filePath, 'r');
  try {
    const buf = Buffer.alloc(16);
    const { bytesRead } = await fh.read(buf, 0, 16, 0);
    if (bytesRead < 8) return false;
    if (kind === 'image') {
      const isJpeg = buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
      const isPng =
        buf[0] === 0x89 &&
        buf[1] === 0x50 &&
        buf[2] === 0x4e &&
        buf[3] === 0x47 &&
        buf[4] === 0x0d &&
        buf[5] === 0x0a &&
        buf[6] === 0x1a &&
        buf[7] === 0x0a;
      return isJpeg || isPng;
    }
    // MP4/MOV ISO base media file format contains 'ftyp' at bytes 4..7
    const boxType = buf.subarray(4, 8).toString('ascii');
    return boxType === 'ftyp' || boxType === 'moov' || boxType === 'mdat' || boxType === 'wide';
  } finally {
    await fh.close();
  }
}

// Strict external inference API response validation schema
const ExternalFrameScoreSchema = z.object({
  frame_index: z.number().int().min(0),
  timestamp_seconds: z.number().min(0),
  label: z.enum(['REAL', 'FAKE', 'INCONCLUSIVE']),
  confidence_score: z.number().min(0).max(100),
  fake_probability: z.number().min(0).max(1),
  face_detected: z.boolean(),
  suspicious: z.boolean(),
  note: z.string().max(200).optional(),
});

const ExternalInferenceResponseSchema = z.object({
  prediction: z.enum(['REAL', 'FAKE', 'INCONCLUSIVE']),
  confidence_score: z.number().min(0).max(100),
  model_version: z.string().min(1).max(80),
  backbone_summary: z.string().min(1).max(240),
  explanation_summary: z.string().min(1).max(1200),
  attention_available: z.boolean().default(false),
  attention_summary: z.string().max(600).optional(),
  attention_heatmap_url: z.string().url().nullable().optional(),
  efficientnet_score: z.number().min(0).max(100).optional(),
  vit_score: z.number().min(0).max(100).optional(),
  fused_score: z.number().min(0).max(100).optional(),
  frame_count: z.number().int().min(1).max(300),
  suspicious_frame_count: z.number().int().min(0).max(300),
  frame_scores: z.array(ExternalFrameScoreSchema).max(32),
  width: z.number().int().min(1).max(16384).optional(),
  height: z.number().int().min(1).max(16384).optional(),
  duration_seconds: z.number().min(0).max(3600).optional(),
});

function sanitizeInferenceBaseUrl(): string | null {
  const raw = (process.env.INFERENCE_API_URL || '').trim();
  if (!raw) return null;
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null;
    return parsed.toString().replace(/\/+$/, '');
  } catch {
    return null;
  }
}

// REST API auth store (scrypt-hashed passwords + HMAC Bearer tokens held in memory)
interface LocalRestUser {
  uid: string;
  email: string;
  displayName: string;
  passwordSalt: string;
  passwordHash: string;
  createdAt: string;
}

const localRestUsers = new Map<string, LocalRestUser>();
const revokedTokens = new Set<string>();

interface ServerAnalysisRecord {
  id: string;
  userId: string;
  mediaType: 'image' | 'video';
  fileName: string;
  fileSizeBytes: number;
  mimeType: string;
  prediction: 'REAL' | 'FAKE' | 'INCONCLUSIVE';
  confidenceScore: number;
  mode: 'demo' | 'production';
  modelVersion: string;
  frameCount: number;
  suspiciousFrameCount: number;
  backboneSummary: string;
  attentionAvailable: boolean;
  attentionSummary?: string;
  attentionHeatmapUrl?: string | null;
  explanationSummary: string;
  limitationsNote: string;
  frameScores: Array<{
    frameIndex: number;
    timestampSeconds: number;
    label: 'REAL' | 'FAKE' | 'INCONCLUSIVE';
    confidenceScore: number;
    fakeProbability: number;
    faceDetected: boolean;
    suspicious: boolean;
    note?: string;
  }>;
  createdAt: string;
}

const serverAnalysisStore = new Map<string, ServerAnalysisRecord>();

function signSessionToken(uid: string, email: string): string {
  const payload = Buffer.from(
    JSON.stringify({ uid, email, exp: Date.now() + 24 * 60 * 60 * 1000, jti: crypto.randomBytes(8).toString('hex') })
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  return `ds.${payload}.${sig}`;
}

function verifySessionToken(token: string): { uid: string; email: string } | null {
  if (revokedTokens.has(token) || !token.startsWith('ds.')) return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [, payload, sig] = parts;
  const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf-8')) as {
      uid: string;
      email: string;
      exp: number;
    };
    if (!data.uid || typeof data.exp !== 'number' || data.exp < Date.now()) return null;
    return { uid: data.uid, email: data.email };
  } catch {
    return null;
  }
}

// Cache Google public x509 certs for Firebase ID token RS256 verification
let cachedCerts: { certs: Record<string, string>; expiresAt: number } | null = null;

async function getGooglePublicCerts(): Promise<Record<string, string>> {
  if (cachedCerts && Date.now() < cachedCerts.expiresAt) return cachedCerts.certs;
  const res = await fetch(
    'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com'
  );
  if (!res.ok) throw new Error('Unable to fetch Firebase public verification certificates.');
  const certs = (await res.json()) as Record<string, string>;
  const cacheControl = res.headers.get('cache-control') || '';
  const maxAgeMatch = /max-age=(\d+)/.exec(cacheControl);
  const maxAgeMs = maxAgeMatch ? Number(maxAgeMatch[1]) * 1000 : 3600_000;
  cachedCerts = { certs, expiresAt: Date.now() + maxAgeMs };
  return certs;
}

async function verifyFirebaseIdToken(token: string): Promise<{ uid: string; email: string } | null> {
  if (!FIREBASE_PROJECT_ID) return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  try {
    const header = JSON.parse(Buffer.from(parts[0], 'base64url').toString('utf-8')) as {
      alg?: string;
      kid?: string;
    };
    const payload = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf-8')) as {
      iss?: string;
      aud?: string;
      sub?: string;
      email?: string;
      exp?: number;
      iat?: number;
    };
    if (header.alg !== 'RS256' || !header.kid) return null;
    const nowSec = Math.floor(Date.now() / 1000);
    if (
      payload.aud !== FIREBASE_PROJECT_ID ||
      payload.iss !== `https://securetoken.google.com/${FIREBASE_PROJECT_ID}` ||
      !payload.sub ||
      typeof payload.exp !== 'number' ||
      payload.exp < nowSec
    ) {
      return null;
    }
    const certs = await getGooglePublicCerts();
    const pem = certs[header.kid];
    if (!pem) return null;
    const verifier = crypto.createVerify('RSA-SHA256');
    verifier.update(`${parts[0]}.${parts[1]}`);
    verifier.end();
    const signature = Buffer.from(parts[2], 'base64url');
    if (!verifier.verify(pem, signature)) return null;
    return { uid: payload.sub, email: payload.email || '' };
  } catch {
    return null;
  }
}

interface AuthedRequest extends Request {
  user?: { uid: string; email: string };
}

async function requireAuth(req: AuthedRequest, res: Response, next: NextFunction): Promise<void> {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required. Provide a valid Bearer token.' });
    return;
  }
  const token = authHeader.slice('Bearer '.length).trim();
  const localUser = verifySessionToken(token);
  if (localUser) {
    req.user = localUser;
    next();
    return;
  }
  const fbUser = await verifyFirebaseIdToken(token);
  if (fbUser) {
    req.user = fbUser;
    next();
    return;
  }
  res.status(401).json({ error: 'Invalid or expired authentication token.' });
}

const RegisterSchema = z.object({
  displayName: z.string().trim().min(2).max(80),
  email: z.string().trim().email().max(160),
  password: z.string().min(8).max(128),
});

const LoginSchema = z.object({
  email: z.string().trim().email().max(160),
  password: z.string().min(1).max(128),
});

async function forwardToExternalModel(
  filePath: string,
  originalName: string,
  mimeType: string,
  mediaType: 'image' | 'video'
): Promise<z.infer<typeof ExternalInferenceResponseSchema>> {
  const baseUrl = sanitizeInferenceBaseUrl();
  if (!baseUrl) {
    const err = new Error(
      'Production AI inference service is not configured. Set INFERENCE_API_URL in server environment variables to connect your PyTorch EfficientNet-B0 + ViT-B/16 service.'
    ) as Error & { statusCode?: number };
    err.statusCode = 503;
    throw err;
  }

  const endpoint = `${baseUrl}/predict/${mediaType}`;
  const buffer = await fs.promises.readFile(filePath);
  const form = new FormData();
  const blob = new Blob([buffer], { type: mimeType });
  form.append('file', blob, originalName);

  const headers: Record<string, string> = {};
  if (process.env.INFERENCE_API_KEY) {
    headers['X-API-Key'] = process.env.INFERENCE_API_KEY;
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 30_000);
  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers,
      body: form,
      signal: controller.signal,
    });
    if (!response.ok) {
      const err = new Error(
        `External inference service returned HTTP ${response.status}. Verify the PyTorch service health and checkpoint availability.`
      ) as Error & { statusCode?: number };
      err.statusCode = 502;
      throw err;
    }
    const rawJson = await response.json();
    const parsed = ExternalInferenceResponseSchema.safeParse(rawJson);
    if (!parsed.success) {
      const err = new Error(
        'External inference service returned a payload that failed schema validation.'
      ) as Error & { statusCode?: number };
      err.statusCode = 502;
      throw err;
    }
    return parsed.data;
  } catch (error) {
    if ((error as Error & { statusCode?: number }).statusCode) throw error;
    const err = new Error(
      'Unable to reach the configured Production AI inference service. Ensure the Python PyTorch API is running and accessible.'
    ) as Error & { statusCode?: number };
    err.statusCode = 503;
    throw err;
  } finally {
    clearTimeout(timeout);
  }
}

function buildApp() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '1mb' }));

  // Basic security headers for API responses
  app.use('/api', (_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'no-store');
    next();
  });

  // Model connection status endpoint (never reveals secret keys or full private URLs)
  app.get('/api/model/status', async (_req, res) => {
    const baseUrl = sanitizeInferenceBaseUrl();
    if (!baseUrl) {
      res.json({
        mode: 'demo',
        externalApiConfigured: false,
        externalApiReachable: false,
        endpointHost: null,
        activeModelVersion: 'Demo Fixture v1.0 (No Live Checkpoint)',
        supportedCapabilities: {
          imageAnalysis: true,
          videoAnalysis: true,
          attentionMaps: false,
          faceDetection: false,
        },
        message:
          'No external PyTorch inference API is configured. Demo Mode uses clearly labelled sample fixtures only.',
        checkedAt: new Date().toISOString(),
      });
      return;
    }

    const host = new URL(baseUrl).host;
    let reachable = false;
    let activeVersion = 'External PyTorch Service (Unreachable)';
    let attentionMaps = false;

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 4_000);
    try {
      const headers: Record<string, string> = {};
      if (process.env.INFERENCE_API_KEY) {
        headers['X-API-Key'] = process.env.INFERENCE_API_KEY;
      }
      const probe = await fetch(`${baseUrl}/health`, { headers, signal: controller.signal });
      if (probe.ok) {
        reachable = true;
        const body = (await probe.json().catch(() => ({}))) as {
          model_version?: string;
          attention_maps?: boolean;
        };
        activeVersion = body.model_version || 'Hybrid EfficientNet-B0 + ViT-B/16';
        attentionMaps = Boolean(body.attention_maps);
      }
    } catch {
      reachable = false;
    } finally {
      clearTimeout(timeout);
    }

    res.json({
      mode: reachable ? 'production' : 'demo',
      externalApiConfigured: true,
      externalApiReachable: reachable,
      endpointHost: host,
      activeModelVersion: activeVersion,
      supportedCapabilities: {
        imageAnalysis: reachable,
        videoAnalysis: reachable,
        attentionMaps,
        faceDetection: reachable,
      },
      message: reachable
        ? 'Connected to the external PyTorch inference service.'
        : 'INFERENCE_API_URL is configured but the health endpoint could not be reached.',
      checkedAt: new Date().toISOString(),
    });
  });

  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      inferenceConfigured: Boolean(sanitizeInferenceBaseUrl()),
      timestamp: new Date().toISOString(),
    });
  });

  // POST /api/auth/register
  app.post('/api/auth/register', (req, res) => {
    const parsed = RegisterSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid registration details.', details: parsed.error.flatten() });
      return;
    }
    const email = parsed.data.email.toLowerCase();
    if (localRestUsers.has(email)) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }
    const salt = crypto.randomBytes(16).toString('hex');
    const hash = crypto.scryptSync(parsed.data.password, salt, 64).toString('hex');
    const uid = `usr_${crypto.randomBytes(10).toString('hex')}`;
    const user: LocalRestUser = {
      uid,
      email,
      displayName: parsed.data.displayName,
      passwordSalt: salt,
      passwordHash: hash,
      createdAt: new Date().toISOString(),
    };
    localRestUsers.set(email, user);
    const token = signSessionToken(uid, email);
    res.status(201).json({
      token,
      user: { uid: user.uid, email: user.email, displayName: user.displayName, createdAt: user.createdAt },
    });
  });

  // POST /api/auth/login
  app.post('/api/auth/login', (req, res) => {
    const parsed = LoginSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Provide a valid email and password.' });
      return;
    }
    const email = parsed.data.email.toLowerCase();
    const user = localRestUsers.get(email);
    if (!user) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }
    const candidate = crypto.scryptSync(parsed.data.password, user.passwordSalt, 64);
    const stored = Buffer.from(user.passwordHash, 'hex');
    if (candidate.length !== stored.length || !crypto.timingSafeEqual(candidate, stored)) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }
    const token = signSessionToken(user.uid, user.email);
    res.json({
      token,
      user: { uid: user.uid, email: user.email, displayName: user.displayName, createdAt: user.createdAt },
    });
  });

  app.post('/api/auth/logout', (req, res) => {
    const authHeader = req.headers.authorization || '';
    if (authHeader.startsWith('Bearer ')) {
      revokedTokens.add(authHeader.slice('Bearer '.length).trim());
    }
    res.json({ ok: true });
  });

  // POST /api/analyze/image
  app.post('/api/analyze/image', requireAuth, (req: AuthedRequest, res: Response) => {
    imageUpload.single('file')(req, res, async (uploadErr) => {
      if (uploadErr) {
        res.status(400).json({ error: uploadErr instanceof Error ? uploadErr.message : 'Invalid image upload.' });
        return;
      }
      const mode = req.body?.mode === 'demo' ? 'demo' : 'production';
      const file = req.file;
      if (!file) {
        res.status(400).json({ error: 'Please attach a JPG, JPEG, or PNG image file under field name "file".' });
        return;
      }

      try {
        const validSignature = await verifyMagicBytes(file.path, 'image');
        if (!validSignature) {
          res.status(400).json({ error: 'File contents do not match a valid JPEG or PNG image signature.' });
          return;
        }

        if (mode === 'demo') {
          res.status(400).json({
            error:
              'Demo Mode never fabricates predictions for arbitrary user uploads. Select one of the labelled Demo Sample presets for UI evaluation, or switch to Production AI Mode with INFERENCE_API_URL configured.',
          });
          return;
        }

        const safeOriginalName = path.basename(file.originalname || 'image.jpg').slice(0, 180);
        const inference = await forwardToExternalModel(file.path, safeOriginalName, file.mimetype, 'image');
        const id = `ds_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;
        const record: ServerAnalysisRecord = {
          id,
          userId: req.user!.uid,
          mediaType: 'image',
          fileName: safeOriginalName,
          fileSizeBytes: file.size,
          mimeType: file.mimetype,
          prediction: inference.prediction,
          confidenceScore: inference.confidence_score,
          mode: 'production',
          modelVersion: inference.model_version,
          frameCount: inference.frame_count,
          suspiciousFrameCount: inference.suspicious_frame_count,
          backboneSummary: inference.backbone_summary,
          attentionAvailable: inference.attention_available,
          attentionSummary: inference.attention_summary,
          attentionHeatmapUrl: inference.attention_heatmap_url ?? null,
          explanationSummary: inference.explanation_summary,
          limitationsNote:
            'Predictions from automated deepfake detectors are probabilistic and can be affected by heavy compression, low lighting, occlusion, or unseen synthesis methods.',
          frameScores: inference.frame_scores.map((f) => ({
            frameIndex: f.frame_index,
            timestampSeconds: f.timestamp_seconds,
            label: f.label,
            confidenceScore: f.confidence_score,
            fakeProbability: f.fake_probability,
            faceDetected: f.face_detected,
            suspicious: f.suspicious,
            note: f.note,
          })),
          createdAt: new Date().toISOString(),
        };
        serverAnalysisStore.set(id, record);
        res.status(200).json({
          summary: {
            id: record.id,
            userId: record.userId,
            mediaType: record.mediaType,
            fileName: record.fileName,
            fileSizeBytes: record.fileSizeBytes,
            mimeType: record.mimeType,
            prediction: record.prediction,
            confidenceScore: record.confidenceScore,
            mode: record.mode,
            modelVersion: record.modelVersion,
            frameCount: record.frameCount,
            suspiciousFrameCount: record.suspiciousFrameCount,
            createdAt: record.createdAt,
          },
          backboneSummary: record.backboneSummary,
          attentionAvailable: record.attentionAvailable,
          attentionSummary: record.attentionSummary,
          attentionHeatmapUrl: record.attentionHeatmapUrl,
          explanationSummary: record.explanationSummary,
          limitationsNote: record.limitationsNote,
          frameScores: record.frameScores,
          efficientNetScore: inference.efficientnet_score,
          vitScore: inference.vit_score,
          fusedScore: inference.fused_score,
          width: inference.width,
          height: inference.height,
        });
      } catch (error) {
        const err = error as Error & { statusCode?: number };
        res.status(err.statusCode || 500).json({
          error: err.message || 'Image analysis failed.',
          code: err.statusCode === 503 ? 'INFERENCE_UNAVAILABLE' : 'ANALYSIS_FAILED',
        });
      } finally {
        await safeUnlink(file.path);
      }
    });
  });

  // POST /api/analyze/video
  app.post('/api/analyze/video', requireAuth, (req: AuthedRequest, res: Response) => {
    videoUpload.single('file')(req, res, async (uploadErr) => {
      if (uploadErr) {
        res.status(400).json({ error: uploadErr instanceof Error ? uploadErr.message : 'Invalid video upload.' });
        return;
      }
      const mode = req.body?.mode === 'demo' ? 'demo' : 'production';
      const file = req.file;
      if (!file) {
        res.status(400).json({ error: 'Please attach an MP4 or MOV video file under field name "file".' });
        return;
      }

      try {
        const validSignature = await verifyMagicBytes(file.path, 'video');
        if (!validSignature) {
          res.status(400).json({ error: 'File contents do not match a valid MP4 or MOV video container.' });
          return;
        }

        if (mode === 'demo') {
          res.status(400).json({
            error:
              'Demo Mode never fabricates predictions for arbitrary video uploads. Use the labelled broadcast video sample for UI evaluation, or configure INFERENCE_API_URL for Production AI Mode.',
          });
          return;
        }

        const safeOriginalName = path.basename(file.originalname || 'video.mp4').slice(0, 180);
        const inference = await forwardToExternalModel(file.path, safeOriginalName, file.mimetype, 'video');
        const id = `ds_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;
        const record: ServerAnalysisRecord = {
          id,
          userId: req.user!.uid,
          mediaType: 'video',
          fileName: safeOriginalName,
          fileSizeBytes: file.size,
          mimeType: file.mimetype,
          prediction: inference.prediction,
          confidenceScore: inference.confidence_score,
          mode: 'production',
          modelVersion: inference.model_version,
          frameCount: inference.frame_count,
          suspiciousFrameCount: inference.suspicious_frame_count,
          backboneSummary: inference.backbone_summary,
          attentionAvailable: inference.attention_available,
          attentionSummary: inference.attention_summary,
          attentionHeatmapUrl: inference.attention_heatmap_url ?? null,
          explanationSummary: inference.explanation_summary,
          limitationsNote:
            'Video predictions aggregate sampled frames only. Heavy re-encoding, rapid motion blur, or occluded faces may produce inconclusive or erroneous scores.',
          frameScores: inference.frame_scores.map((f) => ({
            frameIndex: f.frame_index,
            timestampSeconds: f.timestamp_seconds,
            label: f.label,
            confidenceScore: f.confidence_score,
            fakeProbability: f.fake_probability,
            faceDetected: f.face_detected,
            suspicious: f.suspicious,
            note: f.note,
          })),
          createdAt: new Date().toISOString(),
        };
        serverAnalysisStore.set(id, record);
        res.status(200).json({
          summary: {
            id: record.id,
            userId: record.userId,
            mediaType: record.mediaType,
            fileName: record.fileName,
            fileSizeBytes: record.fileSizeBytes,
            mimeType: record.mimeType,
            prediction: record.prediction,
            confidenceScore: record.confidenceScore,
            mode: record.mode,
            modelVersion: record.modelVersion,
            frameCount: record.frameCount,
            suspiciousFrameCount: record.suspiciousFrameCount,
            createdAt: record.createdAt,
          },
          backboneSummary: record.backboneSummary,
          attentionAvailable: record.attentionAvailable,
          attentionSummary: record.attentionSummary,
          attentionHeatmapUrl: record.attentionHeatmapUrl,
          explanationSummary: record.explanationSummary,
          limitationsNote: record.limitationsNote,
          frameScores: record.frameScores,
          efficientNetScore: inference.efficientnet_score,
          vitScore: inference.vit_score,
          fusedScore: inference.fused_score,
          width: inference.width,
          height: inference.height,
          durationSeconds: inference.duration_seconds,
        });
      } catch (error) {
        const err = error as Error & { statusCode?: number };
        res.status(err.statusCode || 500).json({
          error: err.message || 'Video analysis failed.',
          code: err.statusCode === 503 ? 'INFERENCE_UNAVAILABLE' : 'ANALYSIS_FAILED',
        });
      } finally {
        await safeUnlink(file.path);
      }
    });
  });

  // GET /api/analysis/history
  app.get('/api/analysis/history', requireAuth, (req: AuthedRequest, res: Response) => {
    const items = Array.from(serverAnalysisStore.values())
      .filter((r) => r.userId === req.user!.uid)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map((r) => ({
        id: r.id,
        userId: r.userId,
        mediaType: r.mediaType,
        fileName: r.fileName,
        fileSizeBytes: r.fileSizeBytes,
        mimeType: r.mimeType,
        prediction: r.prediction,
        confidenceScore: r.confidenceScore,
        mode: r.mode,
        modelVersion: r.modelVersion,
        frameCount: r.frameCount,
        suspiciousFrameCount: r.suspiciousFrameCount,
        createdAt: r.createdAt,
      }));
    res.json({ items });
  });

  // GET /api/analysis/:id
  app.get('/api/analysis/:id', requireAuth, (req: AuthedRequest, res: Response) => {
    const id = req.params.id;
    if (!/^[a-zA-Z0-9_-]{4,64}$/.test(id)) {
      res.status(400).json({ error: 'Invalid analysis ID format.' });
      return;
    }
    const item = serverAnalysisStore.get(id);
    if (!item || item.userId !== req.user!.uid) {
      res.status(404).json({ error: 'Analysis record not found.' });
      return;
    }
    res.json(item);
  });

  // DELETE /api/analysis/:id
  app.delete('/api/analysis/:id', requireAuth, (req: AuthedRequest, res: Response) => {
    const id = req.params.id;
    if (!/^[a-zA-Z0-9_-]{4,64}$/.test(id)) {
      res.status(400).json({ error: 'Invalid analysis ID format.' });
      return;
    }
    const item = serverAnalysisStore.get(id);
    if (!item || item.userId !== req.user!.uid) {
      res.status(404).json({ error: 'Analysis record not found.' });
      return;
    }
    serverAnalysisStore.delete(id);
    res.json({ deleted: true, id });
  });

  // GET /api/analysis/:id/report
  app.get('/api/analysis/:id/report', requireAuth, (req: AuthedRequest, res: Response) => {
    const id = req.params.id;
    if (!/^[a-zA-Z0-9_-]{4,64}$/.test(id)) {
      res.status(400).json({ error: 'Invalid analysis ID format.' });
      return;
    }
    const item = serverAnalysisStore.get(id);
    if (!item || item.userId !== req.user!.uid) {
      res.status(404).json({ error: 'Analysis record not found.' });
      return;
    }
    res.setHeader('Content-Disposition', `attachment; filename="DeepShield_Report_${id}.json"`);
    res.json({
      project: 'DeepShield AI',
      title: 'A Hybrid CNN–Vision Transformer Framework for Robust Deepfake Image and Video Detection',
      generatedAt: new Date().toISOString(),
      analysis: item,
    });
  });

  // Unknown API route handler
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  return app;
}

async function startServer() {
  const app = buildApp();
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`DeepShield AI server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start DeepShield AI server:', err);
  process.exit(1);
});
