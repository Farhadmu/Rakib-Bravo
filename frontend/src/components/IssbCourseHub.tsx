'use client';

import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Brain,
  Eye,
  Zap,
  FileText,
  AlertTriangle,
  CheckCircle2,
  ChevronRight,
  ChevronLeft,
  Sparkles,
  RotateCcw,
  Play,
  Shield,
  ArrowLeft,
  Clock,
  Lock,
  BookOpen,
  Save,
  Volume2,
} from 'lucide-react';
import { PracticeCenter } from '@/components/PracticeCenter';
import { tacticalAudio } from '@/lib/audio';
import { useI18n } from '@/lib/i18n';

export type IssbCourseView =
  | 'iq-nonverbal'
  | 'iq-verbal'
  | 'ppdt'
  | 'psych-hub'
  | 'psych-wat'
  | 'psych-tat'
  | 'psych-srt'
  | 'psych-sct';

interface IssbCourseHubProps {
  activeView: IssbCourseView;
  onSelectView: (view: IssbCourseView) => void;
  user?: any | null;
  initialReviewAttemptId?: string | null;
  onClearInitialReview?: () => void;
  onAttemptCompleted?: () => void;
}

interface PpdtScenario {
  id: string;
  title: string;
  imageUrl: string;
  description: string;
  characterHints?: string;
  modelStory?: string;
  tips?: string;
  difficulty: string;
  orderIndex?: number;
}

interface PsychItem {
  id: string;
  testType: string;
  setNumber: number;
  orderIndex: number;
  promptText: string;
  imageUrl?: string;
  timeLimitSec: number;
  sampleAnswer?: string;
  category?: string;
}

const fadeSlide = {
  initial: { opacity: 0, y: 10 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -8 },
  transition: { duration: 0.2 },
};

const formatMMSS = (sec: number) => {
  const s = Math.max(0, Math.floor(sec));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
};

export const IssbCourseHub: React.FC<IssbCourseHubProps> = ({
  activeView,
  onSelectView,
  user = null,
  initialReviewAttemptId = null,
  onClearInitialReview,
  onAttemptCompleted,
}) => {
  const { t, dict } = useI18n();

  /* ========================================================
     SHARED: RECORD PRACTICE SESSION TO BACKEND HISTORY
     ======================================================== */
  const savePracticeSession = useCallback(
    async (payload: {
      moduleType: 'PPDT' | 'WAT' | 'TAT' | 'SRT' | 'SCT';
      sessionTitle: string;
      setNumber?: number;
      completedCount: number;
      totalItems: number;
      scorePercent?: number | null;
      resultLabel: string;
      durationSec: number;
      summaryJson?: any;
    }) => {
      if (!user) return false;
      try {
        const res = await fetch('/api/student/practice-sessions', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify(payload),
        });
        const data = await res.json();
        if (data.success) {
          onAttemptCompleted?.();
          return true;
        }
      } catch (e) {
        console.error('Failed to log practice session', e);
      }
      return false;
    },
    [user, onAttemptCompleted]
  );

  /* ========================================================
     PPDT STATE (40 SLIDES · FIXED 15PX BLUR · NO STORY FORM OR CARD DETAILS)
     ======================================================== */
  const [ppdtList, setPpdtList] = useState<PpdtScenario[]>([]);
  const [ppdtLoading, setPpdtLoading] = useState(false);
  const [ppdtStage, setPpdtStage] = useState<'INSTRUCTIONS' | 'GALLERY' | 'VIEW'>('INSTRUCTIONS');
  const [ppdtIndex, setPpdtIndex] = useState(0);
  const [practicedPpdtIds, setPracticedPpdtIds] = useState<Set<string>>(new Set());

  /* ========================================================
     PSYCHOLOGY ITEMS CACHE
     ======================================================== */
  const [psychItems, setPsychItems] = useState<Record<string, PsychItem[]>>({});
  const [psychLoading, setPsychLoading] = useState(false);

  /* WAT: 10 Sets x 80 Words, Strict 10s Auto Advance + Loud Bell (NO typing / NO sample answers) */
  const [watSelectedSet, setWatSelectedSet] = useState<number>(1);
  const [watActive, setWatActive] = useState(false);
  const [watFinished, setWatFinished] = useState(false);
  const [watIdx, setWatIdx] = useState(0);
  const [watSec, setWatSec] = useState(10);
  const [watTotalFlashed, setWatTotalFlashed] = useState(0);
  const watStartedAtRef = useRef<number>(Date.now());

  /* TAT: 20 Real Pictures, Clear Image Only, Strict 2.5 min (150s) per Picture -> Auto Advance */
  const [tatPhase, setTatPhase] = useState<'INSTRUCTIONS' | 'ACTIVE' | 'DONE'>('INSTRUCTIONS');
  const [tatIdx, setTatIdx] = useState(0);
  const [tatSec, setTatSec] = useState(150);
  const [tatLoggedToast, setTatLoggedToast] = useState(false);
  const tatStartedAtRef = useRef<number>(Date.now());

  /* SRT: 60 Mixed Situations (30 EN + 30 BN), NO Timer, NO Typing, NO Sample Answers */
  const [srtStage, setSrtStage] = useState<'INSTRUCTIONS' | 'ACTIVE'>('INSTRUCTIONS');
  const [srtPage, setSrtPage] = useState(0); // 6 pages x 10 = 60
  const [srtLoggedToast, setSrtLoggedToast] = useState(false);

  /* SCT: 10 Sets x 25 Stems (5 EN + 5 BN), Strict 5 Min (300s) Countdown / Set, NO Typing */
  const [sctStage, setSctStage] = useState<'INSTRUCTIONS' | 'ACTIVE' | 'DONE'>('INSTRUCTIONS');
  const [sctSelectedSet, setSctSelectedSet] = useState<number>(1);
  const [sctSec, setSctSec] = useState(300);
  const [sctElapsedSec, setSctElapsedSec] = useState(0);
  const [sctLoggedToast, setSctLoggedToast] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem('bravo_practiced_ppdt');
      if (saved) setPracticedPpdtIds(new Set(JSON.parse(saved)));
    } catch {}
  }, []);

  /* Load 40 PPDT Scenarios (only if Admin granted ppdtAccess) */
  const hasIqAccess = Boolean(user && (user.role === 'ADMIN' || user.iqAccess));
  const hasPpdtAccess = Boolean(user && (user.role === 'ADMIN' || user.ppdtAccess));
  const hasPsychAccess = Boolean(user && (user.role === 'ADMIN' || user.psychAccess));

  useEffect(() => {
    if (activeView !== 'ppdt' || !hasPpdtAccess || ppdtList.length > 0) return;
    setPpdtLoading(true);
    fetch('/api/modules/ppdt', { credentials: 'include' })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.success && Array.isArray(data.scenarios)) {
          setPpdtList(data.scenarios);
        }
      })
      .catch((err) => console.error('Failed to load PPDT scenarios', err))
      .finally(() => setPpdtLoading(false));
  }, [activeView, hasPpdtAccess, ppdtList.length]);

  /* Load Psychology Items (only if Admin granted psychAccess) */
  useEffect(() => {
    if (!activeView.startsWith('psych') || !hasPsychAccess) return;
    const typeMap: Record<string, string> = {
      'psych-wat': 'WAT',
      'psych-tat': 'TAT',
      'psych-srt': 'SRT',
      'psych-sct': 'SCT',
    };
    const neededType = typeMap[activeView];

    if (neededType && psychItems[neededType]?.length) return;
    if (!neededType && Object.keys(psychItems).length >= 4) return;

    setPsychLoading(true);
    const url = neededType ? `/api/modules/psychology?type=${neededType}` : '/api/modules/psychology';
    fetch(url, { credentials: 'include' })
      .then((r) => r.json())
      .then((data) => {
        if (data.success && Array.isArray(data.items)) {
          if (neededType) {
            setPsychItems((prev) => ({ ...prev, [neededType]: data.items }));
          } else {
            const grouped: Record<string, PsychItem[]> = { WAT: [], TAT: [], SRT: [], SCT: [] };
            for (const item of data.items) {
              if (!grouped[item.testType]) grouped[item.testType] = [];
              grouped[item.testType].push(item);
            }
            setPsychItems(grouped);
          }
        }
      })
      .catch((err) => console.error('Failed to load psychology items', err))
      .finally(() => setPsychLoading(false));
  }, [activeView, hasPsychAccess, psychItems]);

  /* ========================================================
     PPDT LOGIC (FIXED 15PX BLUR PICTURE VIEW ONLY)
     ======================================================== */
  const activePpdt = ppdtList[ppdtIndex] || ppdtList[0];

  const openPpdtSlide = (index: number) => {
    tacticalAudio.playInterfaceClick();
    const clamped = Math.max(0, Math.min(ppdtList.length - 1, index));
    setPpdtIndex(clamped);
    setPpdtStage('VIEW');
    const slide = ppdtList[clamped];
    if (slide?.id) {
      const next = new Set(practicedPpdtIds);
      next.add(slide.id);
      setPracticedPpdtIds(next);
      try {
        localStorage.setItem('bravo_practiced_ppdt', JSON.stringify(Array.from(next)));
      } catch {}
    }
  };

  /* ========================================================
     WAT LOGIC: 10 SETS x 80 WORDS, STRICT 10s AUTO CADENCE + LOUD BEEP
     ======================================================== */
  const allWat = psychItems.WAT || [];
  const watBySet = useMemo(() => {
    const map: Record<number, PsychItem[]> = {};
    for (let s = 1; s <= 10; s++) map[s] = [];
    for (const item of allWat) {
      const sn = item.setNumber || 1;
      if (!map[sn]) map[sn] = [];
      map[sn].push(item);
    }
    return map;
  }, [allWat]);

  const currentWatSetList = watBySet[watSelectedSet] || [];

  const finalizeWatSession = useCallback(
    async (flashedCount: number, setNum: number, totalWords: number) => {
      const durationSec = Math.max(1, Math.round((Date.now() - watStartedAtRef.current) / 1000));
      const pct = totalWords > 0 ? Math.round((flashedCount / totalWords) * 100) : 100;
      await savePracticeSession({
        moduleType: 'WAT',
        sessionTitle: `WAT Set ${setNum} (${totalWords} Words · 10s Auto)`,
        setNumber: setNum,
        completedCount: flashedCount,
        totalItems: totalWords,
        scorePercent: pct,
        resultLabel: `${flashedCount}/${totalWords} Words Flashed`,
        durationSec,
      });
    },
    [savePracticeSession]
  );

  // Strict 10s auto-advance timer with loud transition bell
  useEffect(() => {
    if (activeView !== 'psych-wat' || !watActive || watFinished || currentWatSetList.length === 0) return;

    const id = setInterval(() => {
      setWatSec((prev) => {
        if (prev <= 1) {
          if (watIdx < currentWatSetList.length - 1) {
            setWatIdx((i) => i + 1);
            setWatTotalFlashed((n) => n + 1);
            tacticalAudio.playWordTransitionBeep();
            return 10;
          } else {
            clearInterval(id);
            const totalFlashed = currentWatSetList.length;
            setWatTotalFlashed(totalFlashed);
            setWatFinished(true);
            setWatActive(false);
            tacticalAudio.playWordTransitionBeep();
            finalizeWatSession(totalFlashed, watSelectedSet, currentWatSetList.length);
            return 0;
          }
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(id);
  }, [activeView, watActive, watFinished, watIdx, currentWatSetList.length, watSelectedSet, finalizeWatSession]);

  const startWatSet = (setNum: number) => {
    tacticalAudio.unlock();
    tacticalAudio.playWordTransitionBeep();
    setWatSelectedSet(setNum);
    setWatIdx(0);
    setWatSec(10);
    setWatTotalFlashed(1);
    setWatFinished(false);
    setWatActive(true);
    watStartedAtRef.current = Date.now();
  };

  const endWatEarly = () => {
    const completed = Math.max(1, watIdx + 1);
    setWatTotalFlashed(completed);
    setWatActive(false);
    setWatFinished(true);
    tacticalAudio.playRadarPing();
    finalizeWatSession(completed, watSelectedSet, currentWatSetList.length || 80);
  };

  /* ========================================================
     TAT LOGIC: 20 REAL PICTURES, 2.5 MIN (150s) EACH -> AUTO ADVANCE
     ======================================================== */
  const tatList = psychItems.TAT || [];
  const currentTat = tatList[tatIdx];

  const logTatSession = useCallback(
    async (slidesSeen: number) => {
      const total = tatList.length || 20;
      const durationSec = Math.max(5, Math.round((Date.now() - tatStartedAtRef.current) / 1000));
      const ok = await savePracticeSession({
        moduleType: 'TAT',
        sessionTitle: `TAT (${slidesSeen}/${total} Pictures · 2.5m Each)`,
        setNumber: slidesSeen,
        completedCount: slidesSeen,
        totalItems: total,
        scorePercent: Math.round((slidesSeen / total) * 100),
        resultLabel: `${slidesSeen}/${total} Pictures Completed`,
        durationSec,
      });
      if (ok) {
        setTatLoggedToast(true);
        setTimeout(() => setTatLoggedToast(false), 3500);
      }
    },
    [tatList.length, savePracticeSession]
  );

  useEffect(() => {
    if (activeView !== 'psych-tat' || tatPhase !== 'ACTIVE' || tatList.length === 0) return;

    const id = setInterval(() => {
      setTatSec((prev) => {
        if (prev <= 1) {
          if (tatIdx < tatList.length - 1) {
            tacticalAudio.playWordTransitionBeep();
            setTatIdx((i) => i + 1);
            return 150;
          } else {
            clearInterval(id);
            tacticalAudio.playWordTransitionBeep();
            setTatPhase('DONE');
            logTatSession(tatList.length);
            return 0;
          }
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(id);
  }, [activeView, tatPhase, tatIdx, tatList.length, logTatSession]);

  const startTatSequence = () => {
    tacticalAudio.unlock();
    tacticalAudio.playInterfaceClick();
    tatStartedAtRef.current = Date.now();
    setTatIdx(0);
    setTatSec(150);
    setTatLoggedToast(false);
    setTatPhase('ACTIVE');
  };

  /* ========================================================
     SRT LOGIC: 60 MIXED (30 EN + 30 BN), NO TIMER, NO INPUT, NO SAMPLE ANSWERS
     ======================================================== */
  const srtList = psychItems.SRT || [];

  const submitSrtSession = async () => {
    const total = srtList.length || 60;
    await savePracticeSession({
      moduleType: 'SRT',
      sessionTitle: 'SRT (60 Mixed EN + বাংলা Situations)',
      setNumber: 1,
      completedCount: total,
      totalItems: total,
      scorePercent: 100,
      resultLabel: `60 Situations Practiced`,
      durationSec: 60,
    });
    setSrtLoggedToast(true);
    tacticalAudio.playRadarPing();
    setTimeout(() => setSrtLoggedToast(false), 4000);
  };

  /* ========================================================
     SCT LOGIC: 10 SETS (5 EN + 5 BN) x 25 STEMS · 5 MIN (300s) COUNTDOWN · NO TYPING
     ======================================================== */
  const allSct = psychItems.SCT || [];
  const sctBySet = useMemo(() => {
    const map: Record<number, PsychItem[]> = {};
    for (let s = 1; s <= 10; s++) map[s] = [];
    for (const item of allSct) {
      const sn = item.setNumber || 1;
      if (!map[sn]) map[sn] = [];
      map[sn].push(item);
    }
    return map;
  }, [allSct]);

  const currentSctList = sctBySet[sctSelectedSet] || [];

  const submitSctSession = useCallback(
    async (markDone = true) => {
      const total = currentSctList.length || 25;
      const langTag = sctSelectedSet <= 5 ? 'EN' : 'বাংলা';
      await savePracticeSession({
        moduleType: 'SCT',
        sessionTitle: `SCT Set ${sctSelectedSet} (${langTag} · ${total} Stems · 5:00)`,
        setNumber: sctSelectedSet,
        completedCount: total,
        totalItems: total,
        scorePercent: 100,
        resultLabel: `Completed in ${formatMMSS(sctElapsedSec)}`,
        durationSec: Math.max(1, sctElapsedSec),
      });
      setSctLoggedToast(true);
      tacticalAudio.playRadarPing();
      if (markDone) setSctStage('DONE');
    },
    [currentSctList.length, sctSelectedSet, sctElapsedSec, savePracticeSession]
  );

  useEffect(() => {
    if (activeView !== 'psych-sct' || sctStage !== 'ACTIVE') return;
    const id = setInterval(() => {
      setSctSec((prev) => {
        if (prev <= 1) {
          clearInterval(id);
          tacticalAudio.playWordTransitionBeep();
          setSctStage('DONE');
          return 0;
        }
        return prev - 1;
      });
      setSctElapsedSec((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(id);
  }, [activeView, sctStage]);

  const startSctSet = (setNum: number) => {
    tacticalAudio.unlock();
    tacticalAudio.playInterfaceClick();
    setSctSelectedSet(setNum);
    setSctSec(300);
    setSctElapsedSec(0);
    setSctLoggedToast(false);
    setSctStage('ACTIVE');
  };

  const isIqView = activeView === 'iq-nonverbal' || activeView === 'iq-verbal';
  const isPsychView = activeView.startsWith('psych');

  const whatsappNum = process.env.NEXT_PUBLIC_WHATSAPP || '8801979486096';
  const renderLockedOverlay = (requestedLabel: string) => {
    const waText = user
      ? `Assalamu Alaikum Bravo Academy Admin, I registered with ${user.email} (${user.phone || 'no phone'}). Please approve my ISSB Course access for: ${requestedLabel}.`
      : `Assalamu Alaikum Bravo Academy Admin, I need ISSB Course portal access for ${requestedLabel}.`;
    const waUrl = `https://wa.me/${whatsappNum}?text=${encodeURIComponent(waText)}`;

    return (
      <div className="rounded-xl bg-surface border border-line-strong p-6 sm:p-10 text-center space-y-6 shadow-sm max-w-2xl mx-auto">
        <div className="w-14 h-14 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-accent-gold flex items-center justify-center mx-auto">
          <Lock className="w-7 h-7" />
        </div>
        <div className="space-y-2">
          <h3 className="text-xl sm:text-2xl font-black text-ink font-military">
            {user ? t('issbAccess.lockedTitle') : t('issbAccess.signInTitle')}
          </h3>
          <p className="text-sm text-ink-secondary max-w-lg mx-auto leading-relaxed">
            {user ? t('issbAccess.lockedSub') : t('issbAccess.signInSub')}
          </p>
        </div>

        {user && (
          <div className="p-4 rounded-xl bg-elevated/70 border border-line text-left space-y-2.5">
            <div className="text-[11px] font-mono uppercase tracking-wider text-accent-gold font-bold">
              {t('issbAccess.statusTitle')}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
              {[
                { label: t('issbAccess.iqModule'), ok: hasIqAccess },
                { label: t('issbAccess.ppdtModule'), ok: hasPpdtAccess },
                { label: t('issbAccess.psychModule'), ok: hasPsychAccess },
              ].map((m) => (
                <div
                  key={m.label}
                  className={`p-2.5 rounded-lg border flex items-center justify-between gap-2 ${
                    m.ok
                      ? 'bg-forest-soft border-accent-emerald/40 text-accent-emerald'
                      : 'bg-surface border-line text-ink-muted'
                  }`}
                >
                  <span className="truncate font-semibold">{m.label}</span>
                  <span className="text-[10px] font-mono font-bold uppercase shrink-0">
                    {m.ok ? t('issbAccess.unlocked') : t('issbAccess.locked')}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-center gap-3">
          {!user ? (
            <a
              href="/login"
              className="px-5 py-2.5 rounded-lg bg-forest hover:opacity-95 text-white text-xs font-bold uppercase tracking-wider transition"
            >
              {t('issbAccess.signInBtn')}
            </a>
          ) : (
            <a
              href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="px-5 py-2.5 rounded-lg bg-forest hover:opacity-95 text-white text-xs font-bold uppercase tracking-wider transition"
            >
              {t('issbAccess.whatsappCta')} →
            </a>
          )}
        </div>
      </div>
    );
  };

  const headerTitle = () => {
    if (activeView === 'iq-nonverbal') return t('iq.nonVerbalHeading');
    if (activeView === 'iq-verbal') return t('iq.verbalHeading');
    if (activeView === 'ppdt') return t('ppdt.title');
    if (activeView === 'psych-hub') return t('psych.title');
    if (activeView === 'psych-wat') return t('psych.wat.title');
    if (activeView === 'psych-tat') return t('psych.tat.title');
    if (activeView === 'psych-srt') return t('psych.srt.title');
    return t('psych.sct.title');
  };

  return (
    <div className="space-y-6">
      {/* Editorial Course Module Header */}
      <div className="rounded-xl bg-surface border border-line-strong p-5 sm:p-6 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 text-[11px] font-mono uppercase tracking-widest text-accent-gold font-bold">
              <Shield className="w-3.5 h-3.5 text-accent-crimson" />
              <span>{t('dashboard.nav.issbCourse')}</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black text-ink font-military">{headerTitle()}</h2>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 bg-elevated p-1 rounded-lg border border-line">
            <button
              type="button"
              onClick={() => {
                tacticalAudio.playInterfaceClick();
                onSelectView('iq-verbal');
              }}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition flex items-center gap-1.5 ${
                isIqView ? 'bg-forest text-white shadow-sm' : 'text-ink-muted hover:text-ink'
              }`}
            >
              <Brain className="w-3.5 h-3.5" />
              <span>1. {t('dashboard.nav.iq')}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                tacticalAudio.playInterfaceClick();
                setPpdtStage('INSTRUCTIONS');
                onSelectView('ppdt');
              }}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition flex items-center gap-1.5 ${
                activeView === 'ppdt' ? 'bg-forest text-white shadow-sm' : 'text-ink-muted hover:text-ink'
              }`}
            >
              <Eye className="w-3.5 h-3.5" />
              <span>2. {t('dashboard.nav.ppdt')} ({ppdtList.length || 40})</span>
            </button>
            <button
              type="button"
              onClick={() => {
                tacticalAudio.playInterfaceClick();
                onSelectView('psych-hub');
              }}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition flex items-center gap-1.5 ${
                isPsychView ? 'bg-forest text-white shadow-sm' : 'text-ink-muted hover:text-ink'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>3. {t('dashboard.nav.psychologyTest')}</span>
            </button>
          </div>
        </div>
      </div>

      <AnimatePresence mode="wait">
        {/* ========================================================
            1. IQ MODULE (ISOLATED VIEWS — NO CROSS-LINKING INSIDE NON-VERBAL)
            ======================================================== */}
        {isIqView && (
          <motion.div key={activeView} {...fadeSlide} className="space-y-5">
            {activeView === 'iq-verbal' ? (
              <PracticeCenter
                trackFilter="VERBAL"
                hideHeader
                initialReviewAttemptId={initialReviewAttemptId}
                onClearInitialReview={onClearInitialReview}
                user={user}
                onAttemptCompleted={onAttemptCompleted}
              />
            ) : (
              <PracticeCenter
                trackFilter="NON_VERBAL"
                hideHeader
                initialReviewAttemptId={initialReviewAttemptId}
                onClearInitialReview={onClearInitialReview}
                user={user}
                onAttemptCompleted={onAttemptCompleted}
              />
            )}
          </motion.div>
        )}

        {/* ========================================================
            2. PPDT MODULE (INSTRUCTIONS FIRST + 25 SLIDES + SIDE COUNTDOWN)
            ======================================================== */}
        {activeView === 'ppdt' && !hasPpdtAccess && (
          <motion.div key="ppdt-locked" {...fadeSlide}>
            {renderLockedOverlay('PPDT Studio')}
          </motion.div>
        )}

        {activeView === 'ppdt' && hasPpdtAccess && (
          <motion.div key={`ppdt-${ppdtStage}`} {...fadeSlide} className="space-y-6">
            {ppdtStage === 'INSTRUCTIONS' && (
              <div className="rounded-xl bg-surface border border-line-strong p-6 sm:p-8 space-y-6 shadow-sm">
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 rounded-xl bg-elevated border border-line flex items-center justify-center text-accent-gold shrink-0">
                    <BookOpen className="w-6 h-6" />
                  </div>
                  <div>
                    <span className="text-xs font-mono font-bold uppercase tracking-widest text-accent-gold">
                      {t('ppdt.kicker')}
                    </span>
                    <h3 className="text-xl sm:text-2xl font-black text-ink font-military mt-0.5">
                      {t('ppdt.rulesTitle')}
                    </h3>
                    <p className="text-sm text-ink-secondary mt-1">{t('ppdt.subtitle')}</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {[
                    { title: t('ppdt.rule1Title'), body: t('ppdt.rule1Body') },
                    { title: t('ppdt.rule2Title'), body: t('ppdt.rule2Body') },
                    { title: t('ppdt.rule3Title'), body: t('ppdt.rule3Body') },
                  ].map((r) => (
                    <div key={r.title} className="p-4 rounded-xl bg-canvas border border-line space-y-1.5">
                      <div className="text-sm font-bold text-accent-gold">{r.title}</div>
                      <p className="text-xs text-ink-secondary leading-relaxed">{r.body}</p>
                    </div>
                  ))}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-line">
                  <span className="text-xs font-mono text-accent-emerald font-semibold">
                    {t('ppdt.practicedCount', {
                      done: practicedPpdtIds.size,
                      total: ppdtList.length || 40,
                    })}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      tacticalAudio.playInterfaceClick();
                      setPpdtStage('GALLERY');
                    }}
                    className="px-6 py-3 rounded-lg bg-forest hover:opacity-95 text-white font-bold text-xs uppercase tracking-wider"
                  >
                    {t('ppdt.startGalleryBtn')}
                  </button>
                </div>
              </div>
            )}

            {ppdtStage === 'GALLERY' && (
              <>
                <div className="rounded-xl bg-surface border border-line p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
                  <span className="text-xs font-mono text-accent-emerald font-semibold">
                    {t('ppdt.practicedCount', {
                      done: practicedPpdtIds.size,
                      total: ppdtList.length || 40,
                    })}
                  </span>

                  <div className="flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => setPpdtStage('INSTRUCTIONS')}
                      className="px-3 py-2 rounded-lg border border-line text-xs font-semibold text-ink-secondary hover:text-ink"
                    >
                      {t('ppdt.instructionsBtn')}
                    </button>
                    <button
                      type="button"
                      disabled={ppdtList.length === 0}
                      onClick={() => openPpdtSlide(Math.floor(Math.random() * ppdtList.length))}
                      className="px-4 py-2 rounded-lg bg-forest hover:opacity-95 text-white font-bold text-xs uppercase tracking-wider transition"
                    >
                      {t('ppdt.randomBtn')}
                    </button>
                  </div>
                </div>

                {ppdtLoading ? (
                  <div className="p-12 text-center text-sm text-ink-muted">{t('common.loading')}</div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {ppdtList.map((sc, realIdx) => {
                      const isDone = practicedPpdtIds.has(sc.id);
                      return (
                        <button
                          type="button"
                          key={sc.id}
                          onClick={() => openPpdtSlide(realIdx)}
                          className={`group text-left cursor-pointer rounded-xl bg-surface border overflow-hidden transition ${
                            isDone ? 'border-accent-emerald/50' : 'border-line hover:border-accent-gold'
                          }`}
                        >
                          <div className="relative aspect-[16/10] bg-black overflow-hidden">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={sc.imageUrl}
                              alt={`PPDT Slide #${realIdx + 1}`}
                              style={{ filter: 'blur(15px)' }}
                              className="w-full h-full object-cover scale-105"
                            />
                            <div className="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded bg-black/75 border border-white/15 text-[10px] font-mono text-white font-bold">
                              {t('ppdt.slideLabel', { num: String(realIdx + 1).padStart(2, '0') })}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </>
            )}

            {ppdtStage === 'VIEW' && activePpdt && (
              <div className="rounded-xl bg-surface border border-line-strong p-5 sm:p-7 space-y-5 shadow-md">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-3">
                  <div className="flex items-center gap-2 text-xs font-mono font-bold text-accent-gold uppercase">
                    <Eye className="w-4 h-4" />
                    <span>{t('ppdt.phase1Header', { num: ppdtIndex + 1 })}</span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={ppdtIndex <= 0}
                      onClick={() => openPpdtSlide(ppdtIndex - 1)}
                      className="px-3 py-1.5 rounded-lg border border-line text-xs font-semibold text-ink-secondary hover:text-ink disabled:opacity-40"
                    >
                      <ChevronLeft className="w-4 h-4 inline" /> {t('common.previous')}
                    </button>
                    <button
                      type="button"
                      disabled={ppdtIndex >= ppdtList.length - 1}
                      onClick={() => openPpdtSlide(ppdtIndex + 1)}
                      className="px-3 py-1.5 rounded-lg bg-forest text-white text-xs font-semibold disabled:opacity-40"
                    >
                      {t('ppdt.nextSlideBtn')}
                    </button>
                    <button
                      type="button"
                      onClick={() => setPpdtStage('GALLERY')}
                      className="px-3 py-1.5 rounded-lg border border-line text-xs font-semibold text-ink-muted hover:text-ink"
                    >
                      {t('ppdt.allSlidesBtn')}
                    </button>
                  </div>
                </div>

                <div className="relative max-w-4xl mx-auto aspect-[16/10] rounded-xl overflow-hidden border border-line bg-black">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={activePpdt.imageUrl}
                    alt={`PPDT Slide #${ppdtIndex + 1}`}
                    className="w-full h-full object-cover scale-105"
                    style={{ filter: 'blur(15px)' }}
                  />
                </div>
              </div>
            )}
          </motion.div>
        )}

        {/* ========================================================
            3. PSYCHOLOGY TEST (HUB + WAT 10x80, TAT 20, SRT 60, SCT)
            ======================================================== */}
        {isPsychView && !hasPsychAccess && (
          <motion.div key="psych-locked" {...fadeSlide}>
            {renderLockedOverlay('Psychology Test (WAT · TAT · SRT · SCT)')}
          </motion.div>
        )}

        {isPsychView && hasPsychAccess && (
          <motion.div key={activeView} {...fadeSlide} className="space-y-6">
            <div className="flex flex-wrap items-center gap-2">
              {activeView !== 'psych-hub' && (
                <button
                  type="button"
                  onClick={() => {
                    tacticalAudio.playInterfaceClick();
                    onSelectView('psych-hub');
                  }}
                  className="px-3.5 py-2 rounded-lg bg-surface border border-line text-xs font-bold text-ink-secondary hover:text-ink flex items-center gap-1.5"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>{t('psych.all4Tests')}</span>
                </button>
              )}
              {[
                { key: 'psych-wat' as IssbCourseView, label: t('dashboard.nav.wat'), icon: Zap },
                { key: 'psych-tat' as IssbCourseView, label: t('dashboard.nav.tat'), icon: Eye },
                { key: 'psych-srt' as IssbCourseView, label: t('dashboard.nav.srt'), icon: AlertTriangle },
                { key: 'psych-sct' as IssbCourseView, label: t('dashboard.nav.incompleteSentence'), icon: FileText },
              ].map((tab) => {
                const Icon = tab.icon;
                const active = activeView === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => {
                      tacticalAudio.playInterfaceClick();
                      onSelectView(tab.key);
                    }}
                    className={`px-4 py-2 rounded-lg text-xs font-bold flex items-center gap-2 border transition ${
                      active
                        ? 'bg-forest text-white border-forest shadow-sm'
                        : 'bg-surface border-line text-ink-muted hover:text-ink'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>

            {activeView === 'psych-hub' && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {[
                  {
                    view: 'psych-wat' as IssbCourseView,
                    code: t('psych.wat.code'),
                    title: t('psych.wat.title'),
                    meta: t('psych.wat.meta'),
                    desc: t('psych.wat.desc'),
                    icon: Zap,
                  },
                  {
                    view: 'psych-tat' as IssbCourseView,
                    code: t('psych.tat.code'),
                    title: t('psych.tat.title'),
                    meta: t('psych.tat.meta'),
                    desc: t('psych.tat.desc'),
                    icon: Eye,
                  },
                  {
                    view: 'psych-srt' as IssbCourseView,
                    code: t('psych.srt.code'),
                    title: t('psych.srt.title'),
                    meta: t('psych.srt.meta'),
                    desc: t('psych.srt.desc'),
                    icon: AlertTriangle,
                  },
                  {
                    view: 'psych-sct' as IssbCourseView,
                    code: t('psych.sct.code'),
                    title: t('psych.sct.title'),
                    meta: t('psych.sct.meta'),
                    desc: t('psych.sct.desc'),
                    icon: FileText,
                  },
                ].map((card) => {
                  const Icon = card.icon;
                  return (
                    <button
                      key={card.view}
                      type="button"
                      onClick={() => {
                        tacticalAudio.playInterfaceClick();
                        onSelectView(card.view);
                      }}
                      className="text-left rounded-xl p-6 bg-surface border border-line hover:border-line-strong transition flex flex-col justify-between gap-5 group shadow-sm"
                    >
                      <div className="space-y-3">
                        <div className="flex items-center justify-between">
                          <div className="w-11 h-11 rounded-lg bg-elevated border border-line flex items-center justify-center text-accent-gold">
                            <Icon className="w-5 h-5" />
                          </div>
                          <span className="px-2.5 py-1 rounded-full bg-elevated border border-line text-[11px] font-mono text-ink-muted">
                            {card.meta}
                          </span>
                        </div>
                        <div>
                          <span className="text-[11px] font-mono font-bold tracking-widest text-accent-gold uppercase">
                            {card.code}
                          </span>
                          <h3 className="text-lg font-black text-ink mt-0.5 group-hover:text-accent-gold transition">
                            {card.title}
                          </h3>
                        </div>
                        <p className="text-xs text-ink-muted leading-relaxed">{card.desc}</p>
                      </div>

                      <div className="flex items-center justify-between pt-3 border-t border-line text-xs font-bold text-ink">
                        <span>{t('common.openPortal')}</span>
                        <ChevronRight className="w-4 h-4 text-accent-gold group-hover:translate-x-0.5 transition-transform" />
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            {/* 3A. WAT: INSTRUCTIONS FIRST + 10 SETS (80 WORDS EACH) + STRICT 10s AUTO CADENCE */}
            {activeView === 'psych-wat' && (
              <div>
                {psychLoading && allWat.length === 0 ? (
                  <div className="rounded-xl bg-surface border border-line p-10 text-center text-sm text-ink-muted">
                    {t('common.loading')}
                  </div>
                ) : !watActive && !watFinished ? (
                  <div className="space-y-6">
                    {/* Official WAT Instructions */}
                    <div className="rounded-xl bg-surface border border-line-strong p-6 space-y-4">
                      <div className="flex items-start gap-3.5">
                        <div className="w-11 h-11 rounded-xl bg-elevated border border-line flex items-center justify-center text-accent-gold shrink-0">
                          <Zap className="w-5 h-5" />
                        </div>
                        <div>
                          <span className="text-[11px] font-mono font-bold uppercase tracking-widest text-accent-gold">
                            {t('psych.wat.meta')}
                          </span>
                          <h3 className="text-xl font-black text-ink font-military mt-0.5">
                            {t('psych.wat.instructionsTitle')}
                          </h3>
                        </div>
                      </div>
                      <ul className="grid grid-cols-1 md:grid-cols-2 gap-2.5 text-xs text-ink-secondary">
                        {(dict.psych.wat.instructionsList || []).map((line: string, i: number) => (
                          <li key={i} className="flex items-start gap-2 p-3 rounded-lg bg-canvas border border-line">
                            <span className="w-5 h-5 rounded bg-elevated border border-line text-[11px] font-mono font-bold text-accent-gold flex items-center justify-center shrink-0">
                              {i + 1}
                            </span>
                            <span className="leading-relaxed">{line}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    {/* 10 WAT Sets Selection Grid */}
                    <div className="space-y-3">
                      <h4 className="text-sm font-bold text-ink uppercase tracking-wider font-mono">
                        {t('psych.wat.selectSetTitle')}
                      </h4>
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                        {Array.from({ length: 10 }, (_, idx) => idx + 1).map((setNum) => {
                          const setWords = watBySet[setNum] || [];
                          const themeLabel = setWords[0]?.category || `WAT Set ${setNum}`;
                          return (
                            <div
                              key={setNum}
                              className="rounded-xl bg-surface border border-line hover:border-line-strong p-4 flex flex-col justify-between gap-3 transition shadow-sm"
                            >
                              <div className="space-y-1.5">
                                <div className="flex items-center justify-between">
                                  <span className="w-7 h-7 rounded-lg bg-elevated border border-line text-xs font-bold text-ink flex items-center justify-center">
                                    {setNum}
                                  </span>
                                  <span className="text-[10px] font-mono text-accent-gold font-semibold">
                                    {setWords.length || 80} W · 10s
                                  </span>
                                </div>
                                <h5 className="text-sm font-bold text-ink">
                                  {t('psych.wat.setLabel', { num: setNum })}
                                </h5>
                                <p className="text-[11px] text-ink-muted line-clamp-2">{themeLabel}</p>
                              </div>
                              <button
                                type="button"
                                disabled={setWords.length === 0}
                                onClick={() => startWatSet(setNum)}
                                className="w-full py-2 rounded-lg bg-forest hover:opacity-95 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 disabled:opacity-40"
                              >
                                <Play className="w-3.5 h-3.5 fill-current" />
                                <span>{t('psych.wat.launch', { num: setNum })}</span>
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                ) : watActive && !watFinished ? (
                  /* LIVE WAT SESSION: STRICT 10s AUTO-ADVANCE, SOUND ALERT, NO TYPING INPUT */
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                    <div className="lg:col-span-9 order-2 lg:order-1 rounded-xl bg-surface border border-line-strong p-6 sm:p-10 space-y-8 text-center shadow-sm">
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3 text-xs font-mono">
                        <span className="px-2.5 py-1 rounded bg-elevated border border-line font-bold text-accent-gold">
                          {t('psych.wat.setLabel', { num: watSelectedSet })} · {watIdx + 1} / {currentWatSetList.length}
                        </span>
                        <span className="inline-flex items-center gap-1.5 text-[11px] text-accent-emerald font-semibold">
                          <Volume2 className="w-3.5 h-3.5 text-accent-gold" />
                          {t('psych.wat.autoModeBadge')}
                        </span>
                      </div>

                      <div className="py-10 sm:py-14 min-h-[200px] flex flex-col justify-center">
                        <p className="text-[11px] font-mono uppercase tracking-widest text-ink-muted mb-4">
                          {t('psych.wat.promptHint')}
                        </p>
                        <AnimatePresence mode="wait">
                          <motion.h2
                            key={`${watSelectedSet}-${watIdx}`}
                            initial={{ opacity: 0, y: 12, scale: 0.94 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            exit={{ opacity: 0, y: -10, scale: 0.96 }}
                            transition={{ duration: 0.22 }}
                            className="text-5xl sm:text-7xl font-black tracking-widest text-accent-gold uppercase font-military select-none"
                          >
                            {currentWatSetList[watIdx]?.promptText}
                          </motion.h2>
                        </AnimatePresence>
                      </div>

                      <div className="space-y-2">
                        <div className="w-full h-2.5 rounded-full bg-elevated overflow-hidden border border-line">
                          <div
                            className={`h-full transition-all duration-1000 ease-linear ${
                              watSec <= 3 ? 'bg-accent-crimson' : 'bg-accent-emerald'
                            }`}
                            style={{ width: `${(watSec / 10) * 100}%` }}
                          />
                        </div>
                        <p className="text-xs text-ink-muted">{t('psych.wat.enterHint')}</p>
                      </div>
                    </div>

                    {/* RIGHT STICKY COUNTDOWN PANEL */}
                    <aside className="lg:col-span-3 order-1 lg:order-2 lg:sticky lg:top-20 self-start z-20">
                      <div className="rounded-xl bg-surface/95 backdrop-blur-md border border-line-strong p-4 space-y-3 shadow-md">
                        <span className="text-[10px] font-mono uppercase tracking-widest text-ink-muted block">
                          {t('psych.wat.wordTimerLabel')}
                        </span>
                        <div
                          className={`px-3 py-2.5 rounded-lg border font-mono text-3xl font-black flex items-center justify-center gap-2 ${
                            watSec <= 3
                              ? 'bg-accent-crimson/15 border-accent-crimson text-accent-crimson animate-pulse'
                              : 'bg-elevated border-line text-accent-gold'
                          }`}
                        >
                          <Clock className="w-5 h-5" />
                          <span>00:{String(watSec).padStart(2, '0')}</span>
                        </div>

                        <div className="space-y-2 pt-2 border-t border-line text-xs">
                          <div className="flex items-center justify-between">
                            <span className="text-ink-muted">{t('psych.wat.setTimerLabel')}</span>
                            <span className="font-mono font-bold text-ink">
                              {formatMMSS((currentWatSetList.length - watIdx - 1) * 10 + watSec)}
                            </span>
                          </div>
                          <div className="flex items-center justify-between">
                            <span className="text-ink-muted">Word</span>
                            <span className="font-mono font-bold text-accent-emerald">
                              {watIdx + 1} / {currentWatSetList.length}
                            </span>
                          </div>
                          <div className="w-full h-1.5 rounded-full bg-elevated overflow-hidden">
                            <div
                              className="h-full bg-accent-emerald transition-all duration-300"
                              style={{
                                width: `${Math.round(((watIdx + 1) / Math.max(1, currentWatSetList.length)) * 100)}%`,
                              }}
                            />
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={endWatEarly}
                          className="w-full py-2 rounded-lg border border-line text-xs font-semibold text-ink-muted hover:text-ink"
                        >
                          {t('psych.wat.quitSet')}
                        </button>
                      </div>
                    </aside>
                  </div>
                ) : (
                  /* WAT COMPLETION SUMMARY (NO SAMPLE ANSWERS) */
                  <div className="rounded-xl bg-surface border border-line-strong p-8 text-center space-y-5 max-w-xl mx-auto">
                    <div className="w-12 h-12 rounded-2xl bg-forest-soft border border-accent-emerald/40 text-accent-emerald flex items-center justify-center mx-auto">
                      <CheckCircle2 className="w-6 h-6" />
                    </div>
                    <div className="space-y-1">
                      <span className="text-xs font-mono font-bold text-accent-emerald uppercase block">
                        {t('psych.wat.completeBadge')} · {t('psych.wat.setLabel', { num: watSelectedSet })}
                      </span>
                      <h3 className="text-2xl font-bold text-ink font-military">{t('psych.wat.sheetTitle')}</h3>
                      <p className="text-xs font-mono text-ink-muted pt-1">
                        {watTotalFlashed} / {currentWatSetList.length || 80} Words Completed
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                      <button
                        type="button"
                        onClick={() => {
                          setWatFinished(false);
                          setWatActive(false);
                        }}
                        className="px-4 py-2.5 rounded-lg border border-line text-xs font-bold text-ink-secondary hover:text-ink"
                      >
                        {t('psych.wat.backSets')}
                      </button>
                      <button
                        type="button"
                        onClick={() => startWatSet(watSelectedSet)}
                        className="px-5 py-2.5 rounded-lg bg-forest text-white font-bold text-xs inline-flex items-center gap-1.5"
                      >
                        <RotateCcw className="w-3.5 h-3.5" /> {t('psych.wat.retake')}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* 3B. TAT: INSTRUCTIONS FIRST + 20 CLEAR PICTURES + 2.5 MIN (150s) PER PICTURE AUTO ADVANCE */}
            {activeView === 'psych-tat' && (
              <div>
                {psychLoading && tatList.length === 0 ? (
                  <div className="rounded-xl bg-surface border border-line p-10 text-center text-sm text-ink-muted">
                    {t('common.loading')}
                  </div>
                ) : tatPhase === 'INSTRUCTIONS' ? (
                  <div className="rounded-xl bg-surface border border-line-strong p-6 sm:p-8 space-y-6">
                    <div className="flex items-start gap-3.5">
                      <div className="w-12 h-12 rounded-xl bg-elevated border border-line flex items-center justify-center text-accent-gold shrink-0">
                        <Eye className="w-6 h-6" />
                      </div>
                      <div>
                        <span className="text-xs font-mono font-bold uppercase tracking-widest text-accent-gold">
                          {t('psych.tat.meta')}
                        </span>
                        <h3 className="text-xl sm:text-2xl font-black text-ink font-military mt-0.5">
                          {t('psych.tat.instructionsTitle')}
                        </h3>
                        <p className="text-sm text-ink-secondary mt-1">{t('psych.tat.desc')}</p>
                      </div>
                    </div>

                    <ul className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs text-ink-secondary">
                      {(dict.psych.tat.instructionsList || []).map((line: string, i: number) => (
                        <li key={i} className="flex items-start gap-2.5 p-3.5 rounded-xl bg-canvas border border-line">
                          <span className="w-5 h-5 rounded bg-elevated border border-line text-[11px] font-mono font-bold text-accent-gold flex items-center justify-center shrink-0">
                            {i + 1}
                          </span>
                          <span className="leading-relaxed">{line}</span>
                        </li>
                      ))}
                    </ul>

                    <div className="flex justify-end pt-2 border-t border-line">
                      <button
                        type="button"
                        disabled={tatList.length === 0}
                        onClick={startTatSequence}
                        className="px-6 py-3 rounded-lg bg-forest hover:opacity-95 text-white font-bold text-xs uppercase tracking-wider"
                      >
                        {t('psych.tat.startTatBtn')}
                      </button>
                    </div>
                  </div>
                ) : tatPhase === 'DONE' ? (
                  <div className="rounded-xl bg-surface border border-line-strong p-8 text-center space-y-5 max-w-xl mx-auto">
                    <div className="w-12 h-12 rounded-2xl bg-forest-soft border border-accent-emerald/40 text-accent-emerald flex items-center justify-center mx-auto">
                      <CheckCircle2 className="w-6 h-6" />
                    </div>
                    <div className="space-y-1">
                      <span className="text-xs font-mono font-bold text-accent-emerald uppercase block">
                        TAT · {tatList.length || 20} Pictures Completed
                      </span>
                      <h3 className="text-2xl font-bold text-ink font-military">{t('psych.tat.title')}</h3>
                    </div>
                    <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                      <button
                        type="button"
                        onClick={() => setTatPhase('INSTRUCTIONS')}
                        className="px-4 py-2.5 rounded-lg border border-line text-xs font-bold text-ink-secondary hover:text-ink"
                      >
                        {t('psych.tat.instructionsBtn')}
                      </button>
                      <button
                        type="button"
                        onClick={startTatSequence}
                        className="px-5 py-2.5 rounded-lg bg-forest text-white font-bold text-xs inline-flex items-center gap-1.5"
                      >
                        <RotateCcw className="w-3.5 h-3.5" /> Restart TAT
                      </button>
                    </div>
                  </div>
                ) : currentTat ? (
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                    {/* LEFT 9 COLS: CLEAN CLEAR TAT PICTURE ONLY */}
                    <div className="lg:col-span-9 order-2 lg:order-1 rounded-xl bg-surface border border-line-strong p-5 sm:p-6 space-y-4">
                      <div className="flex items-center justify-between gap-3 border-b border-line pb-3">
                        <span className="text-xs font-mono font-bold text-accent-emerald uppercase">
                          {t('psych.tat.slideOf', { current: tatIdx + 1, total: tatList.length })}
                        </span>
                        <span className="text-[11px] font-mono text-ink-muted">2:30 AUTO ADVANCE</span>
                      </div>

                      <div className="relative max-w-4xl mx-auto aspect-[16/10] rounded-xl overflow-hidden border border-line bg-black">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={currentTat.imageUrl || `/images/tat/tat-${String(tatIdx + 1).padStart(2, '0')}.jpg`}
                          alt={`TAT Slide ${tatIdx + 1}`}
                          className="w-full h-full object-cover"
                        />
                      </div>
                    </div>

                    {/* RIGHT 3 COLS: STICKY 2.5 MINUTE COUNTDOWN PANEL */}
                    <aside className="lg:col-span-3 order-1 lg:order-2 lg:sticky lg:top-20 self-start z-20">
                      <div className="rounded-xl bg-surface/95 backdrop-blur-md border border-line-strong p-4 space-y-3 shadow-md">
                        <span className="text-[10px] font-mono uppercase tracking-widest text-ink-muted block">
                          {t('psych.tat.observePrefix')}
                        </span>
                        <div
                          className={`px-3 py-2.5 rounded-lg border font-mono text-2xl sm:text-3xl font-black flex items-center justify-center gap-2 ${
                            tatSec <= 15
                              ? 'bg-accent-crimson/15 border-accent-crimson text-accent-crimson animate-pulse'
                              : 'bg-elevated border-line text-accent-gold'
                          }`}
                        >
                          <Clock className="w-5 h-5" />
                          <span>{formatMMSS(tatSec)}</span>
                        </div>
                        <div className="text-xs text-ink-muted flex items-center justify-between pt-1 border-t border-line">
                          <span>Picture</span>
                          <span className="font-mono font-bold text-ink">
                            {tatIdx + 1} / {tatList.length}
                          </span>
                        </div>
                        <div className="w-full h-1.5 rounded-full bg-elevated overflow-hidden">
                          <div
                            className="h-full bg-accent-emerald transition-all duration-300"
                            style={{ width: `${Math.round(((tatIdx + 1) / Math.max(1, tatList.length)) * 100)}%` }}
                          />
                        </div>
                        {tatLoggedToast && (
                          <div className="p-2.5 rounded-lg bg-forest-soft border border-accent-emerald/40 text-[11px] text-accent-emerald font-semibold">
                            {t('psych.tat.loggedNotice')}
                          </div>
                        )}
                        <div className="flex flex-col gap-2 pt-1">
                          <button
                            type="button"
                            onClick={() => {
                              logTatSession(tatIdx + 1);
                              setTatPhase('DONE');
                            }}
                            className="w-full py-2.5 rounded-lg bg-forest hover:opacity-95 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5"
                          >
                            <Save className="w-3.5 h-3.5" />
                            <span>{t('psych.tat.finishLogBtn')}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setTatPhase('INSTRUCTIONS')}
                            className="w-full py-2 rounded-lg border border-line text-xs font-semibold text-ink-secondary hover:text-ink"
                          >
                            {t('psych.tat.instructionsBtn')}
                          </button>
                        </div>
                      </div>
                    </aside>
                  </div>
                ) : null}
              </div>
            )}

            {/* 3C. SRT: INSTRUCTIONS FIRST + 60 MIXED QUESTIONS (NO TIMER, NO TYPING, NO SAMPLE ANSWERS) */}
            {activeView === 'psych-srt' && (
              <div>
                {psychLoading && srtList.length === 0 ? (
                  <div className="rounded-xl bg-surface border border-line p-10 text-center text-sm text-ink-muted">
                    {t('common.loading')}
                  </div>
                ) : srtStage === 'INSTRUCTIONS' ? (
                  <div className="rounded-xl bg-surface border border-line-strong p-6 sm:p-8 space-y-6">
                    <div className="flex items-start gap-3.5">
                      <div className="w-12 h-12 rounded-xl bg-elevated border border-line flex items-center justify-center text-accent-gold shrink-0">
                        <AlertTriangle className="w-6 h-6" />
                      </div>
                      <div>
                        <span className="text-xs font-mono font-bold uppercase tracking-widest text-accent-gold">
                          {t('psych.srt.meta')}
                        </span>
                        <h3 className="text-xl sm:text-2xl font-black text-ink font-military mt-0.5">
                          {t('psych.srt.instructionsTitle')}
                        </h3>
                        <p className="text-sm text-ink-secondary mt-1">{t('psych.srt.desc')}</p>
                      </div>
                    </div>

                    <ul className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs text-ink-secondary">
                      {(dict.psych.srt.instructionsList || []).map((line: string, i: number) => (
                        <li key={i} className="flex items-start gap-2.5 p-3.5 rounded-xl bg-canvas border border-line">
                          <span className="w-5 h-5 rounded bg-elevated border border-line text-[11px] font-mono font-bold text-accent-gold flex items-center justify-center shrink-0">
                            {i + 1}
                          </span>
                          <span className="leading-relaxed">{line}</span>
                        </li>
                      ))}
                    </ul>

                    <div className="flex justify-end pt-2 border-t border-line">
                      <button
                        type="button"
                        disabled={srtList.length === 0}
                        onClick={() => {
                          tacticalAudio.playInterfaceClick();
                          setSrtPage(0);
                          setSrtStage('ACTIVE');
                        }}
                        className="px-6 py-3 rounded-lg bg-forest hover:opacity-95 text-white font-bold text-xs uppercase tracking-wider"
                      >
                        {t('psych.srt.startSrtBtn')}
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="rounded-xl bg-surface border border-line p-5 sm:p-6 space-y-5">
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
                      <div>
                        <span className="text-xs font-mono font-bold text-accent-gold uppercase">
                          {t('psych.srt.meta')}
                        </span>
                        <h3 className="text-xl font-bold text-ink mt-0.5">{t('psych.srt.title')}</h3>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <div className="flex flex-wrap items-center gap-1 bg-elevated p-1 rounded-lg border border-line">
                          {[0, 1, 2, 3, 4, 5].map((p) => (
                            <button
                              key={p}
                              type="button"
                              onClick={() => setSrtPage(p)}
                              className={`px-2.5 py-1 rounded text-[11px] font-bold font-mono transition ${
                                srtPage === p ? 'bg-forest text-white' : 'text-ink-muted hover:text-ink'
                              }`}
                            >
                              {p * 10 + 1}–{Math.min((p + 1) * 10, srtList.length)}
                            </button>
                          ))}
                        </div>
                        <button
                          type="button"
                          onClick={submitSrtSession}
                          className="px-3.5 py-1.5 rounded-lg bg-forest hover:opacity-95 text-white text-xs font-bold uppercase"
                        >
                          {t('psych.srt.submitSrtBtn')}
                        </button>
                        <button
                          type="button"
                          onClick={() => setSrtStage('INSTRUCTIONS')}
                          className="px-3 py-1.5 rounded-lg border border-line text-xs font-semibold text-ink-secondary hover:text-ink"
                        >
                          {t('psych.tat.instructionsBtn')}
                        </button>
                      </div>
                    </div>

                    {srtLoggedToast && (
                      <div className="p-3 rounded-lg bg-forest-soft border border-accent-emerald/40 text-xs text-accent-emerald font-semibold">
                        {t('psych.srt.loggedNotice')}
                      </div>
                    )}

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                      {srtList.slice(srtPage * 10, srtPage * 10 + 10).map((item, localIdx) => {
                        const globalIdx = srtPage * 10 + localIdx;
                        const isBn = item.category?.endsWith('_BN');
                        return (
                          <div key={item.id} className="p-4 sm:p-5 rounded-xl bg-canvas border border-line space-y-2.5">
                            <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
                              <span className="text-accent-gold font-bold">
                                {t('psych.srt.situationNum', { num: globalIdx + 1 })}
                              </span>
                              <span className="px-2 py-0.5 rounded bg-elevated border border-line text-[10px] font-bold text-accent-emerald">
                                {isBn ? 'বাংলা' : 'EN'}
                              </span>
                            </div>
                            <p className="text-sm font-semibold text-ink leading-relaxed">{item.promptText}</p>
                          </div>
                        );
                      })}
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-line">
                      <button
                        type="button"
                        disabled={srtPage === 0}
                        onClick={() => setSrtPage((p) => Math.max(0, p - 1))}
                        className="px-4 py-2 rounded-lg border border-line text-xs font-semibold text-ink-secondary disabled:opacity-40"
                      >
                        <ChevronLeft className="w-4 h-4 inline" /> {t('common.previous')}
                      </button>
                      <button
                        type="button"
                        disabled={(srtPage + 1) * 10 >= srtList.length}
                        onClick={() => setSrtPage((p) => p + 1)}
                        className="px-4 py-2 rounded-lg bg-forest text-white text-xs font-semibold disabled:opacity-40"
                      >
                        {t('common.next')} <ChevronRight className="w-4 h-4 inline" />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* 3D. INCOMPLETE SENTENCE (SCT): INSTRUCTIONS + 10 SETS x 25 · 5 MIN (300s) COUNTDOWN · NO TYPING */}
            {activeView === 'psych-sct' && (
              <div>
                {psychLoading && allSct.length === 0 ? (
                  <div className="rounded-xl bg-surface border border-line p-10 text-center text-sm text-ink-muted">
                    {t('common.loading')}
                  </div>
                ) : sctStage === 'INSTRUCTIONS' ? (
                  <div className="space-y-6">
                    <div className="rounded-xl bg-surface border border-line-strong p-6 space-y-4 shadow-sm">
                      <div className="flex items-start gap-3.5">
                        <div className="w-11 h-11 rounded-xl bg-elevated border border-line flex items-center justify-center text-accent-gold shrink-0">
                          <FileText className="w-5 h-5" />
                        </div>
                        <div>
                          <span className="text-[11px] font-mono font-bold uppercase tracking-widest text-accent-gold">
                            {t('psych.sct.meta')}
                          </span>
                          <h3 className="text-xl font-black text-ink font-military mt-0.5">
                            {t('psych.sct.instructionsTitle')}
                          </h3>
                        </div>
                      </div>
                      <ul className="grid grid-cols-1 md:grid-cols-2 gap-2.5 text-xs text-ink-secondary">
                        {(dict.psych.sct.instructionsList || []).map((line: string, i: number) => (
                          <li key={i} className="flex items-start gap-2 p-3 rounded-lg bg-canvas border border-line">
                            <span className="w-5 h-5 rounded bg-elevated border border-line text-[11px] font-mono font-bold text-accent-gold flex items-center justify-center shrink-0">
                              {i + 1}
                            </span>
                            <span className="leading-relaxed">{line}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="space-y-3">
                      <h4 className="text-sm font-bold text-ink uppercase tracking-wider font-mono">
                        {t('psych.sct.selectSetTitle')}
                      </h4>
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                        {Array.from({ length: 10 }, (_, idx) => idx + 1).map((setNum) => {
                          const setItems = sctBySet[setNum] || [];
                          const isBnSet = setNum > 5;
                          return (
                            <motion.div
                              key={setNum}
                              whileHover={{ y: -3 }}
                              transition={{ duration: 0.18 }}
                              className="rounded-xl bg-surface border border-line hover:border-line-strong p-4 flex flex-col justify-between gap-3 transition shadow-sm"
                            >
                              <div className="space-y-1.5">
                                <div className="flex items-center justify-between gap-1">
                                  <span className="w-7 h-7 rounded-lg bg-elevated border border-line text-xs font-bold text-ink flex items-center justify-center">
                                    {setNum}
                                  </span>
                                  <span
                                    className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded border ${
                                      isBnSet
                                        ? 'bg-forest-soft border-accent-emerald/30 text-accent-emerald'
                                        : 'bg-elevated border-line text-accent-gold'
                                    }`}
                                  >
                                    {isBnSet ? t('psych.sct.langBnBadge') : t('psych.sct.langEnBadge')}
                                  </span>
                                </div>
                                <h5 className="text-sm font-bold text-ink">
                                  {t('psych.sct.setLabel', { num: setNum })}
                                </h5>
                                <p className="text-[11px] text-ink-muted line-clamp-1">
                                  {setItems[0]?.promptText || '...'}
                                </p>
                              </div>
                              <button
                                type="button"
                                disabled={setItems.length === 0}
                                onClick={() => startSctSet(setNum)}
                                className="w-full py-2 rounded-lg bg-forest hover:opacity-95 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 disabled:opacity-40"
                              >
                                <Play className="w-3.5 h-3.5 fill-current" />
                                <span>{t('psych.sct.launchSet', { num: setNum })}</span>
                              </button>
                            </motion.div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                ) : sctStage === 'DONE' ? (
                  <div className="rounded-xl bg-surface border border-line-strong p-8 text-center space-y-5 max-w-xl mx-auto">
                    <div className="w-12 h-12 rounded-2xl bg-forest-soft border border-accent-emerald/40 text-accent-emerald flex items-center justify-center mx-auto">
                      <CheckCircle2 className="w-6 h-6" />
                    </div>
                    <div className="space-y-1">
                      <span className="text-xs font-mono font-bold text-accent-emerald uppercase block">
                        {t('psych.sct.setLabel', { num: sctSelectedSet })} · {currentSctList.length || 25} Questions
                      </span>
                      <h3 className="text-2xl font-bold text-ink font-military">{t('psych.sct.title')}</h3>
                      <p className="text-xs font-mono text-ink-muted pt-1">
                        {t('psych.sct.elapsedLabel')}: {formatMMSS(sctElapsedSec)}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                      <button
                        type="button"
                        onClick={() => setSctStage('INSTRUCTIONS')}
                        className="px-4 py-2.5 rounded-lg border border-line text-xs font-bold text-ink-secondary hover:text-ink"
                      >
                        {t('psych.sct.backSets')}
                      </button>
                      <button
                        type="button"
                        onClick={() => startSctSet(sctSelectedSet)}
                        className="px-5 py-2.5 rounded-lg bg-forest text-white font-bold text-xs inline-flex items-center gap-1.5"
                      >
                        <RotateCcw className="w-3.5 h-3.5" /> Retake Set {sctSelectedSet}
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                    <div className="lg:col-span-9 order-2 lg:order-1 rounded-xl bg-surface border border-line p-5 sm:p-6 space-y-5">
                      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-mono font-bold text-accent-gold uppercase">
                              {t('psych.sct.setLabel', { num: sctSelectedSet })}
                            </span>
                            <span className="px-2 py-0.5 rounded bg-elevated border border-line text-[10px] font-mono font-bold text-accent-emerald">
                              {sctSelectedSet > 5 ? t('psych.sct.langBnBadge') : t('psych.sct.langEnBadge')}
                            </span>
                          </div>
                          <h3 className="text-xl font-bold text-ink mt-0.5">{t('psych.sct.title')}</h3>
                        </div>
                        <button
                          type="button"
                          onClick={() => setSctStage('INSTRUCTIONS')}
                          className="px-3.5 py-1.5 rounded-lg border border-line text-xs font-semibold text-ink-secondary hover:text-ink"
                        >
                          {t('psych.sct.backSets')}
                        </button>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                        {currentSctList.map((item, idx) => (
                          <div key={item.id} className="p-4 rounded-xl bg-canvas border border-line">
                            <p className="text-sm font-semibold text-ink leading-relaxed">
                              <span className="text-accent-gold font-mono mr-2">{idx + 1}.</span>
                              {item.promptText}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* RIGHT 3 COLS: STICKY 5 MINUTE (05:00) COUNTDOWN PANEL */}
                    <aside className="lg:col-span-3 order-1 lg:order-2 lg:sticky lg:top-20 self-start z-20">
                      <div className="rounded-xl bg-surface/95 backdrop-blur-md border border-line-strong p-4 space-y-3 shadow-md">
                        <span className="text-[10px] font-mono uppercase tracking-widest text-ink-muted block">
                          {t('iq.timeLeft')} (5 MIN)
                        </span>
                        <div
                          className={`px-3 py-2.5 rounded-lg border font-mono text-2xl sm:text-3xl font-black flex items-center justify-center gap-2 ${
                            sctSec <= 45
                              ? 'bg-accent-crimson/15 border-accent-crimson text-accent-crimson animate-pulse'
                              : 'bg-elevated border-line text-accent-gold'
                          }`}
                        >
                          <Clock className="w-5 h-5" />
                          <span>{formatMMSS(sctSec)}</span>
                        </div>
                        <div className="flex items-center justify-between px-3 py-2 rounded-lg bg-elevated/70 border border-line text-xs">
                          <span className="text-ink-muted">{t('psych.sct.elapsedLabel')}</span>
                          <span className="font-mono font-bold text-ink">{formatMMSS(sctElapsedSec)}</span>
                        </div>
                        <div className="text-xs flex items-center justify-between pt-1 border-t border-line">
                          <span className="text-ink-muted">Stems</span>
                          <span className="font-mono font-bold text-accent-emerald">
                            {currentSctList.length || 25} / 25
                          </span>
                        </div>
                        {sctLoggedToast && (
                          <div className="p-2.5 rounded-lg bg-forest-soft border border-accent-emerald/40 text-[11px] text-accent-emerald font-semibold">
                            {t('psych.sct.loggedNotice', { num: sctSelectedSet })}
                          </div>
                        )}
                        <div className="flex flex-col gap-2 pt-1">
                          <button
                            type="button"
                            onClick={() => submitSctSession(true)}
                            className="w-full py-2.5 rounded-lg bg-forest hover:opacity-95 text-white text-xs font-bold uppercase"
                          >
                            {t('psych.sct.submitSctBtn', { num: sctSelectedSet })}
                          </button>
                          <button
                            type="button"
                            onClick={() => setSctStage('INSTRUCTIONS')}
                            className="w-full py-2 rounded-lg border border-line text-xs font-semibold text-ink-secondary hover:text-ink"
                          >
                            {t('psych.sct.backSets')}
                          </button>
                        </div>
                      </div>
                    </aside>
                  </div>
                )}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
