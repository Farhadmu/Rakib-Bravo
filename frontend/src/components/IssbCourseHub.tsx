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
  Search,
  Layers,
  Edit3,
  ArrowLeft,
  SlidersHorizontal,
  Clock,
  Lock,
  BookOpen,
  Save,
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
     PPDT STATE (25 SLIDES + INSTRUCTIONS FIRST + SIDE TIMER)
     ======================================================== */
  const [ppdtList, setPpdtList] = useState<PpdtScenario[]>([]);
  const [ppdtLoading, setPpdtLoading] = useState(false);
  const [ppdtSearch, setPpdtSearch] = useState('');
  const [ppdtDiffFilter, setPpdtDiffFilter] = useState<'ALL' | 'EASY' | 'MEDIUM' | 'HARD'>('ALL');
  const [ppdtStage, setPpdtStage] = useState<'INSTRUCTIONS' | 'GALLERY' | 'VIEW' | 'WRITE' | 'RESULT'>(
    'INSTRUCTIONS'
  );
  const [ppdtIndex, setPpdtIndex] = useState(0);
  const [ppdtViewSec, setPpdtViewSec] = useState(30);
  const [ppdtWriteSec, setPpdtWriteSec] = useState(240);
  const [ppdtBlurPx, setPpdtBlurPx] = useState(7);
  const [ppdtChars, setPpdtChars] = useState({
    count: '3',
    age: '24',
    sex: 'M',
    mood: '+',
    action: 'Coordinating rescue & team action',
  });
  const [ppdtStory, setPpdtStory] = useState('');
  const [ppdtEvaluating, setPpdtEvaluating] = useState(false);
  const [ppdtEval, setPpdtEval] = useState<any | null>(null);
  const [practicedPpdtIds, setPracticedPpdtIds] = useState<Set<string>>(new Set());

  /* ========================================================
     PSYCHOLOGY ITEMS CACHE
     ======================================================== */
  const [psychItems, setPsychItems] = useState<Record<string, PsychItem[]>>({});
  const [psychLoading, setPsychLoading] = useState(false);

  /* WAT: 10 Sets x 80 Words, Strict 10s Auto Advance (NO Manual Skip) */
  const [watSelectedSet, setWatSelectedSet] = useState<number>(1);
  const [watActive, setWatActive] = useState(false);
  const [watFinished, setWatFinished] = useState(false);
  const [watIdx, setWatIdx] = useState(0);
  const [watSec, setWatSec] = useState(10);
  const [watInput, setWatInput] = useState('');
  const [watLockedCurrent, setWatLockedCurrent] = useState(false);
  const [watResponses, setWatResponses] = useState<{ word: string; sentence: string; sample?: string }[]>([]);
  const watInputValueRef = useRef('');
  const watResponsesRef = useRef<{ word: string; sentence: string; sample?: string }[]>([]);
  const watStartedAtRef = useRef<number>(Date.now());
  const watInputRef = useRef<HTMLInputElement | null>(null);

  /* TAT: 20 Custom Images + Instructions First + Manual Navigation + Side Countdown */
  const [tatPhase, setTatPhase] = useState<'INSTRUCTIONS' | 'VIEW' | 'WRITE' | 'REVIEW'>('INSTRUCTIONS');
  const [tatIdx, setTatIdx] = useState(0);
  const [tatViewSec, setTatViewSec] = useState(30);
  const [tatWriteSec, setTatWriteSec] = useState(240);
  const [tatStories, setTatStories] = useState<Record<number, string>>({});
  const [tatRevealModel, setTatRevealModel] = useState(false);
  const [tatLoggedToast, setTatLoggedToast] = useState(false);
  const tatStartedAtRef = useRef<number>(Date.now());

  /* SRT: 60 Mixed Situations (30 EN + 30 BN) + Instructions First + 30m Side Countdown */
  const [srtStage, setSrtStage] = useState<'INSTRUCTIONS' | 'ACTIVE'>('INSTRUCTIONS');
  const [srtSec, setSrtSec] = useState(1800); // 30 minutes
  const [srtPage, setSrtPage] = useState(0); // 6 pages x 10 = 60
  const [srtAnswers, setSrtAnswers] = useState<Record<string, string>>({});
  const [srtRevealed, setSrtRevealed] = useState<Record<string, boolean>>({});
  const [srtLoggedToast, setSrtLoggedToast] = useState(false);

  /* SCT: 10 Sets x 25 Stems (5 EN + 5 BN) + Instructions First + Side Countdown + Elapsed Time */
  const [sctStage, setSctStage] = useState<'INSTRUCTIONS' | 'ACTIVE'>('INSTRUCTIONS');
  const [sctSelectedSet, setSctSelectedSet] = useState<number>(1);
  const [sctSec, setSctSec] = useState(600);
  const [sctElapsedSec, setSctElapsedSec] = useState(0);
  const [sctAnswers, setSctAnswers] = useState<Record<string, string>>({});
  const [sctRevealed, setSctRevealed] = useState<Record<string, boolean>>({});
  const [sctLoggedToast, setSctLoggedToast] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem('bravo_practiced_ppdt');
      if (saved) setPracticedPpdtIds(new Set(JSON.parse(saved)));
    } catch {}
  }, []);

  /* Load 25 PPDT Scenarios (only if Admin granted ppdtAccess) */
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
          setPpdtList(data.scenarios.slice(0, 25));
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
     PPDT LOGIC & TIMERS
     ======================================================== */
  const activePpdt = ppdtList[ppdtIndex] || ppdtList[0];

  const finishPpdtDrill = useCallback(async () => {
    setPpdtStage('RESULT');
    tacticalAudio.playRadarPing();
    if (activePpdt?.id) {
      const next = new Set(practicedPpdtIds);
      next.add(activePpdt.id);
      setPracticedPpdtIds(next);
      try {
        localStorage.setItem('bravo_practiced_ppdt', JSON.stringify(Array.from(next)));
      } catch {}
    }

    let evalScore: number | null = null;
    if (ppdtStory.trim().length > 10 && activePpdt) {
      setPpdtEvaluating(true);
      try {
        const res = await fetch('/api/ai/evaluate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({
            taskType: 'PPDT_STORY',
            prompt: `${activePpdt.title}: ${activePpdt.description}`,
            studentResponse: `Characters: ${JSON.stringify(ppdtChars)}\nStory: ${ppdtStory}`,
            targetForce: user?.targetForce || 'ARMY',
          }),
        });
        const data = await res.json();
        if (data.success) {
          setPpdtEval(data.evaluation);
          if (typeof data.evaluation?.score === 'number') {
            evalScore = data.evaluation.score;
          }
        }
      } catch (e) {
        console.error(e);
      } finally {
        setPpdtEvaluating(false);
      }
    }

    const wordsCount = ppdtStory.split(/\s+/).filter(Boolean).length;
    const elapsedSec = Math.max(10, 30 - ppdtViewSec + (240 - ppdtWriteSec));
    await savePracticeSession({
      moduleType: 'PPDT',
      sessionTitle: `PPDT Slide #${ppdtIndex + 1} — ${activePpdt?.title || 'Scenario'}`,
      setNumber: ppdtIndex + 1,
      completedCount: 1,
      totalItems: 25,
      scorePercent: evalScore,
      resultLabel: evalScore !== null ? `OLQ ${evalScore}/100 (${wordsCount}w)` : `${wordsCount} words written`,
      durationSec: elapsedSec,
      summaryJson: { slideIndex: ppdtIndex + 1, wordsCount, evalScore },
    });
  }, [activePpdt, practicedPpdtIds, ppdtStory, ppdtChars, user, ppdtIndex, ppdtViewSec, ppdtWriteSec, savePracticeSession]);

  useEffect(() => {
    if (activeView !== 'ppdt' || ppdtStage !== 'VIEW') return;
    const id = setInterval(() => {
      setPpdtViewSec((s) => {
        if (s <= 1) {
          clearInterval(id);
          setPpdtStage('WRITE');
          tacticalAudio.playRadarPing();
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [activeView, ppdtStage]);

  useEffect(() => {
    if (activeView !== 'ppdt' || ppdtStage !== 'WRITE') return;
    const id = setInterval(() => {
      setPpdtWriteSec((s) => {
        if (s <= 1) {
          clearInterval(id);
          finishPpdtDrill();
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [activeView, ppdtStage, finishPpdtDrill]);

  const filteredPpdt = useMemo(() => {
    return ppdtList.filter((sc) => {
      const matchDiff = ppdtDiffFilter === 'ALL' || (sc.difficulty || 'MEDIUM') === ppdtDiffFilter;
      const q = ppdtSearch.trim().toLowerCase();
      const matchSearch =
        !q || sc.title.toLowerCase().includes(q) || (sc.description || '').toLowerCase().includes(q);
      return matchDiff && matchSearch;
    });
  }, [ppdtList, ppdtDiffFilter, ppdtSearch]);

  const startPpdtDrill = (index: number) => {
    tacticalAudio.playInterfaceClick();
    setPpdtIndex(index);
    setPpdtViewSec(30);
    setPpdtWriteSec(240);
    setPpdtStory('');
    setPpdtEval(null);
    setPpdtStage('VIEW');
  };

  /* ========================================================
     WAT LOGIC: 10 SETS x 80 WORDS, STRICT 10s AUTO CADENCE (NO MANUAL ADVANCE)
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
    async (recordedRows: { word: string; sentence: string; sample?: string }[], setNum: number, totalWords: number) => {
      const attempted = recordedRows.filter((r) => r.sentence.trim().length > 0).length;
      const durationSec = Math.max(1, Math.round((Date.now() - watStartedAtRef.current) / 1000));
      const pct = totalWords > 0 ? Math.round((attempted / totalWords) * 100) : 0;
      await savePracticeSession({
        moduleType: 'WAT',
        sessionTitle: `WAT Set ${setNum} (${totalWords} Words · 10s Auto)`,
        setNumber: setNum,
        completedCount: attempted,
        totalItems: totalWords,
        scorePercent: pct,
        resultLabel: `${attempted}/${totalWords} Recorded (${pct}%)`,
        durationSec,
      });
    },
    [savePracticeSession]
  );

  // Strict 10s auto-advance timer (DOES NOT depend on watInput so typing never resets the clock!)
  useEffect(() => {
    if (activeView !== 'psych-wat' || !watActive || watFinished || currentWatSetList.length === 0) return;

    const id = setInterval(() => {
      setWatSec((prev) => {
        if (prev <= 1) {
          const item = currentWatSetList[watIdx];
          const nextEntry = {
            word: item?.promptText || '',
            sentence: watInputValueRef.current,
            sample: item?.sampleAnswer,
          };
          const updatedResponses = [...watResponsesRef.current, nextEntry];
          watResponsesRef.current = updatedResponses;
          setWatResponses(updatedResponses);

          watInputValueRef.current = '';
          setWatInput('');
          setWatLockedCurrent(false);

          if (watIdx < currentWatSetList.length - 1) {
            setWatIdx((i) => i + 1);
            tacticalAudio.playInterfaceClick();
            setTimeout(() => watInputRef.current?.focus(), 40);
            return 10;
          } else {
            clearInterval(id);
            setWatFinished(true);
            setWatActive(false);
            tacticalAudio.playRadarPing();
            finalizeWatSession(updatedResponses, watSelectedSet, currentWatSetList.length);
            return 0;
          }
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(id);
  }, [activeView, watActive, watFinished, watIdx, currentWatSetList, watSelectedSet, finalizeWatSession]);

  const startWatSet = (setNum: number) => {
    tacticalAudio.playInterfaceClick();
    setWatSelectedSet(setNum);
    setWatIdx(0);
    setWatSec(10);
    setWatInput('');
    watInputValueRef.current = '';
    watResponsesRef.current = [];
    setWatResponses([]);
    setWatLockedCurrent(false);
    setWatFinished(false);
    setWatActive(true);
    watStartedAtRef.current = Date.now();
    setTimeout(() => watInputRef.current?.focus(), 80);
  };

  // Enter only locks/confirms the current draft WITHOUT skipping ahead manually!
  const handleWatFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!watActive || watFinished) return;
    setWatLockedCurrent(true);
  };

  const endWatEarly = () => {
    const snap = [...watResponsesRef.current];
    if (watIdx < currentWatSetList.length && (watInputValueRef.current.trim() || snap.length === 0)) {
      const item = currentWatSetList[watIdx];
      snap.push({ word: item?.promptText || '', sentence: watInputValueRef.current, sample: item?.sampleAnswer });
    }
    watResponsesRef.current = snap;
    setWatResponses(snap);
    setWatActive(false);
    setWatFinished(true);
    finalizeWatSession(snap, watSelectedSet, currentWatSetList.length || 80);
  };

  /* ========================================================
     TAT LOGIC: 20 SLIDES + INSTRUCTIONS + MANUAL CHANGE + SIDE COUNTDOWN
     ======================================================== */
  const tatList = psychItems.TAT || [];
  const currentTat = tatList[tatIdx];

  useEffect(() => {
    if (activeView !== 'psych-tat') return;
    if (tatPhase === 'VIEW') {
      const id = setInterval(() => {
        setTatViewSec((prev) => {
          if (prev <= 1) {
            clearInterval(id);
            setTatPhase('WRITE');
            tacticalAudio.playRadarPing();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
      return () => clearInterval(id);
    }
    if (tatPhase === 'WRITE') {
      const id = setInterval(() => {
        setTatWriteSec((prev) => {
          if (prev <= 1) {
            clearInterval(id);
            setTatPhase('REVIEW');
            tacticalAudio.playRadarPing();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
      return () => clearInterval(id);
    }
  }, [activeView, tatPhase]);

  const jumpTatSlide = (newIdx: number) => {
    if (newIdx < 0 || newIdx >= tatList.length) return;
    tacticalAudio.playInterfaceClick();
    setTatIdx(newIdx);
    setTatPhase('VIEW');
    setTatViewSec(30);
    setTatWriteSec(240);
    setTatRevealModel(false);
  };

  const logTatSession = async () => {
    const writtenSlides = Object.values(tatStories).filter((s) => s.trim().length > 10).length;
    const totalWords = Object.values(tatStories)
      .map((s) => s.split(/\s+/).filter(Boolean).length)
      .reduce((a, b) => a + b, 0);
    const durationSec = Math.max(10, Math.round((Date.now() - tatStartedAtRef.current) / 1000));
    const ok = await savePracticeSession({
      moduleType: 'TAT',
      sessionTitle: `TAT (${writtenSlides}/20 Stories · Slide #${tatIdx + 1})`,
      setNumber: tatIdx + 1,
      completedCount: Math.max(1, writtenSlides),
      totalItems: tatList.length || 20,
      scorePercent: Math.round((Math.max(1, writtenSlides) / (tatList.length || 20)) * 100),
      resultLabel: `${writtenSlides}/${tatList.length || 20} Stories (${totalWords} words)`,
      durationSec,
    });
    if (ok) {
      setTatLoggedToast(true);
      setTimeout(() => setTatLoggedToast(false), 3500);
    }
  };

  /* ========================================================
     SRT LOGIC: 60 MIXED (30 EN + 30 BN) + INSTRUCTIONS + SIDE COUNTDOWN
     ======================================================== */
  const srtList = psychItems.SRT || [];

  useEffect(() => {
    if (activeView !== 'psych-srt' || srtStage !== 'ACTIVE') return;
    const id = setInterval(() => {
      setSrtSec((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => clearInterval(id);
  }, [activeView, srtStage]);

  const submitSrtSession = async () => {
    const answered = Object.values(srtAnswers).filter((v) => v.trim().length > 0).length;
    const total = srtList.length || 60;
    const pct = total > 0 ? Math.round((answered / total) * 100) : 0;
    const elapsed = Math.max(5, 1800 - srtSec);
    await savePracticeSession({
      moduleType: 'SRT',
      sessionTitle: 'SRT (60 Mixed EN + বাংলা Situations)',
      setNumber: 1,
      completedCount: answered,
      totalItems: total,
      scorePercent: pct,
      resultLabel: `${answered}/${total} Completed (${pct}%)`,
      durationSec: elapsed,
    });
    setSrtLoggedToast(true);
    tacticalAudio.playRadarPing();
    setTimeout(() => setSrtLoggedToast(false), 4000);
  };

  /* ========================================================
     SCT LOGIC: 10 SETS (5 EN + 5 BN) x 25 STEMS + COUNTDOWN & ELAPSED TIME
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

  useEffect(() => {
    if (activeView !== 'psych-sct' || sctStage !== 'ACTIVE') return;
    const id = setInterval(() => {
      setSctSec((prev) => (prev <= 1 ? 0 : prev - 1));
      setSctElapsedSec((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(id);
  }, [activeView, sctStage]);

  const startSctSet = (setNum: number) => {
    tacticalAudio.playInterfaceClick();
    setSctSelectedSet(setNum);
    setSctSec(600);
    setSctElapsedSec(0);
    setSctLoggedToast(false);
    setSctStage('ACTIVE');
  };

  const submitSctSession = async () => {
    const answered = currentSctList.filter((item) => (sctAnswers[item.id] || '').trim().length > 0).length;
    const total = currentSctList.length || 25;
    const pct = total > 0 ? Math.round((answered / total) * 100) : 0;
    const langTag = sctSelectedSet <= 5 ? 'EN' : 'বাংলা';
    await savePracticeSession({
      moduleType: 'SCT',
      sessionTitle: `SCT Set ${sctSelectedSet} (${langTag} · ${total} Stems)`,
      setNumber: sctSelectedSet,
      completedCount: answered,
      totalItems: total,
      scorePercent: pct,
      resultLabel: `${answered}/${total} Completed (${formatMMSS(sctElapsedSec)})`,
      durationSec: Math.max(1, sctElapsedSec),
    });
    setSctLoggedToast(true);
    tacticalAudio.playRadarPing();
    setTimeout(() => setSctLoggedToast(false), 4000);
  };

  const isIqView = activeView === 'iq-nonverbal' || activeView === 'iq-verbal';
  const isPsychView = activeView.startsWith('psych');

  const whatsappNum = process.env.NEXT_PUBLIC_WHATSAPP || '8801711223344';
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
              <span>2. {t('dashboard.nav.ppdt')} (25)</span>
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
                      total: ppdtList.length || 25,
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
                <div className="rounded-xl bg-surface border border-line p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="flex flex-wrap items-center gap-3">
                    <div className="relative">
                      <Search className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={ppdtSearch}
                        onChange={(e) => setPpdtSearch(e.target.value)}
                        placeholder={t('ppdt.searchPlaceholder')}
                        className="pl-9 pr-3 py-2 rounded-lg bg-canvas border border-line text-xs text-ink focus:border-line-strong focus:outline-none w-56"
                      />
                    </div>
                    <div className="flex items-center gap-1 bg-elevated p-1 rounded-lg border border-line">
                      {(['ALL', 'EASY', 'MEDIUM', 'HARD'] as const).map((d) => (
                        <button
                          key={d}
                          type="button"
                          onClick={() => setPpdtDiffFilter(d)}
                          className={`px-2.5 py-1 rounded text-[11px] font-bold transition ${
                            ppdtDiffFilter === d ? 'bg-forest text-white' : 'text-ink-muted hover:text-ink'
                          }`}
                        >
                          {d}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="text-xs font-mono text-accent-emerald font-semibold">
                      {t('ppdt.practicedCount', {
                        done: practicedPpdtIds.size,
                        total: ppdtList.length || 25,
                      })}
                    </span>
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
                      onClick={() => startPpdtDrill(Math.floor(Math.random() * ppdtList.length))}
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
                    {filteredPpdt.map((sc) => {
                      const realIdx = ppdtList.findIndex((p) => p.id === sc.id);
                      const isDone = practicedPpdtIds.has(sc.id);
                      return (
                        <div
                          key={sc.id}
                          onClick={() => startPpdtDrill(realIdx >= 0 ? realIdx : 0)}
                          className={`group cursor-pointer rounded-xl bg-surface border overflow-hidden transition flex flex-col justify-between ${
                            isDone ? 'border-accent-emerald/50' : 'border-line hover:border-line-strong'
                          }`}
                        >
                          <div className="relative aspect-[16/10] bg-black overflow-hidden">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={sc.imageUrl}
                              alt={sc.title}
                              className="w-full h-full object-cover filter blur-[4px] group-hover:blur-[2px] transition-all duration-300"
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/30" />
                            <div className="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded bg-black/75 border border-white/15 text-[10px] font-mono text-white font-bold">
                              {t('ppdt.slideLabel', { num: String(realIdx + 1).padStart(2, '0') })}
                            </div>
                            <div className="absolute top-2.5 right-2.5 flex items-center gap-1.5">
                              {isDone && (
                                <span className="px-2 py-0.5 rounded bg-emerald-600 text-white text-[10px] font-bold flex items-center gap-1">
                                  <CheckCircle2 className="w-3 h-3" /> {t('ppdt.doneBadge')}
                                </span>
                              )}
                              <span className="px-2 py-0.5 rounded bg-black/75 text-gold-400 text-[10px] font-mono font-bold">
                                {sc.difficulty}
                              </span>
                            </div>
                          </div>

                          <div className="p-4 space-y-2">
                            <h3 className="text-sm font-bold text-ink group-hover:text-accent-gold transition line-clamp-1">
                              {sc.title}
                            </h3>
                            <p className="text-xs text-ink-muted line-clamp-2">{sc.description}</p>
                            <div className="pt-2 flex items-center justify-between text-xs font-semibold text-accent-emerald">
                              <span>{t('ppdt.observeMeta')}</span>
                              <span className="inline-flex items-center gap-1">
                                {t('ppdt.practiceAction')} <ChevronRight className="w-3.5 h-3.5" />
                              </span>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </>
            )}

            {(ppdtStage === 'VIEW' || ppdtStage === 'WRITE') && activePpdt && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                {/* LEFT 9 COLS: PICTURE OBSERVATION OR STORY EDITOR */}
                <div className="lg:col-span-9 order-2 lg:order-1">
                  {ppdtStage === 'VIEW' ? (
                    <div className="rounded-xl bg-surface border border-line-strong p-5 sm:p-7 space-y-5 shadow-md">
                      <div className="flex items-center gap-2 text-xs font-mono font-bold text-accent-gold uppercase border-b border-line pb-3">
                        <Eye className="w-4 h-4" />
                        <span>{t('ppdt.phase1Header', { num: ppdtIndex + 1 })}</span>
                      </div>

                      <div className="relative max-w-3xl mx-auto aspect-[16/10] rounded-xl overflow-hidden border border-line bg-black">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={activePpdt.imageUrl}
                          alt={activePpdt.title}
                          className="w-full h-full object-cover transition-all duration-300"
                          style={{ filter: `blur(${ppdtBlurPx}px) contrast(0.9)` }}
                        />
                      </div>

                      <div className="max-w-md mx-auto flex items-center justify-center gap-3 text-xs text-ink-muted">
                        <SlidersHorizontal className="w-3.5 h-3.5 text-accent-gold" />
                        <span>{t('ppdt.blurIntensity')}:</span>
                        <input
                          type="range"
                          min={2}
                          max={10}
                          value={ppdtBlurPx}
                          onChange={(e) => setPpdtBlurPx(Number(e.target.value))}
                          className="accent-accent-gold"
                        />
                        <span className="font-mono text-accent-gold">{ppdtBlurPx}px</span>
                      </div>
                    </div>
                  ) : (
                    <div className="rounded-xl bg-surface border border-line-strong p-5 sm:p-6 space-y-5">
                      <div className="border-b border-line pb-3">
                        <span className="text-xs font-mono font-bold text-accent-emerald uppercase">
                          {t('ppdt.phase2Header')}
                        </span>
                        <h3 className="text-lg font-bold text-ink mt-0.5">{activePpdt.title}</h3>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
                        <div className="md:col-span-5 space-y-4">
                          <div className="rounded-lg overflow-hidden border border-line aspect-[16/10] bg-black">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={activePpdt.imageUrl}
                              alt={activePpdt.title}
                              className="w-full h-full object-cover opacity-60 filter blur-[4px]"
                            />
                          </div>
                          <div className="p-4 rounded-xl bg-elevated border border-line space-y-3 text-xs">
                            <p className="font-mono font-bold text-accent-gold uppercase">{t('ppdt.boxTitle')}</p>
                            <div className="grid grid-cols-2 gap-2.5">
                              <label className="space-y-1">
                                <span className="text-ink-muted">{t('ppdt.charCount')}</span>
                                <input
                                  type="text"
                                  value={ppdtChars.count}
                                  onChange={(e) => setPpdtChars({ ...ppdtChars, count: e.target.value })}
                                  className="w-full px-2.5 py-1.5 rounded-lg bg-surface border border-line text-ink"
                                />
                              </label>
                              <label className="space-y-1">
                                <span className="text-ink-muted">{t('ppdt.heroAge')}</span>
                                <input
                                  type="text"
                                  value={ppdtChars.age}
                                  onChange={(e) => setPpdtChars({ ...ppdtChars, age: e.target.value })}
                                  className="w-full px-2.5 py-1.5 rounded-lg bg-surface border border-line text-ink"
                                />
                              </label>
                              <label className="space-y-1">
                                <span className="text-ink-muted">{t('ppdt.sex')}</span>
                                <select
                                  value={ppdtChars.sex}
                                  onChange={(e) => setPpdtChars({ ...ppdtChars, sex: e.target.value })}
                                  className="w-full px-2.5 py-1.5 rounded-lg bg-surface border border-line text-ink"
                                >
                                  <option value="M">Male (M)</option>
                                  <option value="F">Female (F)</option>
                                </select>
                              </label>
                              <label className="space-y-1">
                                <span className="text-ink-muted">{t('ppdt.mood')}</span>
                                <select
                                  value={ppdtChars.mood}
                                  onChange={(e) => setPpdtChars({ ...ppdtChars, mood: e.target.value })}
                                  className="w-full px-2.5 py-1.5 rounded-lg bg-surface border border-line text-ink"
                                >
                                  <option value="+">Positive (+)</option>
                                  <option value="0">Neutral (0)</option>
                                  <option value="-">Negative (-)</option>
                                </select>
                              </label>
                            </div>
                            <label className="space-y-1 block">
                              <span className="text-ink-muted">{t('ppdt.actionLabel')}</span>
                              <input
                                type="text"
                                value={ppdtChars.action}
                                onChange={(e) => setPpdtChars({ ...ppdtChars, action: e.target.value })}
                                className="w-full px-2.5 py-1.5 rounded-lg bg-surface border border-line text-ink"
                              />
                            </label>
                          </div>
                        </div>

                        <div className="md:col-span-7 flex flex-col space-y-2">
                          <div className="flex items-center justify-between text-xs text-ink-muted">
                            <span className="font-mono text-accent-emerald font-bold uppercase flex items-center gap-1.5">
                              <Edit3 className="w-3.5 h-3.5" /> {t('ppdt.writeStoryLabel')}
                            </span>
                            <span className="font-mono">
                              {t('ppdt.wordsLabel')}{' '}
                              <strong className="text-ink">{ppdtStory.split(/\s+/).filter(Boolean).length}</strong>
                            </span>
                          </div>
                          <textarea
                            rows={13}
                            value={ppdtStory}
                            onChange={(e) => setPpdtStory(e.target.value)}
                            placeholder={t('ppdt.storyPlaceholder')}
                            className="w-full flex-1 p-4 rounded-xl bg-canvas border border-line text-sm text-ink leading-relaxed focus:border-line-strong focus:outline-none resize-none"
                          />
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* RIGHT 3 COLS: STICKY COUNTDOWN PANEL */}
                <aside className="lg:col-span-3 order-1 lg:order-2 lg:sticky lg:top-20 self-start z-20">
                  <div className="rounded-xl bg-surface/95 backdrop-blur-md border border-line-strong p-4 space-y-3 shadow-md">
                    <span className="text-[10px] font-mono uppercase tracking-widest text-ink-muted block">
                      {ppdtStage === 'VIEW' ? t('ppdt.rule1Title') : t('ppdt.rule3Title')}
                    </span>
                    <div
                      className={`px-3 py-2.5 rounded-lg border font-mono text-2xl sm:text-3xl font-black flex items-center justify-center gap-2 ${
                        (ppdtStage === 'VIEW' ? ppdtViewSec : ppdtWriteSec) <= 10
                          ? 'bg-accent-crimson/15 border-accent-crimson text-accent-crimson animate-pulse'
                          : 'bg-elevated border-line text-accent-gold'
                      }`}
                    >
                      <Clock className="w-5 h-5 shrink-0" />
                      <span>{formatMMSS(ppdtStage === 'VIEW' ? ppdtViewSec : ppdtWriteSec)}</span>
                    </div>
                    <div className="text-xs text-ink-muted flex items-center justify-between pt-1 border-t border-line">
                      <span>Slide</span>
                      <span className="font-mono font-bold text-ink">
                        #{ppdtIndex + 1} / {ppdtList.length || 25}
                      </span>
                    </div>
                    <div className="flex flex-col gap-2 pt-1">
                      {ppdtStage === 'VIEW' ? (
                        <button
                          type="button"
                          onClick={() => setPpdtStage('WRITE')}
                          className="w-full py-2.5 rounded-lg bg-forest text-white text-xs font-bold"
                        >
                          {t('ppdt.skipToWrite')}
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={finishPpdtDrill}
                          className="w-full py-2.5 rounded-lg bg-forest text-white font-bold text-xs uppercase"
                        >
                          {t('ppdt.submitStory')}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setPpdtStage('GALLERY')}
                        className="w-full py-2 rounded-lg border border-line text-ink-muted hover:text-ink text-xs font-semibold"
                      >
                        {t('ppdt.exit')}
                      </button>
                    </div>
                  </div>
                </aside>
              </div>
            )}

            {ppdtStage === 'RESULT' && activePpdt && (
              <div className="rounded-xl bg-surface border border-line-strong p-6 space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
                  <div>
                    <span className="text-xs font-mono font-bold text-accent-emerald uppercase">
                      {t('ppdt.reviewHeader', { num: ppdtIndex + 1 })}
                    </span>
                    <h3 className="text-xl font-bold text-ink mt-0.5">{activePpdt.title}</h3>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setPpdtStage('GALLERY')}
                      className="px-4 py-2 rounded-lg border border-line text-xs font-bold text-ink-secondary hover:text-ink"
                    >
                      {t('ppdt.allSlidesBtn')}
                    </button>
                    {ppdtIndex < ppdtList.length - 1 && (
                      <button
                        type="button"
                        onClick={() => startPpdtDrill(ppdtIndex + 1)}
                        className="px-4 py-2 rounded-lg bg-forest text-white text-xs font-bold uppercase"
                      >
                        {t('ppdt.nextSlideBtn')}
                      </button>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <div className="space-y-4">
                    <div className="rounded-lg overflow-hidden border border-line aspect-[16/10] bg-black">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={activePpdt.imageUrl} alt={activePpdt.title} className="w-full h-full object-cover" />
                    </div>
                    {ppdtStory && (
                      <div className="p-4 rounded-xl bg-elevated border border-line space-y-1.5">
                        <p className="text-xs font-mono text-ink-muted uppercase">{t('ppdt.yourStory')}</p>
                        <p className="text-xs text-ink leading-relaxed whitespace-pre-wrap">{ppdtStory}</p>
                      </div>
                    )}
                  </div>

                  <div className="space-y-4">
                    {ppdtEvaluating && (
                      <div className="p-4 rounded-xl bg-forest-soft border border-line text-xs text-accent-emerald animate-pulse">
                        {t('ppdt.evaluatingOlq')}
                      </div>
                    )}
                    {ppdtEval && (
                      <div className="p-4 rounded-xl bg-forest-soft border border-accent-emerald/40 space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-mono font-bold text-accent-emerald uppercase">
                            {t('ppdt.olqTitle')}
                          </span>
                          <span className="text-lg font-black text-accent-gold">{ppdtEval.score ?? 75}/100</span>
                        </div>
                        {ppdtEval.summary && <p className="text-xs text-ink-secondary leading-relaxed">{ppdtEval.summary}</p>}
                      </div>
                    )}

                    <div className="p-5 rounded-xl bg-elevated border border-line-strong space-y-2">
                      <span className="text-xs font-mono font-bold text-accent-gold uppercase block">
                        {t('ppdt.modelStoryTitle')}
                      </span>
                      <p className="text-sm text-ink leading-relaxed">{activePpdt.modelStory}</p>
                    </div>

                    {activePpdt.tips && (
                      <div className="p-4 rounded-xl bg-canvas border border-line space-y-1">
                        <span className="text-xs font-mono font-bold text-accent-emerald uppercase block">
                          {t('ppdt.keyTipTitle')}
                        </span>
                        <p className="text-xs text-ink-secondary">{activePpdt.tips}</p>
                      </div>
                    )}
                  </div>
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
                  /* LIVE WAT SESSION: STRICT 10s AUTO-ADVANCE, NO MANUAL NEXT/PREV BUTTONS, STICKY SIDE COUNTDOWN */
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                    <div className="lg:col-span-9 order-2 lg:order-1 rounded-xl bg-surface border border-line-strong p-6 sm:p-8 space-y-6 text-center shadow-sm">
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3 text-xs font-mono">
                        <span className="px-2.5 py-1 rounded bg-elevated border border-line font-bold text-accent-gold">
                          {t('psych.wat.setLabel', { num: watSelectedSet })} · {watIdx + 1} / {currentWatSetList.length}
                        </span>
                        <span className="inline-flex items-center gap-1.5 text-[11px] text-ink-muted">
                          <Lock className="w-3.5 h-3.5 text-accent-crimson" />
                          {t('psych.wat.autoModeBadge')}
                        </span>
                      </div>

                      <div className="py-6 sm:py-8 min-h-[140px] flex flex-col justify-center">
                        <p className="text-[11px] font-mono uppercase tracking-widest text-ink-muted mb-2">
                          {t('psych.wat.promptHint')}
                        </p>
                        <AnimatePresence mode="wait">
                          <motion.h2
                            key={`${watSelectedSet}-${watIdx}`}
                            initial={{ opacity: 0, y: 12, scale: 0.94 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            exit={{ opacity: 0, y: -10, scale: 0.96 }}
                            transition={{ duration: 0.22 }}
                            className="text-4xl sm:text-6xl font-black tracking-widest text-accent-gold uppercase font-military select-none"
                          >
                            {currentWatSetList[watIdx]?.promptText}
                          </motion.h2>
                        </AnimatePresence>
                      </div>

                      <form onSubmit={handleWatFormSubmit} className="max-w-xl mx-auto space-y-3">
                        <input
                          ref={watInputRef}
                          type="text"
                          value={watInput}
                          onChange={(e) => {
                            watInputValueRef.current = e.target.value;
                            setWatInput(e.target.value);
                            if (watLockedCurrent) setWatLockedCurrent(false);
                          }}
                          placeholder={t('psych.wat.inputPlaceholder')}
                          className="w-full px-5 py-3.5 rounded-lg bg-canvas border-2 border-line-strong focus:border-accent-gold text-ink text-center text-sm focus:outline-none"
                          autoFocus
                        />
                        <p className="text-xs text-ink-muted">
                          {watLockedCurrent ? (
                            <span className="text-accent-emerald font-semibold">{t('psych.wat.lockedNote')}</span>
                          ) : (
                            t('psych.wat.enterHint')
                          )}
                        </p>
                      </form>

                      <div className="w-full h-2 rounded-full bg-elevated overflow-hidden border border-line">
                        <div
                          className={`h-full transition-all duration-1000 ease-linear ${
                            watSec <= 3 ? 'bg-accent-crimson' : 'bg-accent-emerald'
                          }`}
                          style={{ width: `${(watSec / 10) * 100}%` }}
                        />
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
                  /* WAT COMPLETION & RESPONSE REVIEW SHEET */
                  <div className="rounded-xl bg-surface border border-line p-6 space-y-5">
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
                      <div>
                        <span className="text-xs font-mono font-bold text-accent-emerald uppercase">
                          {t('psych.wat.completeBadge')} · {t('psych.wat.setLabel', { num: watSelectedSet })}
                        </span>
                        <h3 className="text-xl font-bold text-ink mt-0.5">{t('psych.wat.sheetTitle')}</h3>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setWatFinished(false);
                            setWatActive(false);
                          }}
                          className="px-4 py-2 rounded-lg border border-line text-xs font-bold text-ink-secondary hover:text-ink"
                        >
                          {t('psych.wat.backSets')}
                        </button>
                        <button
                          type="button"
                          onClick={() => startWatSet(watSelectedSet)}
                          className="px-4 py-2 rounded-lg bg-forest text-white font-bold text-xs inline-flex items-center gap-1.5"
                        >
                          <RotateCcw className="w-3.5 h-3.5" /> {t('psych.wat.retake')}
                        </button>
                      </div>
                    </div>
                    <div className="divide-y divide-line max-h-[55vh] overflow-y-auto pr-2">
                      {watResponses.map((r, idx) => (
                        <div key={idx} className="py-3 space-y-1 text-xs">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono font-bold text-accent-gold">
                              {idx + 1}. {r.word}
                            </span>
                            <span className={r.sentence.trim() ? 'text-accent-emerald' : 'text-ink-muted'}>
                              {r.sentence.trim() ? t('psych.wat.recorded') : t('psych.wat.skipped')}
                            </span>
                          </div>
                          <p className="text-ink">{r.sentence || '—'}</p>
                          {r.sample && (
                            <p className="text-ink-secondary">
                              <strong className="text-accent-emerald">{t('psych.wat.sampleLabel')}</strong> {r.sample}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* 3B. TAT: INSTRUCTIONS FIRST + 20 CUSTOM ILLUSTRATIONS + MANUAL NAV + SIDE COUNTDOWN */}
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
                        onClick={() => {
                          tatStartedAtRef.current = Date.now();
                          jumpTatSlide(0);
                        }}
                        className="px-6 py-3 rounded-lg bg-forest hover:opacity-95 text-white font-bold text-xs uppercase tracking-wider"
                      >
                        {t('psych.tat.startTatBtn')}
                      </button>
                    </div>
                  </div>
                ) : currentTat ? (
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                    {/* LEFT 9 COLS: SLIDE NAVIGATOR + MANUAL CONTROLS + IMAGE & STORY */}
                    <div className="lg:col-span-9 order-2 lg:order-1 rounded-xl bg-surface border border-line p-5 sm:p-6 space-y-5">
                      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
                        <div>
                          <span className="text-xs font-mono font-bold text-accent-emerald uppercase">
                            {t('psych.tat.slideOf', { current: tatIdx + 1, total: tatList.length })}
                          </span>
                          <h3 className="text-lg font-bold text-ink mt-0.5">{t('psych.tat.title')}</h3>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            disabled={tatIdx <= 0}
                            onClick={() => jumpTatSlide(tatIdx - 1)}
                            className="px-3 py-1.5 rounded-lg border border-line text-xs font-semibold text-ink-secondary hover:text-ink disabled:opacity-40"
                          >
                            <ChevronLeft className="w-4 h-4 inline" /> {t('common.previous')}
                          </button>
                          <button
                            type="button"
                            disabled={tatIdx >= tatList.length - 1}
                            onClick={() => jumpTatSlide(tatIdx + 1)}
                            className="px-3 py-1.5 rounded-lg bg-forest text-white text-xs font-semibold disabled:opacity-40"
                          >
                            {t('common.next')} <ChevronRight className="w-4 h-4 inline" />
                          </button>
                        </div>
                      </div>

                      {/* Manual 1..20 Slide Selector Pills */}
                      <div className="grid grid-cols-10 sm:grid-cols-[repeat(20,minmax(0,1fr))] gap-1">
                        {tatList.map((item, idx) => {
                          const hasStory = (tatStories[idx] || '').trim().length > 10;
                          return (
                            <button
                              key={item.id}
                              type="button"
                              onClick={() => jumpTatSlide(idx)}
                              className={`h-7 rounded text-[11px] font-bold transition ${
                                idx === tatIdx
                                  ? 'ring-2 ring-accent-gold bg-elevated text-ink'
                                  : hasStory
                                  ? 'bg-forest text-white'
                                  : 'bg-canvas border border-line text-ink-muted hover:border-line-strong'
                              }`}
                            >
                              {idx + 1}
                            </button>
                          );
                        })}
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                        <div className="space-y-3">
                          <div className="relative aspect-[16/10] rounded-lg overflow-hidden border border-line bg-black">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={currentTat.imageUrl || `/images/tat/tat-${String(tatIdx + 1).padStart(2, '0')}.svg`}
                              alt={`TAT Slide ${tatIdx + 1}`}
                              className="w-full h-full object-cover"
                            />
                          </div>
                          <p className="text-xs text-ink-secondary p-3 rounded-lg bg-elevated border border-line">
                            {currentTat.promptText}
                          </p>
                        </div>

                        <div className="space-y-3 flex flex-col justify-between">
                          <div className="space-y-2">
                            <div className="flex items-center justify-between text-xs text-ink-muted">
                              <span className="font-mono font-bold text-accent-emerald uppercase">
                                {t('psych.tat.yourStory')}
                              </span>
                              <span>
                                {t('ppdt.wordsLabel')} {(tatStories[tatIdx] || '').split(/\s+/).filter(Boolean).length}
                              </span>
                            </div>
                            <textarea
                              rows={9}
                              value={tatStories[tatIdx] || ''}
                              onChange={(e) => setTatStories({ ...tatStories, [tatIdx]: e.target.value })}
                              placeholder={t('ppdt.storyPlaceholder')}
                              className="w-full p-3.5 rounded-lg bg-canvas border border-line text-xs text-ink leading-relaxed focus:border-line-strong focus:outline-none resize-none"
                            />
                          </div>

                          {currentTat.sampleAnswer && (
                            <div className="space-y-2">
                              <button
                                type="button"
                                onClick={() => setTatRevealModel((v) => !v)}
                                className="text-xs font-bold text-accent-gold hover:underline"
                              >
                                {tatRevealModel ? t('psych.tat.hideModel') : t('psych.tat.revealModel')}
                              </button>
                              {tatRevealModel && (
                                <div className="p-3.5 rounded-lg bg-elevated border border-line text-xs text-ink-secondary leading-relaxed">
                                  {currentTat.sampleAnswer}
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* RIGHT 3 COLS: STICKY SIDE COUNTDOWN PANEL */}
                    <aside className="lg:col-span-3 order-1 lg:order-2 lg:sticky lg:top-20 self-start z-20">
                      <div className="rounded-xl bg-surface/95 backdrop-blur-md border border-line-strong p-4 space-y-3 shadow-md">
                        <span className="text-[10px] font-mono uppercase tracking-widest text-ink-muted block">
                          {tatPhase === 'VIEW' ? t('psych.tat.observePrefix') : t('psych.tat.writePrefix')}
                        </span>
                        <div
                          className={`px-3 py-2.5 rounded-lg border font-mono text-2xl sm:text-3xl font-black flex items-center justify-center gap-2 ${
                            (tatPhase === 'VIEW' ? tatViewSec : tatWriteSec) <= 10
                              ? 'bg-accent-crimson/15 border-accent-crimson text-accent-crimson animate-pulse'
                              : 'bg-elevated border-line text-accent-gold'
                          }`}
                        >
                          <Clock className="w-5 h-5" />
                          <span>{formatMMSS(tatPhase === 'VIEW' ? tatViewSec : tatWriteSec)}</span>
                        </div>
                        <div className="text-xs text-ink-muted flex items-center justify-between pt-1 border-t border-line">
                          <span>Picture</span>
                          <span className="font-mono font-bold text-ink">
                            {tatIdx + 1} / {tatList.length}
                          </span>
                        </div>
                        {tatLoggedToast && (
                          <div className="p-2.5 rounded-lg bg-forest-soft border border-accent-emerald/40 text-[11px] text-accent-emerald font-semibold">
                            {t('psych.tat.loggedNotice')}
                          </div>
                        )}
                        <div className="flex flex-col gap-2 pt-1">
                          <button
                            type="button"
                            onClick={logTatSession}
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

            {/* 3C. SRT: INSTRUCTIONS FIRST + 60 MIXED (30 EN + 30 BN) + 30m STICKY SIDE COUNTDOWN */}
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
                          setSrtSec(1800);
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
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                    {/* LEFT 9 COLS: MIXED 60 SRT PAGINATED IN GROUPS OF 10 */}
                    <div className="lg:col-span-9 order-2 lg:order-1 rounded-xl bg-surface border border-line p-5 sm:p-6 space-y-5">
                      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
                        <div>
                          <span className="text-xs font-mono font-bold text-accent-gold uppercase">
                            {t('psych.srt.meta')}
                          </span>
                          <h3 className="text-xl font-bold text-ink mt-0.5">{t('psych.srt.title')}</h3>
                        </div>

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
                      </div>

                      <div className="space-y-4">
                        {srtList.slice(srtPage * 10, srtPage * 10 + 10).map((item, localIdx) => {
                          const globalIdx = srtPage * 10 + localIdx;
                          const isBn = item.category?.endsWith('_BN');
                          return (
                            <div key={item.id} className="p-4 sm:p-5 rounded-xl bg-canvas border border-line space-y-3">
                              <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
                                <span className="text-accent-gold font-bold">
                                  {t('psych.srt.situationNum', { num: globalIdx + 1 })}
                                </span>
                                <div className="flex items-center gap-1.5">
                                  <span className="px-2 py-0.5 rounded bg-elevated border border-line text-[10px] font-bold text-accent-emerald">
                                    {isBn ? 'বাংলা' : 'EN'}
                                  </span>
                                  <span className="px-2 py-0.5 rounded bg-elevated border border-line text-ink-muted">
                                    {(item.category || 'CRISIS').replace(/_(EN|BN)$/, '')}
                                  </span>
                                </div>
                              </div>
                              <p className="text-sm font-semibold text-ink leading-relaxed">{item.promptText}</p>
                              <textarea
                                rows={2}
                                value={srtAnswers[item.id] || ''}
                                onChange={(e) => setSrtAnswers({ ...srtAnswers, [item.id]: e.target.value })}
                                placeholder={t('psych.srt.placeholder')}
                                className="w-full p-3 rounded-lg bg-surface border border-line text-xs text-ink focus:border-line-strong focus:outline-none"
                              />
                              {item.sampleAnswer && (
                                <div>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setSrtRevealed({ ...srtRevealed, [item.id]: !srtRevealed[item.id] })
                                    }
                                    className="text-xs font-bold text-accent-gold hover:underline"
                                  >
                                    {srtRevealed[item.id] ? t('psych.srt.hideModel') : t('psych.srt.viewModel')}
                                  </button>
                                  {srtRevealed[item.id] && (
                                    <div className="mt-2 p-3 rounded-lg bg-forest-soft border border-accent-emerald/30 text-xs text-ink-secondary leading-relaxed">
                                      <strong className="text-accent-emerald block mb-0.5">
                                        {t('psych.srt.officerSolution')}
                                      </strong>
                                      {item.sampleAnswer}
                                    </div>
                                  )}
                                </div>
                              )}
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

                    {/* RIGHT 3 COLS: STICKY SIDE COUNTDOWN PANEL */}
                    <aside className="lg:col-span-3 order-1 lg:order-2 lg:sticky lg:top-20 self-start z-20">
                      <div className="rounded-xl bg-surface/95 backdrop-blur-md border border-line-strong p-4 space-y-3 shadow-md">
                        <span className="text-[10px] font-mono uppercase tracking-widest text-ink-muted block">
                          {t('iq.timeLeft')}
                        </span>
                        <div
                          className={`px-3 py-2.5 rounded-lg border font-mono text-2xl sm:text-3xl font-black flex items-center justify-center gap-2 ${
                            srtSec <= 120
                              ? 'bg-accent-crimson/15 border-accent-crimson text-accent-crimson animate-pulse'
                              : 'bg-elevated border-line text-accent-gold'
                          }`}
                        >
                          <Clock className="w-5 h-5" />
                          <span>{formatMMSS(srtSec)}</span>
                        </div>
                        {(() => {
                          const doneCount = Object.values(srtAnswers).filter((v) => v.trim().length > 0).length;
                          const totalCount = srtList.length || 60;
                          return (
                            <>
                              <div className="text-xs flex items-center justify-between pt-2 border-t border-line">
                                <span className="text-ink-muted">{t('iq.answered')}</span>
                                <span className="font-mono font-bold text-accent-emerald">
                                  {doneCount} / {totalCount}
                                </span>
                              </div>
                              <div className="w-full h-1.5 rounded-full bg-elevated overflow-hidden">
                                <div
                                  className="h-full bg-accent-emerald transition-all duration-300"
                                  style={{ width: `${Math.round((doneCount / totalCount) * 100)}%` }}
                                />
                              </div>
                              {srtLoggedToast && (
                                <div className="p-2.5 rounded-lg bg-forest-soft border border-accent-emerald/40 text-[11px] text-accent-emerald font-semibold">
                                  {t('psych.srt.loggedNotice', { done: doneCount })}
                                </div>
                              )}
                            </>
                          );
                        })()}
                        <div className="flex flex-col gap-2 pt-1">
                          <button
                            type="button"
                            onClick={submitSrtSession}
                            className="w-full py-2.5 rounded-lg bg-forest hover:opacity-95 text-white text-xs font-bold uppercase"
                          >
                            {t('psych.srt.submitSrtBtn')}
                          </button>
                          <button
                            type="button"
                            onClick={() => setSrtStage('INSTRUCTIONS')}
                            className="w-full py-2 rounded-lg border border-line text-xs font-semibold text-ink-secondary hover:text-ink"
                          >
                            {t('psych.tat.instructionsBtn')}
                          </button>
                        </div>
                      </div>
                    </aside>
                  </div>
                )}
              </div>
            )}

            {/* 3D. INCOMPLETE SENTENCE (SCT): INSTRUCTIONS + 10 SETS (5 EN + 5 BN) x 25 + COUNTDOWN & ELAPSED */}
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

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {currentSctList.map((item, idx) => (
                          <div key={item.id} className="p-4 rounded-xl bg-canvas border border-line space-y-2.5">
                            <p className="text-xs font-semibold text-ink leading-relaxed">
                              <span className="text-accent-gold font-mono mr-1.5">{idx + 1}.</span>
                              {item.promptText}
                            </p>
                            <input
                              type="text"
                              value={sctAnswers[item.id] || ''}
                              onChange={(e) => setSctAnswers({ ...sctAnswers, [item.id]: e.target.value })}
                              placeholder={t('psych.sct.placeholder')}
                              className="w-full px-3 py-2 rounded-lg bg-surface border border-line text-xs text-ink focus:border-line-strong focus:outline-none"
                            />
                            {item.sampleAnswer && (
                              <div>
                                <button
                                  type="button"
                                  onClick={() => setSctRevealed({ ...sctRevealed, [item.id]: !sctRevealed[item.id] })}
                                  className="text-[11px] font-semibold text-accent-emerald hover:underline"
                                >
                                  {sctRevealed[item.id] ? t('psych.sct.hideEnding') : t('psych.sct.showEnding')}
                                </button>
                                {sctRevealed[item.id] && (
                                  <p className="mt-1 text-[11px] text-ink-secondary bg-forest-soft border border-accent-emerald/25 rounded-lg px-2.5 py-1.5">
                                    {item.sampleAnswer}
                                  </p>
                                )}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* RIGHT 3 COLS: STICKY COUNTDOWN + ELAPSED TIME PANEL */}
                    <aside className="lg:col-span-3 order-1 lg:order-2 lg:sticky lg:top-20 self-start z-20">
                      <div className="rounded-xl bg-surface/95 backdrop-blur-md border border-line-strong p-4 space-y-3 shadow-md">
                        <span className="text-[10px] font-mono uppercase tracking-widest text-ink-muted block">
                          {t('iq.timeLeft')}
                        </span>
                        <div
                          className={`px-3 py-2.5 rounded-lg border font-mono text-2xl sm:text-3xl font-black flex items-center justify-center gap-2 ${
                            sctSec <= 60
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
                        {(() => {
                          const doneCount = currentSctList.filter(
                            (item) => (sctAnswers[item.id] || '').trim().length > 0
                          ).length;
                          const totalCount = currentSctList.length || 25;
                          return (
                            <>
                              <div className="text-xs flex items-center justify-between pt-2 border-t border-line">
                                <span className="text-ink-muted">{t('iq.answered')}</span>
                                <span className="font-mono font-bold text-accent-emerald">
                                  {doneCount} / {totalCount}
                                </span>
                              </div>
                              <div className="w-full h-1.5 rounded-full bg-elevated overflow-hidden">
                                <div
                                  className="h-full bg-accent-emerald transition-all duration-300"
                                  style={{ width: `${Math.round((doneCount / totalCount) * 100)}%` }}
                                />
                              </div>
                            </>
                          );
                        })()}
                        {sctLoggedToast && (
                          <div className="p-2.5 rounded-lg bg-forest-soft border border-accent-emerald/40 text-[11px] text-accent-emerald font-semibold">
                            {t('psych.sct.loggedNotice', { num: sctSelectedSet })}
                          </div>
                        )}
                        <div className="flex flex-col gap-2 pt-1">
                          <button
                            type="button"
                            onClick={submitSctSession}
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
