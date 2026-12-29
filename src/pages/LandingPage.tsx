import { useState } from 'react';
import {
  ArrowRight,
  Cpu,
  FileCheck2,
  FileVideo,
  Layers,
  Lock,
  ScanFace,
  ShieldCheck,
} from 'lucide-react';
import { DeepShieldLogo } from '../components/Logo';
import { useApp } from '../context/AppContext';
import { HERO_VISUAL_URL } from '../data/demoSamples';

const PIPELINE_STEPS = [
  {
    num: '01',
    title: 'Input Validation & Ingestion',
    detail: 'Validates JPG, JPEG, PNG, MP4, and MOV uploads against strict MIME types, magic-byte signatures, and size caps with temporary file cleanup.',
  },
  {
    num: '02',
    title: 'Face Detection & Alignment',
    detail: 'External OpenCV/MTCNN preprocessing isolates and aligns frontal facial crops to 224×224 normalized tensors before classification.',
  },
  {
    num: '03',
    title: 'Video Frame Sampling',
    detail: 'Uniform temporal sampling extracts key frames across video timelines so every frame receives an independent authenticity score.',
  },
  {
    num: '04',
    title: 'EfficientNet-B0 Baseline',
    detail: 'Captures fine-grained local texture cues, blending seams, and frequency inconsistencies across facial skin boundaries.',
  },
  {
    num: '05',
    title: 'Vision Transformer (ViT-B/16)',
    detail: 'Evaluates long-range spatial relationships across image patches to expose global lighting, geometry, and symmetry anomalies.',
  },
  {
    num: '06',
    title: 'Fusion, Explainability & Report',
    detail: 'Aggregates frame-level probabilities into REAL, FAKE, or INCONCLUSIVE verdicts with optional real attention maps and PDF export.',
  },
];

const TECH_STACK = [
  {
    layer: 'Frontend Interface',
    items: 'React 19, TypeScript, Tailwind CSS v4, Lucide Icons, Recharts, jsPDF',
  },
  {
    layer: 'Backend & Persistence',
    items: 'Node.js, Express API, Firebase Authentication, Cloud Firestore, Multer, Zod',
  },
  {
    layer: 'AI Inference Interface',
    items: 'Configurable Python PyTorch API, OpenCV preprocessing, EfficientNet-B0 + ViT-B/16',
  },
  {
    layer: 'Security & Integrity',
    items: 'Owner-isolated Firestore rules, Bearer token verification, automatic upload cleanup',
  },
];

export function LandingPage() {
  const { navigate, enterDemoPreview, user, isDemoSession } = useApp();
  const [heroImgError, setHeroImgError] = useState(false);

  const goPrimary = () => {
    if (user || isDemoSession) {
      navigate('dashboard');
    } else {
      navigate('register');
    }
  };

  return (
    <div className="min-h-screen bg-[#060C18] text-slate-100">
      {/* Top Bar Contract: strictly 3 zones */}
      <header className="sticky top-0 z-40 h-16 bg-[#060C18]/90 backdrop-blur-md border-b border-slate-800/80">
        <div className="max-w-[1200px] mx-auto h-full px-6 flex items-center justify-between gap-8">
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="whitespace-nowrap shrink-0"
          >
            <DeepShieldLogo />
          </a>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-300">
            <a href="#pipeline" className="hover:text-cyan-300 transition-colors whitespace-nowrap shrink-0">
              Pipeline
            </a>
            <a href="#features" className="hover:text-cyan-300 transition-colors whitespace-nowrap shrink-0">
              Features
            </a>
            <a href="#architecture" className="hover:text-cyan-300 transition-colors whitespace-nowrap shrink-0">
              Architecture
            </a>
            <button
              type="button"
              onClick={() => navigate('login')}
              className="hover:text-cyan-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Sign In
            </button>
          </nav>

          <button
            type="button"
            onClick={goPrimary}
            className="px-4 py-2 rounded-lg bg-cyan-400 text-[#060C18] text-xs font-semibold hover:bg-cyan-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {user || isDemoSession ? 'Open Dashboard' : 'Get Started'}
          </button>
        </div>
      </header>

      {/* Hero Section */}
      <section id="top" className="relative hero-radial subtle-grid border-b border-slate-800/70">
        <div className="max-w-[1200px] mx-auto px-6 pt-16 pb-14 lg:pt-20 lg:pb-16">
          <div className="grid lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center">
              <p className="text-xs font-medium tracking-wide text-cyan-400 mb-4">
                Final Year Major Project · Digital Media Forensics
              </p>
              <h1 className="font-display text-[clamp(2.25rem,4vw,3.5rem)] leading-[1.08] font-bold tracking-tight text-white mb-5">
                Hybrid CNN–Vision Transformer Deepfake Detection
              </h1>
              <p className="text-base text-slate-300 leading-relaxed max-w-xl mb-8">
                DeepShield AI pairs an EfficientNet-B0 local feature extractor with a ViT-B/16 global attention backbone behind a secure full-stack forensic workspace—built with transparent separation between labelled Demo Mode and live PyTorch Production AI inference.
              </p>
              <div className="flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={goPrimary}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-cyan-400 text-[#060C18] text-sm font-semibold hover:bg-cyan-300 transition-colors whitespace-nowrap cursor-pointer"
                >
                  <span>Get Started</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={enterDemoPreview}
                  className="px-6 py-3 rounded-lg bg-[#0E1A33] text-slate-100 border border-slate-700/80 text-sm font-medium hover:border-cyan-400/50 hover:text-cyan-200 transition-colors whitespace-nowrap cursor-pointer"
                >
                  Explore Demo Mode
                </button>
              </div>
              <p className="mt-5 text-xs text-slate-400">
                No fabricated production predictions · External PyTorch API configurable via environment variable
              </p>
            </div>

            <div className="lg:col-span-6 flex">
              <div className="relative w-full rounded-xl overflow-hidden border border-slate-700/60 bg-[#0B1528] min-h-[300px] lg:h-full">
                {!heroImgError ? (
                  <img
                    src={HERO_VISUAL_URL}
                    alt="DeepShield AI geometric facial mesh and crystalline shield optical refraction"
                    referrerPolicy="no-referrer"
                    onError={() => setHeroImgError(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full min-h-[300px] flex flex-col items-center justify-center bg-gradient-to-br from-[#0B1528] via-[#0E1A33] to-[#060C18] p-8 text-center">
                    <ShieldCheck className="w-12 h-12 text-cyan-400 mb-3" />
                    <span className="font-display text-lg font-semibold text-slate-100">
                      EfficientNet-B0 + ViT-B/16 Pipeline
                    </span>
                  </div>
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-[#060C18]/90 via-[#060C18]/15 to-transparent pointer-events-none" />
                <div className="absolute bottom-5 left-5 right-5 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-200">
                  <span className="font-medium">Dual-Branch Forensic Architecture</span>
                  <span className="font-mono text-cyan-300 tabular-nums">JPG · PNG · MP4 · MOV</span>
                </div>
              </div>
            </div>
          </div>

          {/* 4-column foundation strip placed cleanly below the hero split */}
          <div className="mt-12 pt-8 border-t border-slate-800/80 grid grid-cols-2 md:grid-cols-4 gap-6">
            <div>
              <div className="font-display text-lg font-semibold text-white">EfficientNet-B0</div>
              <div className="text-xs text-slate-400 mt-1">Local facial texture &amp; artifact branch</div>
            </div>
            <div>
              <div className="font-display text-lg font-semibold text-white">ViT-B/16</div>
              <div className="text-xs text-slate-400 mt-1">Global patch self-attention encoder</div>
            </div>
            <div>
              <div className="font-display text-lg font-semibold text-white">Frame-Level Audit</div>
              <div className="text-xs text-slate-400 mt-1">Temporal scoring &amp; PDF reporting</div>
            </div>
            <div>
              <div className="font-display text-lg font-semibold text-white">Honest AI Modes</div>
              <div className="text-xs text-slate-400 mt-1">Explicit Demo vs Production boundary</div>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works / Pipeline */}
      <section id="pipeline" className="max-w-[1200px] mx-auto px-6 py-20 border-b border-slate-800/70">
        <div className="max-w-2xl mb-12">
          <p className="text-xs font-medium text-cyan-400 mb-2">How It Works</p>
          <h2 className="font-display text-3xl font-bold tracking-tight text-white mb-3">
            Structured six-stage detection pipeline
          </h2>
          <p className="text-sm text-slate-400 leading-relaxed">
            Media flows from secure Node.js ingestion into a configurable Python PyTorch inference service built around pretrained CNN and Vision Transformer backbones with fine-tuning support.
          </p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-x-10 gap-y-10">
          {PIPELINE_STEPS.map((step) => (
            <div key={step.num} className="pt-5 border-t border-slate-800">
              <div className="font-mono text-xs text-cyan-400 mb-2 tabular-nums">{step.num}.</div>
              <h3 className="font-display text-lg font-semibold text-white mb-2">{step.title}</h3>
              <p className="text-sm text-slate-400 leading-relaxed">{step.detail}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Features Asymmetric Bento Grid */}
      <section id="features" className="max-w-[1200px] mx-auto px-6 py-20 border-b border-slate-800/70">
        <div className="max-w-2xl mb-12">
          <p className="text-xs font-medium text-cyan-400 mb-2">Platform Capabilities</p>
          <h2 className="font-display text-3xl font-bold tracking-tight text-white mb-3">
            Engineered for rigorous academic review and real deployment
          </h2>
        </div>

        <div className="grid md:grid-cols-12 gap-6">
          <div className="md:col-span-7 glass-surface rounded-xl p-7">
            <ScanFace className="w-5 h-5 text-cyan-400 mb-4" />
            <h3 className="font-display text-xl font-semibold text-white mb-2">
              Image &amp; Video Forensic Workspaces
            </h3>
            <p className="text-sm text-slate-300 leading-relaxed max-w-xl">
              Drag-and-drop analysis interfaces for high-resolution portraits (JPG, PNG) and broadcast segments (MP4, MOV). Video workflows display sampled frame timelines, suspicious frame counts, and per-frame probability distributions.
            </p>
          </div>

          <div className="md:col-span-5 glass-surface rounded-xl p-7">
            <Layers className="w-5 h-5 text-cyan-400 mb-4" />
            <h3 className="font-display text-xl font-semibold text-white mb-2">
              Explainable AI Integrity
            </h3>
            <p className="text-sm text-slate-300 leading-relaxed">
              Vision Transformer attention overlays appear strictly when returned by a connected trained model. Demo Mode intentionally omits synthetic heatmaps so evaluations remain honest.
            </p>
          </div>

          <div className="md:col-span-4 glass-surface rounded-xl p-7">
            <FileVideo className="w-5 h-5 text-cyan-400 mb-4" />
            <h3 className="font-display text-lg font-semibold text-white mb-2">
              Frame-Level Aggregation
            </h3>
            <p className="text-sm text-slate-400 leading-relaxed">
              Inspect every sampled video frame with timestamp indexing, face detection flags, and threshold warnings before accepting the overall classification.
            </p>
          </div>

          <div className="md:col-span-4 glass-surface rounded-xl p-7">
            <FileCheck2 className="w-5 h-5 text-cyan-400 mb-4" />
            <h3 className="font-display text-lg font-semibold text-white mb-2">
              Downloadable PDF Reports
            </h3>
            <p className="text-sm text-slate-400 leading-relaxed">
              Export formal evaluation reports containing analysis ID, file metadata, confidence score, model version, frame table, and responsible-use disclaimers.
            </p>
          </div>

          <div className="md:col-span-4 glass-surface rounded-xl p-7">
            <Lock className="w-5 h-5 text-cyan-400 mb-4" />
            <h3 className="font-display text-lg font-semibold text-white mb-2">
              Owner-Isolated Persistence
            </h3>
            <p className="text-sm text-slate-400 leading-relaxed">
              Firebase Authentication and Firestore security rules isolate every user profile, summary record, and detailed result document with zero raw video blobs stored in the database.
            </p>
          </div>
        </div>
      </section>

      {/* Architecture / Technology Stack */}
      <section id="architecture" className="max-w-[1200px] mx-auto px-6 py-20 border-b border-slate-800/70">
        <div className="grid lg:grid-cols-12 gap-12 items-start">
          <div className="lg:col-span-5">
            <Cpu className="w-5 h-5 text-cyan-400 mb-3" />
            <h2 className="font-display text-3xl font-bold tracking-tight text-white mb-4">
              Decoupled stack built for external PyTorch integration
            </h2>
            <p className="text-sm text-slate-400 leading-relaxed mb-6">
              The Node.js backend proxies media to your Python inference API through a single environment variable (<code className="font-mono text-cyan-300 text-xs">INFERENCE_API_URL</code>). API keys remain server-side, responses are validated strictly before display, and unreachable models surface clear connection errors.
            </p>
            <button
              type="button"
              onClick={() => navigate('register')}
              className="inline-flex items-center gap-2 text-sm font-semibold text-cyan-400 hover:text-cyan-300 cursor-pointer"
            >
              <span>Create an account to inspect API status</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="lg:col-span-7 divide-y divide-slate-800 border-t border-b border-slate-800">
            {TECH_STACK.map((row) => (
              <div key={row.layer} className="py-5 grid sm:grid-cols-12 gap-2 sm:gap-4">
                <div className="sm:col-span-4 text-sm font-semibold text-white">{row.layer}</div>
                <div className="sm:col-span-8 text-sm text-slate-400 leading-relaxed">{row.items}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="max-w-[1200px] mx-auto px-6 py-12 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
        <div>
          <DeepShieldLogo />
          <p className="text-xs text-slate-500 mt-2">
            A Hybrid CNN–Vision Transformer Framework for Robust Deepfake Image and Video Detection
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-6 text-sm text-slate-400">
          <button type="button" onClick={() => navigate('login')} className="hover:text-white cursor-pointer">
            Login
          </button>
          <button type="button" onClick={() => navigate('register')} className="hover:text-white cursor-pointer">
            Register
          </button>
          <button type="button" onClick={enterDemoPreview} className="hover:text-cyan-300 cursor-pointer">
            Demo Mode
          </button>
        </div>
      </footer>
    </div>
  );
}
