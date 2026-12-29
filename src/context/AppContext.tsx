import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import {
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import { DEMO_SAMPLE_PRESETS } from '../data/demoSamples';
import { auth, testFirestoreConnection } from '../lib/firebase';
import {
  deleteAnalysisAtomically,
  ensureUserProfile,
  fetchAnalysisDetail,
  listUserAnalyses,
  saveAnalysisAtomically,
  updateUserProfile,
} from '../services/firestoreService';
import { checkModelServiceStatus } from '../services/modelService';
import type {
  AnalysisDetail,
  AnalysisMode,
  AnalysisSummary,
  AppRoute,
  ModelServiceStatus,
  UserProfile,
} from '../types/deepshield';

interface AppContextValue {
  route: AppRoute;
  navigate: (next: AppRoute) => void;
  authReady: boolean;
  user: User | null;
  profile: UserProfile | null;
  isDemoSession: boolean;
  enterDemoPreview: () => void;
  signInWithGoogle: () => Promise<void>;
  signInEmail: (email: string, password: string) => Promise<void>;
  registerEmail: (displayName: string, email: string, password: string) => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  resendVerificationEmail: () => Promise<void>;
  logout: () => Promise<void>;
  saveProfileSettings: (displayName: string, organization: string, preferredMode: AnalysisMode) => Promise<void>;
  mode: AnalysisMode;
  setMode: (mode: AnalysisMode) => void;
  modelStatus: ModelServiceStatus | null;
  refreshModelStatus: () => Promise<void>;
  analyses: AnalysisSummary[];
  historyLoading: boolean;
  selectedAnalysis: AnalysisDetail | null;
  openAnalysis: (summary: AnalysisSummary) => Promise<void>;
  openDirectAnalysis: (detail: AnalysisDetail) => void;
  saveAndOpenAnalysis: (detail: AnalysisDetail) => Promise<void>;
  removeAnalysis: (id: string) => Promise<void>;
  refreshHistory: () => Promise<void>;
  toast: { type: 'success' | 'error' | 'info'; message: string } | null;
  showToast: (type: 'success' | 'error' | 'info', message: string) => void;
  clearToast: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

const LOCAL_DEMO_SEED: AnalysisDetail[] = DEMO_SAMPLE_PRESETS.map((preset, idx) => {
  const daysAgo = idx * 2 + 1;
  const createdAt = new Date(Date.now() - daysAgo * 86_400_000).toISOString();
  const id = `demo_seed_${preset.key.replace(/[^a-zA-Z0-9]/g, '_')}`;
  return {
    summary: {
      id,
      userId: 'demo_preview_user',
      mediaType: preset.mediaType,
      fileName: preset.fileName,
      fileSizeBytes: preset.fileSizeBytes,
      mimeType: preset.mimeType,
      prediction: preset.detail.prediction,
      confidenceScore: preset.detail.confidenceScore,
      mode: 'demo',
      modelVersion: 'Demo Fixture v1.0',
      frameCount: preset.detail.frameCount,
      suspiciousFrameCount: preset.detail.suspiciousFrameCount,
      sampleAssetKey: preset.key,
      createdAt,
    },
    backboneSummary: preset.detail.backboneSummary,
    attentionAvailable: preset.detail.attentionAvailable,
    attentionSummary: preset.detail.attentionSummary,
    attentionHeatmapUrl: null,
    explanationSummary: preset.detail.explanationSummary,
    limitationsNote: preset.detail.limitationsNote,
    frameScores: preset.detail.frameScores,
    efficientNetScore: preset.detail.efficientNetScore,
    vitScore: preset.detail.vitScore,
    fusedScore: preset.detail.fusedScore,
    durationSeconds: preset.detail.durationSeconds,
    width: preset.detail.width,
    height: preset.detail.height,
    pipelineStages: preset.detail.pipelineStages,
  };
});

export function AppProvider({ children }: { children: ReactNode }) {
  const [route, setRoute] = useState<AppRoute>('landing');
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isDemoSession, setIsDemoSession] = useState(false);
  const isDemoSessionRef = useRef(false);
  isDemoSessionRef.current = isDemoSession;
  const [mode, setModeState] = useState<AnalysisMode>('demo');
  const [modelStatus, setModelStatus] = useState<ModelServiceStatus | null>(null);
  const [analyses, setAnalyses] = useState<AnalysisSummary[]>([]);
  const [localDemoDetails, setLocalDemoDetails] = useState<Record<string, AnalysisDetail>>({});
  const [historyLoading, setHistoryLoading] = useState(false);
  const [selectedAnalysis, setSelectedAnalysis] = useState<AnalysisDetail | null>(null);
  const [toast, setToast] = useState<{ type: 'success' | 'error' | 'info'; message: string } | null>(null);

  const showToast = useCallback((type: 'success' | 'error' | 'info', message: string) => {
    setToast({ type, message });
  }, []);

  const clearToast = useCallback(() => setToast(null), []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 4500);
    return () => clearTimeout(t);
  }, [toast]);

  const navigate = useCallback((next: AppRoute) => {
    setRoute(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const refreshModelStatus = useCallback(async () => {
    try {
      const status = await checkModelServiceStatus();
      setModelStatus(status);
    } catch {
      setModelStatus({
        mode: 'demo',
        externalApiConfigured: false,
        externalApiReachable: false,
        endpointHost: null,
        activeModelVersion: 'Unavailable',
        supportedCapabilities: {
          imageAnalysis: false,
          videoAnalysis: false,
          attentionMaps: false,
          faceDetection: false,
        },
        message: 'Could not reach the DeepShield AI backend status route.',
        checkedAt: new Date().toISOString(),
      });
    }
  }, []);

  const refreshHistory = useCallback(async () => {
    if (isDemoSession && !user) {
      const seedSummaries = Object.values(localDemoDetails)
        .map((d) => d.summary)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      setAnalyses(seedSummaries);
      return;
    }
    if (!user) {
      setAnalyses([]);
      return;
    }
    setHistoryLoading(true);
    try {
      const remote = await listUserAnalyses(user.uid);
      setAnalyses(remote);
    } catch (err) {
      console.error('Failed to load history from Firestore:', err);
      showToast('error', 'Unable to load analysis history. Ensure your email is verified.');
    } finally {
      setHistoryLoading(false);
    }
  }, [isDemoSession, localDemoDetails, showToast, user]);

  useEffect(() => {
    testFirestoreConnection();
    refreshModelStatus();
  }, [refreshModelStatus]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      if (nextUser) {
        isDemoSessionRef.current = false;
        setIsDemoSession(false);
        try {
          const loadedProfile = await ensureUserProfile({
            uid: nextUser.uid,
            displayName: nextUser.displayName || nextUser.email?.split('@')[0] || 'Researcher',
            email: nextUser.email || '',
            emailVerified: nextUser.emailVerified,
          });
          setProfile(loadedProfile);
          if (loadedProfile?.preferredMode) {
            setModeState(loadedProfile.preferredMode);
          }
          const remote = await listUserAnalyses(nextUser.uid);
          setAnalyses(remote);
        } catch (err) {
          console.error('Profile/history sync error:', err);
        }
      } else if (!isDemoSessionRef.current) {
        setProfile(null);
        setAnalyses([]);
      }
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  const setMode = useCallback((nextMode: AnalysisMode) => {
    setModeState(nextMode);
    if (nextMode === 'production' && !modelStatus?.externalApiReachable) {
      showToast(
        'info',
        'Production AI Mode active: no external PyTorch model is connected yet, so live scans will report a connection error.'
      );
    } else if (nextMode === 'demo') {
      showToast('info', 'Switched to Demo Mode. Sample fixtures are clearly labelled.');
    }
  }, [modelStatus?.externalApiReachable, showToast]);

  const enterDemoPreview = useCallback(() => {
    const detailMap: Record<string, AnalysisDetail> = {};
    for (const item of LOCAL_DEMO_SEED) {
      detailMap[item.summary.id] = item;
    }
    setLocalDemoDetails(detailMap);
    setAnalyses(LOCAL_DEMO_SEED.map((d) => d.summary));
    isDemoSessionRef.current = true;
    setIsDemoSession(true);
    setModeState('demo');
    setProfile({
      uid: 'demo_preview_user',
      displayName: 'Demo Evaluator',
      email: 'demo-evaluator@deepshield.local',
      organization: 'UI Evaluation Sandbox',
      preferredMode: 'demo',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });
    setRoute('dashboard');
    showToast('info', 'Entered Demo Mode sandbox using sample fixtures only.');
  }, [showToast]);

  const signInWithGoogle = useCallback(async () => {
    const provider = new GoogleAuthProvider();
    await signInWithPopup(auth, provider);
    setIsDemoSession(false);
    setRoute('dashboard');
    showToast('success', 'Signed in with Google.');
  }, [showToast]);

  const signInEmail = useCallback(
    async (email: string, password: string) => {
      await signInWithEmailAndPassword(auth, email.trim(), password);
      setIsDemoSession(false);
      setRoute('dashboard');
      showToast('success', 'Signed in successfully.');
    },
    [showToast]
  );

  const registerEmail = useCallback(
    async (displayName: string, email: string, password: string) => {
      const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
      await updateProfile(cred.user, { displayName: displayName.trim() });
      try {
        await sendEmailVerification(cred.user);
      } catch {
        // Non-blocking if email rate limit applies
      }
      setIsDemoSession(false);
      setRoute('dashboard');
      showToast('success', 'Account created. Verify your email to enable cloud Firestore history.');
    },
    [showToast]
  );

  const resetPassword = useCallback(async (email: string) => {
    await sendPasswordResetEmail(auth, email.trim());
  }, []);

  const resendVerificationEmail = useCallback(async () => {
    if (!auth.currentUser) return;
    await sendEmailVerification(auth.currentUser);
    showToast('success', 'Verification email sent. Check your inbox.');
  }, [showToast]);

  const logout = useCallback(async () => {
    if (user) {
      await signOut(auth);
    }
    isDemoSessionRef.current = false;
    setIsDemoSession(false);
    setProfile(null);
    setAnalyses([]);
    setSelectedAnalysis(null);
    setLocalDemoDetails({});
    setRoute('landing');
    showToast('info', 'Signed out of DeepShield AI.');
  }, [showToast, user]);

  const saveProfileSettings = useCallback(
    async (displayName: string, organization: string, preferredMode: AnalysisMode) => {
      if (isDemoSession && !user) {
        setProfile((prev) =>
          prev
            ? {
                ...prev,
                displayName,
                organization,
                preferredMode,
                updatedAt: new Date().toISOString(),
              }
            : null
        );
        setModeState(preferredMode);
        showToast('success', 'Demo session preferences updated.');
        return;
      }
      if (!user) throw new Error('You must be signed in to update settings.');
      if (!user.emailVerified) {
        throw new Error('Verify your email address to save profile changes to Firestore.');
      }
      await updateUserProfile(user.uid, { displayName, organization, preferredMode });
      setProfile((prev) =>
        prev
          ? {
              ...prev,
              displayName,
              organization,
              preferredMode,
              updatedAt: new Date().toISOString(),
            }
          : null
      );
      setModeState(preferredMode);
      showToast('success', 'Profile and workspace preferences saved.');
    },
    [isDemoSession, showToast, user]
  );

  const openAnalysis = useCallback(
    async (summary: AnalysisSummary) => {
      const localMatch = localDemoDetails[summary.id];
      if (localMatch) {
        setSelectedAnalysis(localMatch);
        setRoute('results');
        return;
      }
      if (user) {
        const fetched = await fetchAnalysisDetail(summary);
        if (fetched) {
          setSelectedAnalysis(fetched);
          setRoute('results');
          return;
        }
      }
      showToast('error', 'Detailed result document could not be found.');
    },
    [localDemoDetails, showToast, user]
  );

  const openDirectAnalysis = useCallback((detail: AnalysisDetail) => {
    setSelectedAnalysis(detail);
    setRoute('results');
  }, []);

  const saveAndOpenAnalysis = useCallback(
    async (detail: AnalysisDetail) => {
      if (isDemoSession && !user) {
        setLocalDemoDetails((prev) => ({ ...prev, [detail.summary.id]: detail }));
        setAnalyses((prev) => [detail.summary, ...prev.filter((i) => i.id !== detail.summary.id)]);
        setSelectedAnalysis(detail);
        setRoute('results');
        return;
      }
      if (user && user.emailVerified) {
        const ownedDetail: AnalysisDetail = {
          ...detail,
          summary: { ...detail.summary, userId: user.uid },
        };
        await saveAnalysisAtomically(ownedDetail);
        setAnalyses((prev) => [ownedDetail.summary, ...prev.filter((i) => i.id !== ownedDetail.summary.id)]);
        setSelectedAnalysis(ownedDetail);
        setRoute('results');
        showToast('success', 'Analysis saved to Firestore history.');
        return;
      }
      // Signed in but email not yet verified: open result in memory without silently claiming DB write
      setLocalDemoDetails((prev) => ({ ...prev, [detail.summary.id]: detail }));
      setAnalyses((prev) => [detail.summary, ...prev.filter((i) => i.id !== detail.summary.id)]);
      setSelectedAnalysis(detail);
      setRoute('results');
      showToast('info', 'Result opened locally. Verify your email to persist history in Firestore.');
    },
    [isDemoSession, showToast, user]
  );

  const removeAnalysis = useCallback(
    async (id: string) => {
      if (localDemoDetails[id]) {
        setLocalDemoDetails((prev) => {
          const next = { ...prev };
          delete next[id];
          return next;
        });
      }
      if (user && user.emailVerified && !isDemoSession && !id.startsWith('demo_seed_')) {
        await deleteAnalysisAtomically(id);
      }
      setAnalyses((prev) => prev.filter((item) => item.id !== id));
      if (selectedAnalysis?.summary.id === id) {
        setSelectedAnalysis(null);
      }
      showToast('success', 'Analysis record deleted.');
    },
    [isDemoSession, localDemoDetails, selectedAnalysis?.summary.id, showToast, user]
  );

  const value = useMemo<AppContextValue>(
    () => ({
      route,
      navigate,
      authReady,
      user,
      profile,
      isDemoSession,
      enterDemoPreview,
      signInWithGoogle,
      signInEmail,
      registerEmail,
      resetPassword,
      resendVerificationEmail,
      logout,
      saveProfileSettings,
      mode,
      setMode,
      modelStatus,
      refreshModelStatus,
      analyses,
      historyLoading,
      selectedAnalysis,
      openAnalysis,
      openDirectAnalysis,
      saveAndOpenAnalysis,
      removeAnalysis,
      refreshHistory,
      toast,
      showToast,
      clearToast,
    }),
    [
      analyses,
      authReady,
      clearToast,
      enterDemoPreview,
      historyLoading,
      isDemoSession,
      logout,
      mode,
      modelStatus,
      navigate,
      openAnalysis,
      openDirectAnalysis,
      profile,
      refreshHistory,
      refreshModelStatus,
      registerEmail,
      removeAnalysis,
      resendVerificationEmail,
      resetPassword,
      route,
      saveAndOpenAnalysis,
      saveProfileSettings,
      selectedAnalysis,
      setMode,
      showToast,
      signInEmail,
      signInWithGoogle,
      toast,
      user,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider.');
  return ctx;
}
