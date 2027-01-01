'use client';

import React, { useState, useEffect, useRef, useMemo } from 'react';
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
}

interface PsychItem {
  id: string;
  testType: string;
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
  transition: { duration: 0.22 },
};

export const IssbCourseHub: React.FC<IssbCourseHubProps> = ({
  activeView,
  onSelectView,
  user = null,
  initialReviewAttemptId = null,
  onClearInitialReview,
  onAttemptCompleted,
}) => {
  const { t } = useI18n();

  /* PPDT STATE */
  const [ppdtList, setPpdtList] = useState<PpdtScenario[]>([]);
  const [ppdtLoading, setPpdtLoading] = useState(false);
  const [ppdtSearch, setPpdtSearch] = useState('');
  const [ppdtDiffFilter, setPpdtDiffFilter] = useState<'ALL' | 'EASY' | 'MEDIUM' | 'HARD'>('ALL');
  const [ppdtStage, setPpdtStage] = useState<'GALLERY' | 'VIEW' | 'WRITE' | 'RESULT'>('GALLERY');
  const [ppdtIndex, setPpdtIndex] = useState(0);
  const [ppdtViewSec, setPpdtViewSec] = useState(30);
  const [ppdtWriteSec, setPpdtWriteSec] = useState(240);
  const [ppdtBlurPx, setPpdtBlurPx] = useState(6);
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

  /* PSYCHOLOGY STATE */
  const [psychItems, setPsychItems] = useState<Record<string, PsychItem[]>>({});
  const [psychLoading, setPsychLoading] = useState(false);

  const [watActive, setWatActive] = useState(false);
  const [watFinished, setWatFinished] = useState(false);
  const [watIdx, setWatIdx] = useState(0);
  const [watSec, setWatSec] = useState(15);
  const [watInput, setWatInput] = useState('');
  const [watResponses, setWatResponses] = useState<{ word: string; sentence: string; sample?: string }[]>([]);
  const watInputRef = useRef<HTMLInputElement | null>(null);

  const [tatIdx, setTatIdx] = useState(0);
  const [tatPhase, setTatPhase] = useState<'VIEW' | 'WRITE' | 'REVIEW'>('VIEW');
  const [tatViewSec, setTatViewSec] = useState(30);
  const [tatWriteSec, setTatWriteSec] = useState(240);
  const [tatStory, setTatStory] = useState('');
  const [tatRevealModel, setTatRevealModel] = useState(false);

  const [srtAnswers, setSrtAnswers] = useState<Record<string, string>>({});
  const [srtRevealed, setSrtRevealed] = useState<Record<string, boolean>>({});

  const [sctAnswers, setSctAnswers] = useState<Record<string, string>>({});
  const [sctRevealed, setSctRevealed] = useState<Record<string, boolean>>({});

  useEffect(() => {
    try {
      const saved = localStorage.getItem('bravo_practiced_ppdt');
      if (saved) setPracticedPpdtIds(new Set(JSON.parse(saved)));
    } catch {}
  }, []);

  useEffect(() => {
    if (activeView !== 'ppdt' || ppdtList.length > 0) return;
    setPpdtLoading(true);
    fetch('/api/modules/ppdt', { credentials: 'include' })
      .then((r) => r.json())
      .then((data) => {
        if (data.success && Array.isArray(data.scenarios)) {
          setPpdtList(data.scenarios);
        }
      })
      .catch((err) => console.error('Failed to load PPDT scenarios', err))
      .finally(() => setPpdtLoading(false));
  }, [activeView, ppdtList.length]);

  useEffect(() => {
    if (!activeView.startsWith('psych')) return;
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
  }, [activeView, psychItems]);

  const activePpdt = ppdtList[ppdtIndex] || ppdtList[0];

  const finishPpdtDrill = async () => {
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
        if (data.success) setPpdtEval(data.evaluation);
      } catch (e) {
        console.error(e);
      } finally {
        setPpdtEvaluating(false);
      }
    }
  };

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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeView, ppdtStage]);

  const watList = psychItems.WAT || [];
  useEffect(() => {
    if (activeView !== 'psych-wat' || !watActive || watFinished || watList.length === 0) return;
    const id = setInterval(() => {
      setWatSec((prev) => {
        if (prev <= 1) {
          const item = watList[watIdx];
          setWatResponses((r) => [
            ...r,
            { word: item?.promptText || '', sentence: watInput, sample: item?.sampleAnswer },
          ]);
          setWatInput('');
          if (watIdx < watList.length - 1) {
            setWatIdx((i) => i + 1);
            tacticalAudio.playInterfaceClick();
            return 15;
          } else {
            clearInterval(id);
            setWatFinished(true);
            setWatActive(false);
            tacticalAudio.playRadarPing();
            return 0;
          }
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [activeView, watActive, watFinished, watIdx, watInput, watList]);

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

  const startWatDrill = () => {
    tacticalAudio.playInterfaceClick();
    setWatIdx(0);
    setWatSec(15);
    setWatInput('');
    setWatResponses([]);
    setWatFinished(false);
    setWatActive(true);
    setTimeout(() => watInputRef.current?.focus(), 80);
  };

  const submitWatWord = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!watActive || watFinished) return;
    const item = watList[watIdx];
    setWatResponses((r) => [
      ...r,
      { word: item?.promptText || '', sentence: watInput, sample: item?.sampleAnswer },
    ]);
    setWatInput('');
    if (watIdx < watList.length - 1) {
      setWatIdx((i) => i + 1);
      setWatSec(15);
      tacticalAudio.playInterfaceClick();
      setTimeout(() => watInputRef.current?.focus(), 50);
    } else {
      setWatFinished(true);
      setWatActive(false);
      tacticalAudio.playRadarPing();
    }
  };

  const tatList = psychItems.TAT || [];
  const currentTat = tatList[tatIdx];
  const srtList = psychItems.SRT || [];
  const sctList = psychItems.SCT || [];

  const isIqView = activeView === 'iq-nonverbal' || activeView === 'iq-verbal';
  const isPsychView = activeView.startsWith('psych');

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
                onSelectView('iq-nonverbal');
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
                setPpdtStage('GALLERY');
                onSelectView('ppdt');
              }}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition flex items-center gap-1.5 ${
                activeView === 'ppdt' ? 'bg-forest text-white shadow-sm' : 'text-ink-muted hover:text-ink'
              }`}
            >
              <Eye className="w-3.5 h-3.5" />
              <span>2. {t('dashboard.nav.ppdt')} (30)</span>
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
            1. IQ MODULE (NON-VERBAL & VERBAL)
            ======================================================== */}
        {isIqView && (
          <motion.div key={activeView} {...fadeSlide} className="space-y-5">
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  tacticalAudio.playInterfaceClick();
                  onSelectView('iq-nonverbal');
                }}
                className={`px-4 py-2 rounded-lg text-xs font-bold border transition flex items-center gap-2 ${
                  activeView === 'iq-nonverbal'
                    ? 'bg-forest text-white border-forest'
                    : 'bg-surface border-line text-ink-muted hover:text-ink'
                }`}
              >
                <Layers className="w-4 h-4" />
                <span>{t('dashboard.nav.nonVerbal')} (10)</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  tacticalAudio.playInterfaceClick();
                  onSelectView('iq-verbal');
                }}
                className={`px-4 py-2 rounded-lg text-xs font-bold border transition flex items-center gap-2 ${
                  activeView === 'iq-verbal'
                    ? 'bg-forest text-white border-forest'
                    : 'bg-surface border-line text-ink-muted hover:text-ink'
                }`}
              >
                <FileText className="w-4 h-4" />
                <span>{t('dashboard.nav.verbal')}</span>
              </button>
            </div>

            {activeView === 'iq-nonverbal' ? (
              <PracticeCenter
                trackFilter="NON_VERBAL"
                hideHeader
                initialReviewAttemptId={initialReviewAttemptId}
                onClearInitialReview={onClearInitialReview}
                user={user}
                onAttemptCompleted={onAttemptCompleted}
              />
            ) : (
              <div className="rounded-xl bg-surface border border-line p-10 text-center space-y-4">
                <div className="w-12 h-12 rounded-xl bg-elevated border border-line flex items-center justify-center text-accent-gold mx-auto">
                  <Brain className="w-6 h-6" />
                </div>
                <h3 className="text-lg font-bold text-ink">{t('iq.verbalEmptyTitle')}</h3>
                <p className="text-sm text-ink-muted max-w-md mx-auto">{t('iq.verbalEmptyBody')}</p>
                <button
                  type="button"
                  onClick={() => onSelectView('iq-nonverbal')}
                  className="px-5 py-2.5 rounded-lg bg-forest text-white text-xs font-bold"
                >
                  {t('iq.goNonVerbal')}
                </button>
              </div>
            )}
          </motion.div>
        )}

        {/* ========================================================
            2. PPDT MODULE (30 BLURRED PICTURES)
            ======================================================== */}
        {activeView === 'ppdt' && (
          <motion.div key={`ppdt-${ppdtStage}`} {...fadeSlide} className="space-y-6">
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

                  <div className="flex items-center gap-3">
                    <span className="text-xs font-mono text-accent-emerald font-semibold">
                      {t('ppdt.practicedCount', {
                        done: practicedPpdtIds.size,
                        total: ppdtList.length || 30,
                      })}
                    </span>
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
                              className="w-full h-full object-cover filter blur-[3px] group-hover:blur-[1.5px] transition-all duration-300"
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

            {ppdtStage === 'VIEW' && activePpdt && (
              <div className="rounded-xl bg-surface border border-line-strong p-6 sm:p-8 space-y-6 shadow-md">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
                  <div className="flex items-center gap-2 text-xs font-mono font-bold text-accent-gold uppercase">
                    <Eye className="w-4 h-4" />
                    <span>{t('ppdt.phase1Header', { num: ppdtIndex + 1 })}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className={`text-2xl font-black font-mono ${ppdtViewSec <= 5 ? 'text-accent-crimson animate-pulse' : 'text-accent-gold'}`}>
                      00:{String(ppdtViewSec).padStart(2, '0')}
                    </span>
                    <button
                      type="button"
                      onClick={() => setPpdtStage('WRITE')}
                      className="px-3.5 py-1.5 rounded-lg bg-forest text-white text-xs font-bold"
                    >
                      {t('ppdt.skipToWrite')}
                    </button>
                    <button
                      type="button"
                      onClick={() => setPpdtStage('GALLERY')}
                      className="px-3 py-1.5 rounded-lg border border-line text-ink-muted hover:text-ink text-xs"
                    >
                      {t('ppdt.exit')}
                    </button>
                  </div>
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
            )}

            {ppdtStage === 'WRITE' && activePpdt && (
              <div className="rounded-xl bg-surface border border-line-strong p-6 space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
                  <div>
                    <span className="text-xs font-mono font-bold text-accent-emerald uppercase">
                      {t('ppdt.phase2Header')}
                    </span>
                    <h3 className="text-lg font-bold text-ink mt-0.5">{activePpdt.title}</h3>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="px-3 py-1 rounded-lg bg-elevated border border-line font-mono text-lg font-bold text-accent-gold">
                      {Math.floor(ppdtWriteSec / 60)}:{String(ppdtWriteSec % 60).padStart(2, '0')}
                    </span>
                    <button
                      type="button"
                      onClick={finishPpdtDrill}
                      className="px-4 py-2 rounded-lg bg-forest text-white font-bold text-xs uppercase"
                    >
                      {t('ppdt.submitStory')}
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                  <div className="lg:col-span-4 space-y-4">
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

                  <div className="lg:col-span-8 flex flex-col space-y-2">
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
                      rows={14}
                      value={ppdtStory}
                      onChange={(e) => setPpdtStory(e.target.value)}
                      placeholder={t('ppdt.storyPlaceholder')}
                      className="w-full flex-1 p-4 rounded-xl bg-canvas border border-line text-sm text-ink leading-relaxed focus:border-line-strong focus:outline-none resize-none"
                    />
                  </div>
                </div>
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
            3. PSYCHOLOGY TEST (HUB + WAT, TAT, SRT, INCOMPLETE SENTENCE)
            ======================================================== */}
        {isPsychView && (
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
                    meta: t('psych.wat.meta', { count: psychItems.WAT?.length || 30 }),
                    desc: t('psych.wat.desc'),
                    icon: Zap,
                  },
                  {
                    view: 'psych-tat' as IssbCourseView,
                    code: t('psych.tat.code'),
                    title: t('psych.tat.title'),
                    meta: t('psych.tat.meta', { count: psychItems.TAT?.length || 12 }),
                    desc: t('psych.tat.desc'),
                    icon: Eye,
                  },
                  {
                    view: 'psych-srt' as IssbCourseView,
                    code: t('psych.srt.code'),
                    title: t('psych.srt.title'),
                    meta: t('psych.srt.meta', { count: psychItems.SRT?.length || 15 }),
                    desc: t('psych.srt.desc'),
                    icon: AlertTriangle,
                  },
                  {
                    view: 'psych-sct' as IssbCourseView,
                    code: t('psych.sct.code'),
                    title: t('psych.sct.title'),
                    meta: t('psych.sct.meta', { count: psychItems.SCT?.length || 20 }),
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

            {activeView === 'psych-wat' && (
              <div className="rounded-xl bg-surface border border-line p-6 sm:p-8 space-y-6">
                {psychLoading && watList.length === 0 ? (
                  <p className="text-center text-sm text-ink-muted py-8">{t('common.loading')}</p>
                ) : !watActive && !watFinished ? (
                  <div className="max-w-xl mx-auto text-center space-y-5 py-4">
                    <div className="w-14 h-14 rounded-xl bg-elevated border border-line flex items-center justify-center text-accent-gold mx-auto">
                      <Zap className="w-7 h-7" />
                    </div>
                    <h3 className="text-2xl font-black text-ink font-military">{t('psych.wat.title')}</h3>
                    <p className="text-sm text-ink-secondary">{t('psych.wat.desc')}</p>
                    <button
                      type="button"
                      onClick={startWatDrill}
                      className="px-7 py-3.5 rounded-lg bg-forest hover:opacity-95 text-white font-bold text-xs uppercase tracking-wider inline-flex items-center gap-2"
                    >
                      <Play className="w-4 h-4 fill-current" />
                      <span>{t('psych.wat.launch', { count: watList.length })}</span>
                    </button>
                  </div>
                ) : watActive && !watFinished ? (
                  <div className="space-y-7 text-center">
                    <div className="flex items-center justify-between border-b border-line pb-3 text-xs font-mono">
                      <span className="text-accent-emerald font-bold">
                        {watIdx + 1} / {watList.length}
                      </span>
                      <span className={`text-2xl font-black ${watSec <= 3 ? 'text-accent-crimson animate-pulse' : 'text-accent-gold'}`}>
                        00:{String(watSec).padStart(2, '0')}
                      </span>
                    </div>

                    <div className="py-6">
                      <p className="text-[11px] font-mono uppercase tracking-widest text-ink-muted mb-2">
                        {t('psych.wat.promptHint')}
                      </p>
                      <h2 className="text-4xl sm:text-6xl font-black tracking-widest text-accent-gold uppercase font-military">
                        {watList[watIdx]?.promptText}
                      </h2>
                    </div>

                    <form onSubmit={submitWatWord} className="max-w-xl mx-auto space-y-3">
                      <input
                        ref={watInputRef}
                        type="text"
                        value={watInput}
                        onChange={(e) => setWatInput(e.target.value)}
                        placeholder={t('psych.wat.inputPlaceholder')}
                        className="w-full px-5 py-3.5 rounded-lg bg-canvas border-2 border-line-strong focus:border-accent-gold text-ink text-center text-sm focus:outline-none"
                        autoFocus
                      />
                      <div className="flex items-center justify-between text-xs text-ink-muted">
                        <span>{t('psych.wat.enterHint')}</span>
                        <button
                          type="submit"
                          className="px-4 py-2 rounded-lg bg-forest text-white font-bold"
                        >
                          {t('psych.wat.nextWord')}
                        </button>
                      </div>
                    </form>

                    <div className="w-full h-2 rounded-full bg-elevated overflow-hidden border border-line">
                      <div
                        className="h-full bg-accent-emerald transition-all duration-1000 ease-linear"
                        style={{ width: `${(watSec / 15) * 100}%` }}
                      />
                    </div>
                  </div>
                ) : (
                  <div className="space-y-5">
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
                      <div>
                        <span className="text-xs font-mono font-bold text-accent-emerald uppercase">
                          {t('psych.wat.completeBadge')}
                        </span>
                        <h3 className="text-xl font-bold text-ink mt-0.5">{t('psych.wat.sheetTitle')}</h3>
                      </div>
                      <button
                        type="button"
                        onClick={startWatDrill}
                        className="px-4 py-2 rounded-lg bg-forest text-white font-bold text-xs inline-flex items-center gap-1.5"
                      >
                        <RotateCcw className="w-3.5 h-3.5" /> {t('psych.wat.retake')}
                      </button>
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

            {activeView === 'psych-tat' && (
              <div className="rounded-xl bg-surface border border-line p-6 space-y-6">
                {psychLoading && tatList.length === 0 ? (
                  <p className="text-center text-sm text-ink-muted py-8">{t('common.loading')}</p>
                ) : currentTat ? (
                  <>
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
                      <div>
                        <span className="text-xs font-mono font-bold text-accent-emerald uppercase">
                          {t('psych.tat.slideOf', { current: tatIdx + 1, total: tatList.length })}
                        </span>
                        <h3 className="text-lg font-bold text-ink mt-0.5">{t('psych.tat.title')}</h3>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={tatIdx <= 0}
                          onClick={() => {
                            setTatIdx((i) => i - 1);
                            setTatPhase('VIEW');
                            setTatViewSec(30);
                            setTatWriteSec(240);
                            setTatStory('');
                            setTatRevealModel(false);
                          }}
                          className="px-3 py-1.5 rounded-lg border border-line text-xs text-ink-secondary disabled:opacity-40"
                        >
                          <ChevronLeft className="w-4 h-4 inline" /> {t('common.previous')}
                        </button>
                        <button
                          type="button"
                          disabled={tatIdx >= tatList.length - 1}
                          onClick={() => {
                            setTatIdx((i) => i + 1);
                            setTatPhase('VIEW');
                            setTatViewSec(30);
                            setTatWriteSec(240);
                            setTatStory('');
                            setTatRevealModel(false);
                          }}
                          className="px-3 py-1.5 rounded-lg border border-line text-xs text-ink-secondary disabled:opacity-40"
                        >
                          {t('common.next')} <ChevronRight className="w-4 h-4 inline" />
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                      <div className="space-y-3">
                        <div className="relative aspect-[16/10] rounded-lg overflow-hidden border border-line bg-black">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={currentTat.imageUrl || '/images/ppdt/ppdt-01.svg'}
                            alt={`TAT Slide ${tatIdx + 1}`}
                            className="w-full h-full object-cover filter blur-[2px]"
                          />
                          <div className="absolute top-2.5 right-2.5 px-3 py-1 rounded bg-black/80 font-mono text-xs font-bold text-gold-400">
                            {tatPhase === 'VIEW'
                              ? `${t('psych.tat.observePrefix')} 00:${String(tatViewSec).padStart(2, '0')}`
                              : `${t('psych.tat.writePrefix')} ${Math.floor(tatWriteSec / 60)}:${String(tatWriteSec % 60).padStart(2, '0')}`}
                          </div>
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
                              {t('ppdt.wordsLabel')} {tatStory.split(/\s+/).filter(Boolean).length}
                            </span>
                          </div>
                          <textarea
                            rows={9}
                            value={tatStory}
                            onChange={(e) => setTatStory(e.target.value)}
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
                  </>
                ) : (
                  <p className="text-sm text-ink-muted">{t('common.loading')}</p>
                )}
              </div>
            )}

            {activeView === 'psych-srt' && (
              <div className="rounded-xl bg-surface border border-line p-6 space-y-5">
                <div className="border-b border-line pb-4">
                  <span className="text-xs font-mono font-bold text-accent-gold uppercase">
                    {t('psych.srt.meta', { count: srtList.length })}
                  </span>
                  <h3 className="text-xl font-bold text-ink mt-0.5">{t('psych.srt.title')}</h3>
                  <p className="text-xs text-ink-muted mt-1">{t('psych.srt.desc')}</p>
                </div>

                {psychLoading && srtList.length === 0 ? (
                  <p className="text-sm text-ink-muted py-6">{t('common.loading')}</p>
                ) : (
                  <div className="space-y-4">
                    {srtList.map((item, idx) => (
                      <div key={item.id} className="p-4 sm:p-5 rounded-xl bg-canvas border border-line space-y-3">
                        <div className="flex items-center justify-between text-xs font-mono">
                          <span className="text-accent-gold font-bold">
                            {t('psych.srt.situationNum', { num: idx + 1 })}
                          </span>
                          <span className="px-2 py-0.5 rounded bg-elevated border border-line text-ink-muted">
                            {item.category || 'CRISIS'}
                          </span>
                        </div>
                        <p className="text-sm font-semibold text-ink">{item.promptText}</p>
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
                              onClick={() => setSrtRevealed({ ...srtRevealed, [item.id]: !srtRevealed[item.id] })}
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
                    ))}
                  </div>
                )}
              </div>
            )}

            {activeView === 'psych-sct' && (
              <div className="rounded-xl bg-surface border border-line p-6 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
                  <div>
                    <span className="text-xs font-mono font-bold text-accent-gold uppercase">
                      {t('psych.sct.meta', { count: sctList.length })}
                    </span>
                    <h3 className="text-xl font-bold text-ink mt-0.5">{t('psych.sct.title')}</h3>
                    <p className="text-xs text-ink-muted mt-1">{t('psych.sct.desc')}</p>
                  </div>
                  <span className="text-xs font-mono text-accent-emerald font-semibold">
                    {t('psych.sct.completedCount', {
                      done: Object.values(sctAnswers).filter((v) => v.trim().length > 0).length,
                      total: sctList.length,
                    })}
                  </span>
                </div>

                {psychLoading && sctList.length === 0 ? (
                  <p className="text-sm text-ink-muted py-6">{t('common.loading')}</p>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {sctList.map((item, idx) => (
                      <div key={item.id} className="p-4 rounded-xl bg-canvas border border-line space-y-2.5">
                        <p className="text-xs font-semibold text-ink">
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
                )}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
