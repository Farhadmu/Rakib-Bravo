'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import {
  Clock,
  Lock,
  CheckCircle2,
  Flag,
  ChevronLeft,
  ChevronRight,
  Trophy,
  AlertCircle,
  LayoutGrid,
  List,
  Columns,
} from 'lucide-react';
import { useI18n } from '@/lib/i18n';

interface PracticeCenterProps {
  initialReviewAttemptId?: string | null;
  onClearInitialReview?: () => void;
  user?: any | null;
  onAttemptCompleted?: () => void;
  trackFilter?: 'ALL' | 'NON_VERBAL' | 'VERBAL';
  hideHeader?: boolean;
}

export const PracticeCenter: React.FC<PracticeCenterProps> = ({
  initialReviewAttemptId = null,
  onClearInitialReview,
  user = null,
  onAttemptCompleted,
  trackFilter = 'ALL',
  hideHeader = false,
}) => {
  const { t } = useI18n();

  const [stage, setStage] = useState<'LIST' | 'START' | 'EXAM' | 'RESULT' | 'REVIEW'>('LIST');
  const [viewMode, setViewMode] = useState<'grid' | 'list' | 'column'>('grid');
  const [loading, setLoading] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [hasIqAccess, setHasIqAccess] = useState(false);

  const [verbalRows, setVerbalRows] = useState<any[]>([]);
  const [nonVerbalRows, setNonVerbalRows] = useState<any[]>([]);
  const [modelRows, setModelRows] = useState<any[]>([]);

  const [selectedQuiz, setSelectedQuiz] = useState<any | null>(null);
  const [durationChoice, setDurationChoice] = useState<number>(20);
  const [startingExam, setStartingExam] = useState(false);

  const [guestMode, setGuestMode] = useState(false);
  const [attemptMeta, setAttemptMeta] = useState<any | null>(null);
  const [examQuestions, setExamQuestions] = useState<any[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(1200);
  const [submitModalOpen, setSubmitModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [doubtOpen, setDoubtOpen] = useState(false);
  const [doubtText, setDoubtText] = useState('');
  const [doubtSending, setDoubtSending] = useState(false);
  const [doubtFeedback, setDoubtFeedback] = useState('');

  const [resultData, setResultData] = useState<any | null>(null);
  const [meritData, setMeritData] = useState<any | null>(null);

  const [reviewMeta, setReviewMeta] = useState<any | null>(null);
  const [reviewItems, setReviewItems] = useState<any[]>([]);
  const [nvZoom, setNvZoom] = useState<{ active: boolean; x: number; y: number }>({
    active: false,
    x: 50,
    y: 50,
  });

  const fetchPractice = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/student/practice', { credentials: 'include' });
      const data = await res.json();
      if (data.success) {
        setVerbalRows(data.verbalRows || []);
        setNonVerbalRows(data.nonVerbalRows || []);
        setModelRows(data.modelRows || []);
        setIsAuthenticated(Boolean(data.isAuthenticated));
        setHasIqAccess(Boolean(data.hasIqAccess));
      }
    } catch (err) {
      console.error('Failed to load practice tests', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    try {
      const savedView = localStorage.getItem('bravo_practice_view') as any;
      if (savedView === 'grid' || savedView === 'list' || savedView === 'column') {
        setViewMode(savedView);
      }
    } catch {}
    fetchPractice();
  }, [fetchPractice]);

  const openReview = useCallback(async (attemptId: string) => {
    setLoading(true);
    try {
      const res = await fetch(`/api/student/attempts/${attemptId}/review`, { credentials: 'include' });
      const data = await res.json();
      if (data.success) {
        setReviewMeta(data.attempt);
        setReviewItems(data.review || []);
        setStage('REVIEW');
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (initialReviewAttemptId) {
      openReview(initialReviewAttemptId);
    }
  }, [initialReviewAttemptId, openReview]);

  const changeViewMode = (mode: 'grid' | 'list' | 'column') => {
    setViewMode(mode);
    try {
      localStorage.setItem('bravo_practice_view', mode);
    } catch {}
  };

  const loadResult = useCallback(
    async (attemptId: string) => {
      setLoading(true);
      try {
        const res = await fetch(`/api/student/attempts/${attemptId}/result`, { credentials: 'include' });
        const data = await res.json();
        if (data.success) {
          setResultData(data.result);
          setMeritData(data.merit);
          setStage('RESULT');
          fetchPractice();
          onAttemptCompleted?.();
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    },
    [fetchPractice, onAttemptCompleted]
  );

  const loadAttempt = async (attemptId: string) => {
    setStartingExam(true);
    try {
      const res = await fetch(`/api/student/attempts/${attemptId}`, { credentials: 'include' });
      const data = await res.json();
      if (data.success && (data.expired || data.submitted)) {
        await loadResult(attemptId);
        return;
      }
      if (data.success) {
        setGuestMode(false);
        setAttemptMeta(data.attempt);
        setExamQuestions(data.examQuestions || []);
        setSecondsLeft(data.attempt.secondsRemaining);
        setCurrentIdx(0);
        setDoubtOpen(false);
        setDoubtText('');
        setDoubtFeedback('');
        setStage('EXAM');
      }
    } catch {
      alert('Failed to load exam session.');
    } finally {
      setStartingExam(false);
    }
  };

  const handleSubmitExam = useCallback(async () => {
    if (submitting) return;
    setSubmitting(true);
    setSubmitModalOpen(false);

    if (guestMode) {
      const total = examQuestions.length;
      let correctCount = 0;
      let answeredCount = 0;
      const reviewList = examQuestions.map((q) => {
        const picked = q.pickedKey || null;
        if (picked) answeredCount++;
        const isCorrect = Boolean(picked && picked === q.correctAnswer);
        if (isCorrect) correctCount++;
        return {
          number: q.number,
          id: q.id,
          questionText: q.questionText,
          imageUrl: q.imageUrl,
          explanation: q.explanation,
          correctAnswer: q.correctAnswer,
          pickedKey: picked,
          options: q.options,
        };
      });
      const percent = total > 0 ? Math.round((correctCount / total) * 100) : 0;
      const totalSec = (attemptMeta?.durationMinutes || 20) * 60;
      const taken = Math.max(0, totalSec - secondsLeft);

      setResultData({
        attemptId: null,
        quizId: selectedQuiz?.id,
        quizTitle: attemptMeta?.quizTitle || selectedQuiz?.title,
        score: correctCount,
        total,
        percent,
        correctCount,
        incorrectCount: Math.max(0, answeredCount - correctCount),
        skippedCount: Math.max(0, total - answeredCount),
        answeredCount,
        timeTakenSec: taken,
        nextQuiz: null,
      });
      setMeritData(null);
      setReviewMeta({
        id: null,
        quizId: selectedQuiz?.id,
        quizTitle: attemptMeta?.quizTitle || selectedQuiz?.title,
        score: correctCount,
        total,
      });
      setReviewItems(reviewList);
      setSubmitting(false);
      setStage('RESULT');
      return;
    }

    if (!attemptMeta?.id) {
      setSubmitting(false);
      return;
    }

    try {
      const res = await fetch(`/api/student/attempts/${attemptMeta.id}/submit`, {
        method: 'POST',
        credentials: 'include',
      });
      const data = await res.json();
      if (data.success) {
        await loadResult(attemptMeta.id);
      }
    } catch {
      alert('Network error submitting exam. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }, [submitting, guestMode, examQuestions, attemptMeta, secondsLeft, selectedQuiz, loadResult]);

  useEffect(() => {
    if (stage !== 'EXAM') return;
    const timer = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          handleSubmitExam();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [stage, handleSubmitExam]);

  const handleOpenQuizStart = (row: any) => {
    setSelectedQuiz(row);
    const defaultMins = row?.quizType === 'IQ_NONVERBAL' ? 20 : 15;
    setDurationChoice(defaultMins);
    setStage('START');
  };

  const handleBeginSitting = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedQuiz) return;
    setStartingExam(true);

    try {
      const res = await fetch(`/api/student/quizzes/${selectedQuiz.id}/start`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ duration: durationChoice }),
      });
      const data = await res.json();
      if (!data.success) {
        alert(data.error || 'Could not start test.');
        setStartingExam(false);
        return;
      }

      if (data.guestMode) {
        const qs = (data.questions || []).map((q: any, idx: number) => ({
          number: idx + 1,
          id: q.id,
          questionText: q.questionText,
          imageUrl: q.imageUrl,
          explanation: q.explanation,
          correctAnswer: q.correctAnswer,
          options: q.options,
          pickedKey: null,
          flagged: false,
          doubts: [],
        }));
        setGuestMode(true);
        setAttemptMeta({
          id: null,
          quizTitle: data.quiz.name,
          durationMinutes: data.durationMinutes,
          totalQuestions: qs.length,
        });
        setExamQuestions(qs);
        setSecondsLeft(data.durationMinutes * 60);
        setCurrentIdx(0);
        setStartingExam(false);
        setStage('EXAM');
        return;
      }

      await loadAttempt(data.attemptId);
    } catch {
      alert('Failed to start test.');
      setStartingExam(false);
    }
  };

  const handleSelectOption = async (optKey: string) => {
    const q = examQuestions[currentIdx];
    if (!q) return;

    setExamQuestions((prev) =>
      prev.map((item, idx) => (idx === currentIdx ? { ...item, pickedKey: optKey } : item))
    );

    if (!guestMode && attemptMeta?.id) {
      try {
        const res = await fetch(`/api/student/attempts/${attemptMeta.id}/answer`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({
            questionId: q.id,
            chosenAnswer: optKey,
            isFlagged: q.flagged,
          }),
        });
        if (res.status === 409) handleSubmitExam();
      } catch {}
    }
  };

  const handleToggleFlag = async () => {
    const q = examQuestions[currentIdx];
    if (!q) return;
    const nextFlagged = !q.flagged;

    setExamQuestions((prev) =>
      prev.map((item, idx) => (idx === currentIdx ? { ...item, flagged: nextFlagged } : item))
    );

    if (!guestMode && attemptMeta?.id) {
      try {
        await fetch(`/api/student/attempts/${attemptMeta.id}/answer`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({
            questionId: q.id,
            chosenAnswer: q.pickedKey || null,
            isFlagged: nextFlagged,
          }),
        });
      } catch {}
    }
  };

  const handleSendDoubt = async () => {
    const q = examQuestions[currentIdx];
    const msg = doubtText.trim();
    if (!q || !msg || guestMode || !attemptMeta?.id) return;

    setDoubtSending(true);
    setDoubtFeedback('');
    try {
      const res = await fetch(`/api/student/attempts/${attemptMeta.id}/doubt`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ questionId: q.id, message: msg }),
      });
      const data = await res.json();
      if (data.success) {
        setExamQuestions((prev) =>
          prev.map((item, idx) =>
            idx === currentIdx ? { ...item, doubts: [...(item.doubts || []), data.doubt] } : item
          )
        );
        setDoubtText('');
        setDoubtOpen(false);
        setDoubtFeedback('Reported — admins will reply and notify you.');
      } else {
        setDoubtFeedback('Could not send doubt. Please try again.');
      }
    } catch {
      setDoubtFeedback('Network error sending doubt.');
    } finally {
      setDoubtSending(false);
    }
  };

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  if (loading) {
    return (
      <div className="py-16 flex flex-col items-center justify-center text-ink-muted space-y-3">
        <div className="w-8 h-8 border-2 border-accent-gold border-t-transparent rounded-full animate-spin" />
        <span className="text-sm font-medium">{t('common.loading')}</span>
      </div>
    );
  }

  const iqAllowed = Boolean(hasIqAccess || (user && (user.role === 'ADMIN' || user.iqAccess)));

  if (!iqAllowed) {
    const whatsappNum = process.env.NEXT_PUBLIC_WHATSAPP || '8801979486096';
    const waText = user
      ? `Assalamu Alaikum Bravo Academy Admin, I registered with ${user.email} (${user.phone || 'no phone'}). Please approve my ISSB IQ Course access.`
      : 'Assalamu Alaikum Bravo Academy Admin, I need access to the ISSB IQ Course.';
    const waUrl = `https://wa.me/${whatsappNum}?text=${encodeURIComponent(waText)}`;

    return (
      <div className="rounded-xl bg-surface border border-line-strong p-6 sm:p-10 text-center space-y-5 shadow-sm max-w-2xl mx-auto">
        <div className="w-14 h-14 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-accent-gold flex items-center justify-center mx-auto">
          <Lock className="w-7 h-7" />
        </div>
        <div className="space-y-2">
          <h3 className="text-xl sm:text-2xl font-black text-ink font-military">
            {isAuthenticated || user ? t('issbAccess.lockedTitle') : t('issbAccess.signInTitle')}
          </h3>
          <p className="text-sm text-ink-secondary max-w-lg mx-auto leading-relaxed">
            {isAuthenticated || user ? t('issbAccess.lockedSub') : t('issbAccess.signInSub')}
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-3">
          {!(isAuthenticated || user) ? (
            <Link
              href="/login"
              className="px-5 py-2.5 rounded-lg bg-forest hover:opacity-95 text-white text-xs font-bold uppercase tracking-wider transition"
            >
              {t('issbAccess.signInBtn')}
            </Link>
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
  }

  /* ========================================================
     VIEW 1: QUIZ START SCREEN
     ======================================================== */
  if (stage === 'START' && selectedQuiz) {
    return (
      <div className="max-w-xl mx-auto py-8 px-4">
        <div className="bg-surface border border-line-strong rounded-xl p-6 sm:p-8 shadow-sm space-y-6 text-center">
          <div className="space-y-2">
            <span className="text-xs font-mono font-bold uppercase tracking-wider text-accent-gold">
              {t('iq.selectDuration')}
            </span>
            <h2 className="text-2xl sm:text-3xl font-black text-ink font-military">{selectedQuiz.title}</h2>
            <p className="text-sm text-ink-muted">
              {selectedQuiz.questionCount} {t('common.questions')}
              {selectedQuiz.isFree && (
                <span className="ml-2 text-accent-emerald font-semibold">★ {t('common.free')}</span>
              )}
            </p>
          </div>

          {selectedQuiz.isFree && !isAuthenticated && (
            <div className="p-3.5 rounded-lg bg-elevated border border-line text-xs text-ink-secondary">
              {t('iq.guestNotice')}
            </div>
          )}

          <form onSubmit={handleBeginSitting} className="space-y-6">
            <div className="grid grid-cols-2 gap-3 max-w-xs mx-auto">
              {(selectedQuiz.quizType === 'IQ_NONVERBAL' ? [20, 25] : [15, 22]).map((mins) => (
                <button
                  key={mins}
                  type="button"
                  onClick={() => setDurationChoice(mins)}
                  className={`p-4 rounded-xl border text-center transition ${
                    durationChoice === mins
                      ? 'bg-forest text-white border-forest shadow-sm'
                      : 'bg-canvas border-line text-ink-muted hover:text-ink hover:border-line-strong'
                  }`}
                >
                  <div className="text-2xl font-bold">{mins}</div>
                  <div className="text-xs opacity-80 mt-0.5">{t('common.minutes')}</div>
                </button>
              ))}
            </div>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
              <button
                type="submit"
                disabled={startingExam}
                className="w-full sm:w-auto px-8 py-3 rounded-lg bg-forest hover:opacity-95 text-white font-bold text-sm transition disabled:opacity-50"
              >
                {startingExam ? t('iq.starting') : t('iq.startNow')}
              </button>
              <button
                type="button"
                onClick={() => setStage('LIST')}
                className="w-full sm:w-auto px-6 py-3 rounded-lg border border-line text-ink-secondary hover:text-ink text-sm font-medium"
              >
                {t('iq.backToSets')}
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  /* ========================================================
     VIEW 2: LIVE TIMED EXAM VIEW
     ======================================================== */
  if (stage === 'EXAM' && examQuestions.length > 0) {
    const currentQ = examQuestions[currentIdx];
    const answeredCount = examQuestions.filter((q) => Boolean(q.pickedKey)).length;
    const leftCount = examQuestions.length - answeredCount;
    const progressPercent = Math.round((answeredCount / examQuestions.length) * 100);
    const isDanger = secondsLeft <= 120;

    return (
      <div className="max-w-7xl mx-auto py-0.5 px-1 sm:px-2">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-start">
          {/* LEFT 9 COLS: COMPACT NAVIGATOR + SINGLE-SCREEN QUESTION WORKSPACE */}
          <div className="lg:col-span-9 space-y-2.5 order-2 lg:order-1">
            {/* 1. Ultra-Compact Question Navigator (2 rows for 50 Qs on desktop) */}
            <div className="bg-surface border border-line rounded-xl px-3 py-2 space-y-1.5 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-ink uppercase tracking-wider font-mono text-[11px]">
                    {t('iq.navigator')}
                  </span>
                  <span className="px-1.5 py-0.5 rounded bg-elevated border border-line text-accent-emerald font-semibold text-[10px]">
                    {answeredCount}/{examQuestions.length} {t('iq.answered')}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-2.5 text-ink-muted text-[10px]">
                  <span className="flex items-center gap-1">
                    <span className="w-2 h-2 rounded bg-forest" />
                    {t('iq.answered')}
                  </span>
                  <span className="flex items-center gap-1">
                    <span className="w-2 h-2 rounded bg-canvas border border-line" />
                    {t('iq.unanswered')}
                  </span>
                  <span className="flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full bg-accent-crimson" />
                    {t('iq.flagged')}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-10 sm:grid-cols-[repeat(17,minmax(0,1fr))] lg:grid-cols-[repeat(25,minmax(0,1fr))] gap-1">
                {examQuestions.map((q, idx) => {
                  const isCurrent = idx === currentIdx;
                  const isAnswered = Boolean(q.pickedKey);
                  return (
                    <button
                      key={q.id}
                      type="button"
                      onClick={() => {
                        setCurrentIdx(idx);
                        setDoubtOpen(false);
                      }}
                      className={`relative h-5.5 sm:h-6 rounded text-[10px] font-semibold transition ${
                        isCurrent
                          ? 'ring-2 ring-accent-gold bg-elevated text-ink font-bold'
                          : isAnswered
                          ? 'bg-forest text-white'
                          : 'bg-canvas border border-line text-ink-muted hover:border-line-strong'
                      }`}
                    >
                      {q.number}
                      {q.flagged && (
                        <span className="absolute -top-0.5 -right-0.5 w-1.5 h-1.5 rounded-full bg-accent-crimson" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 2. Active Question Card (Fits in 1 Screen — Side-by-side when diagram image exists) */}
            <div className="bg-surface border border-line rounded-xl p-3 sm:p-4 space-y-2.5 shadow-sm">
              <div className="flex items-center justify-between border-b border-line pb-2">
                <span className="text-xs sm:text-sm font-bold text-ink">
                  {t('iq.questionOf', { current: currentQ.number, total: examQuestions.length })}
                </span>
                <div className="flex items-center gap-2">
                  {!guestMode && (
                    <button
                      type="button"
                      onClick={() => {
                        setDoubtOpen(!doubtOpen);
                        setDoubtFeedback('');
                      }}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-medium border border-line bg-canvas text-ink-muted hover:text-accent-gold transition-colors"
                    >
                      <AlertCircle className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">{t('iq.reportProblem')}</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleToggleFlag}
                    className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-medium border transition ${
                      currentQ.flagged
                        ? 'bg-accent-gold/15 border-accent-gold text-accent-gold'
                        : 'bg-elevated border-line text-ink-muted hover:text-ink'
                    }`}
                  >
                    <Flag className="w-3.5 h-3.5" />
                    <span>{currentQ.flagged ? t('iq.flagged') : t('iq.flag')}</span>
                  </button>
                </div>
              </div>

              {currentQ.imageUrl ? (
                <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-stretch">
                  {/* Left: Diagram fitted cleanly within single screen */}
                  <div className="md:col-span-7 flex flex-col gap-1.5">
                    <p className="text-xs font-medium text-ink-secondary leading-snug">
                      {currentQ.questionText}
                    </p>
                    <div
                      onMouseEnter={() => setNvZoom((z) => ({ ...z, active: true }))}
                      onMouseLeave={() => setNvZoom({ active: false, x: 50, y: 50 })}
                      onMouseMove={(e) => {
                        const rect = e.currentTarget.getBoundingClientRect();
                        const x = Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100));
                        const y = Math.max(0, Math.min(100, ((e.clientY - rect.top) / rect.height) * 100));
                        setNvZoom({ active: true, x, y });
                      }}
                      className="group relative flex-1 flex items-center justify-center bg-white rounded-lg border border-line-strong p-1.5 min-h-[200px] overflow-hidden cursor-zoom-in"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={currentQ.imageUrl}
                        alt="Question diagram"
                        style={{
                          transformOrigin: `${nvZoom.x}% ${nvZoom.y}%`,
                          transform: nvZoom.active ? 'scale(1.42)' : 'scale(1)',
                        }}
                        className="max-h-[42vh] md:max-h-[50vh] w-full object-contain transition-transform duration-200 ease-out will-change-transform"
                      />
                      <span className="pointer-events-none absolute bottom-1.5 right-2 px-2 py-0.5 rounded bg-black/65 text-white text-[9px] font-mono tracking-wider opacity-75 group-hover:opacity-0 transition-opacity">
                        Hover to zoom
                      </span>
                    </div>
                  </div>

                  {/* Right: Options + Prev/Next right beside image (zero scroll to tick!) */}
                  <div className="md:col-span-5 flex flex-col justify-between gap-2.5">
                    <div className="space-y-1.5">
                      <span className="text-[10px] font-mono uppercase tracking-widest text-ink-muted block">
                        Select Answer Pattern
                      </span>
                      <div className="grid grid-cols-2 md:grid-cols-1 gap-1.5">
                        {(currentQ.options || []).map((opt: any) => {
                          const isSelected = currentQ.pickedKey === opt.key;
                          return (
                            <button
                              key={opt.key}
                              type="button"
                              onClick={() => handleSelectOption(opt.key)}
                              className={`w-full px-2.5 py-2 rounded-lg border text-left flex items-center gap-2.5 transition ${
                                isSelected
                                  ? 'bg-forest text-white border-forest shadow-sm'
                                  : 'bg-canvas border-line text-ink hover:border-line-strong hover:bg-elevated/60'
                              }`}
                            >
                              <span
                                className={`w-6 h-6 min-w-[24px] min-h-[24px] rounded-md flex items-center justify-center text-xs font-bold shrink-0 ${
                                  isSelected
                                    ? 'bg-gold-400 text-navy-950'
                                    : 'bg-elevated text-ink-secondary border border-line'
                                }`}
                              >
                                {opt.key}
                              </span>
                              <span className="text-xs font-medium leading-tight truncate">{opt.text}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Prev / Next Controls inside right panel for immediate zero-scroll clicking */}
                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-line">
                      <button
                        type="button"
                        disabled={currentIdx === 0}
                        onClick={() => {
                          setCurrentIdx((i) => Math.max(0, i - 1));
                          setDoubtOpen(false);
                        }}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-line text-xs font-semibold text-ink-secondary hover:text-ink disabled:opacity-40"
                      >
                        <ChevronLeft className="w-3.5 h-3.5" />
                        <span>{t('common.previous')}</span>
                      </button>

                      {currentIdx < examQuestions.length - 1 ? (
                        <button
                          type="button"
                          onClick={() => {
                            setCurrentIdx((i) => Math.min(examQuestions.length - 1, i + 1));
                            setDoubtOpen(false);
                          }}
                          className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-lg bg-forest text-white text-xs font-semibold"
                        >
                          <span>{t('common.next')}</span>
                          <ChevronRight className="w-3.5 h-3.5" />
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setSubmitModalOpen(true)}
                          className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-lg bg-forest text-white font-bold text-xs uppercase"
                        >
                          <span>{t('iq.finishSubmit')}</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ) : (
                <>
                  <p className="text-sm sm:text-base font-medium text-ink leading-snug">
                    {currentQ.questionText}
                  </p>

                  {/* Compact 2x2 Options Grid so everything stays visible without scrolling */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {(currentQ.options || []).map((opt: any) => {
                      const isSelected = currentQ.pickedKey === opt.key;
                      return (
                        <button
                          key={opt.key}
                          type="button"
                          onClick={() => handleSelectOption(opt.key)}
                          className={`w-full p-2.5 rounded-lg border text-left flex items-center gap-3 transition ${
                            isSelected
                              ? 'bg-forest text-white border-forest shadow-sm'
                              : 'bg-canvas border-line text-ink hover:border-line-strong hover:bg-elevated/60'
                          }`}
                        >
                          <span
                            className={`w-6.5 h-6.5 min-w-[26px] min-h-[26px] rounded-md flex items-center justify-center text-xs font-bold shrink-0 ${
                              isSelected
                                ? 'bg-gold-400 text-navy-950'
                                : 'bg-elevated text-ink-secondary border border-line'
                            }`}
                          >
                            {opt.key}
                          </span>
                          <span className="text-xs sm:text-sm leading-snug">{opt.text}</span>
                        </button>
                      );
                    })}
                  </div>
                </>
              )}

              {/* Collapsible Doubt Box */}
              {!guestMode && (doubtOpen || doubtFeedback || (currentQ.doubts && currentQ.doubts.length > 0)) && (
                <div className="pt-2 border-t border-line space-y-2">
                  {doubtFeedback && <p className="text-xs text-accent-emerald">{doubtFeedback}</p>}

                  {doubtOpen && (
                    <div className="p-2.5 rounded-lg bg-elevated border border-line space-y-2">
                      <textarea
                        rows={2}
                        value={doubtText}
                        onChange={(e) => setDoubtText(e.target.value)}
                        placeholder="Describe what looks wrong..."
                        className="w-full p-2 rounded-lg bg-surface border border-line text-xs text-ink focus:border-line-strong focus:outline-none"
                      />
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setDoubtOpen(false)}
                          className="px-3 py-1 rounded-lg border border-line text-xs text-ink-secondary"
                        >
                          {t('common.cancel')}
                        </button>
                        <button
                          type="button"
                          disabled={doubtSending || !doubtText.trim()}
                          onClick={handleSendDoubt}
                          className="px-3 py-1 rounded-lg bg-forest text-white font-bold text-xs disabled:opacity-50"
                        >
                          {doubtSending ? '...' : t('common.submit')}
                        </button>
                      </div>
                    </div>
                  )}

                  {currentQ.doubts && currentQ.doubts.length > 0 && (
                    <div className="space-y-1.5">
                      {currentQ.doubts.map((d: any) => (
                        <div key={d.id} className="p-2 rounded-lg bg-elevated border border-line text-xs space-y-0.5">
                          <p className="text-ink-secondary">
                            <strong className="text-ink">You:</strong> {d.message}
                          </p>
                          {d.adminReply ? (
                            <p className="text-accent-emerald">
                              <strong>Mentor:</strong> {d.adminReply}
                            </p>
                          ) : (
                            <p className="text-ink-muted italic">Waiting for reply...</p>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Prev / Next Controls (for text-only questions) */}
              {!currentQ.imageUrl && (
                <div className="flex items-center justify-between pt-2 border-t border-line">
                  <button
                    type="button"
                    disabled={currentIdx === 0}
                    onClick={() => {
                      setCurrentIdx((i) => Math.max(0, i - 1));
                      setDoubtOpen(false);
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-line text-xs font-semibold text-ink-secondary hover:text-ink disabled:opacity-40"
                  >
                    <ChevronLeft className="w-4 h-4" />
                    <span>{t('common.previous')}</span>
                  </button>

                  {currentIdx < examQuestions.length - 1 ? (
                    <button
                      type="button"
                      onClick={() => {
                        setCurrentIdx((i) => Math.min(examQuestions.length - 1, i + 1));
                        setDoubtOpen(false);
                      }}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-forest text-white text-xs font-semibold"
                    >
                      <span>{t('common.next')}</span>
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setSubmitModalOpen(true)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-forest text-white font-bold text-xs uppercase"
                    >
                      <span>{t('iq.finishSubmit')}</span>
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* RIGHT 3 COLS: STICKY COUNTDOWN PANEL (STAYS STILL WHEN SCROLLING) */}
          <aside className="lg:col-span-3 order-1 lg:order-2 sticky top-4 lg:top-6 self-start z-30">
            <div className="bg-surface/95 backdrop-blur-md border border-line-strong rounded-xl p-3.5 sm:p-4 shadow-md space-y-3">
              <div className="flex lg:flex-col items-center lg:items-stretch justify-between gap-3">
                <div className="space-y-0.5 min-w-0">
                  <span className="text-[10px] font-mono uppercase tracking-widest text-ink-muted block">
                    {t('iq.timeLeft')}
                  </span>
                  <div
                    className={`px-3 py-2 rounded-lg border font-mono text-2xl sm:text-3xl font-black flex items-center justify-center gap-2 ${
                      isDanger
                        ? 'bg-accent-crimson/15 border-accent-crimson text-accent-crimson animate-pulse'
                        : 'bg-elevated border-line text-accent-gold'
                    }`}
                  >
                    <Clock className="w-5 h-5 shrink-0" />
                    <span>{formatTimer(secondsLeft)}</span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setSubmitModalOpen(true)}
                  className="px-4 py-2.5 rounded-lg bg-forest hover:opacity-95 text-white font-bold text-xs uppercase tracking-wider shrink-0 lg:w-full"
                >
                  {t('iq.finishSubmit')}
                </button>
              </div>

              <div className="hidden lg:block space-y-2 pt-2 border-t border-line text-xs">
                <div>
                  <span className="text-ink-muted block text-[11px]">Set</span>
                  <span className="font-bold text-ink line-clamp-1">{attemptMeta?.quizTitle}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-ink-muted">{t('iq.candidate')}</span>
                  <span className="font-semibold text-ink-secondary truncate max-w-[120px]">
                    {user?.name || 'Guest'}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-ink-muted">{t('iq.answered')}</span>
                  <span className="font-bold text-accent-emerald">
                    {answeredCount} / {examQuestions.length}
                  </span>
                </div>
                <div className="w-full h-1.5 rounded-full bg-elevated overflow-hidden">
                  <div
                    className="h-full bg-accent-emerald transition-all duration-300"
                    style={{ width: `${progressPercent}%` }}
                  />
                </div>
              </div>
            </div>
          </aside>
        </div>

        {/* Submit Confirmation Modal */}
        {submitModalOpen && (
          <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
            <div className="bg-surface border border-line-strong rounded-xl max-w-md w-full p-6 space-y-4 text-center shadow-2xl">
              <h3 className="text-lg font-bold text-ink">{t('iq.submitModalTitle')}</h3>
              <p className="text-sm text-ink-secondary">
                {t('iq.submitModalDesc', { answered: answeredCount, left: leftCount })}
              </p>
              <p className="text-xs text-ink-muted">{t('iq.submitModalWarn')}</p>
              <div className="flex items-center justify-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setSubmitModalOpen(false)}
                  className="px-4 py-2 rounded-lg border border-line text-xs font-semibold text-ink-secondary hover:text-ink"
                >
                  {t('iq.keepGoing')}
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleSubmitExam}
                  className="px-5 py-2 rounded-lg bg-forest text-white font-bold text-xs uppercase"
                >
                  {submitting ? t('iq.submitting') : t('iq.submitConfirm')}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  /* ========================================================
     VIEW 3: RESULT & MERIT LIST SCREEN
     ======================================================== */
  if (stage === 'RESULT' && resultData) {
    const mins = Math.floor((resultData.timeTakenSec || 0) / 60);
    const secs = (resultData.timeTakenSec || 0) % 60;

    return (
      <div className="max-w-3xl mx-auto py-4 px-2 space-y-6">
        <div className="bg-surface border border-line-strong rounded-xl p-6 sm:p-8 text-center space-y-6 shadow-sm">
          <div>
            <span className="text-xs font-mono font-bold uppercase text-accent-gold">
              {t('iq.resultTitle')}
            </span>
            <h2 className="text-2xl font-black text-ink font-military mt-1">{resultData.quizTitle}</h2>
          </div>

          <div className="text-4xl sm:text-5xl font-black text-accent-gold font-military">
            {resultData.score} / {resultData.total}
          </div>

          <div className="w-full max-w-md mx-auto h-3 bg-elevated rounded-full overflow-hidden border border-line">
            <div
              className="h-full bg-accent-emerald transition-all duration-500"
              style={{ width: `${resultData.percent}%` }}
            />
          </div>
          <p className="text-sm font-semibold text-ink">
            {t('iq.correctPercent', { percent: resultData.percent })}
          </p>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
            <div className="p-3.5 rounded-lg bg-elevated border border-line">
              <div className="text-xl font-bold text-accent-emerald">{resultData.correctCount}</div>
              <div className="text-xs text-ink-muted">{t('iq.correct')}</div>
            </div>
            <div className="p-3.5 rounded-lg bg-elevated border border-line">
              <div className="text-xl font-bold text-accent-crimson">{resultData.incorrectCount}</div>
              <div className="text-xs text-ink-muted">{t('iq.incorrect')}</div>
            </div>
            <div className="p-3.5 rounded-lg bg-elevated border border-line">
              <div className="text-xl font-bold text-accent-gold">{resultData.skippedCount}</div>
              <div className="text-xs text-ink-muted">{t('iq.skipped')}</div>
            </div>
            <div className="p-3.5 rounded-lg bg-elevated border border-line">
              <div className="text-xl font-bold text-ink">
                {mins}:{String(secs).padStart(2, '0')}
              </div>
              <div className="text-xs text-ink-muted">{t('iq.timeTaken')}</div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => {
                if (resultData.attemptId) openReview(resultData.attemptId);
                else setStage('REVIEW');
              }}
              className="px-5 py-2.5 rounded-lg bg-forest text-white font-bold text-xs uppercase"
            >
              {t('iq.answersExplanations')}
            </button>
            <button
              type="button"
              onClick={() => {
                const match = [...verbalRows, ...nonVerbalRows, ...modelRows].find(
                  (r) => r.id === resultData.quizId
                );
                if (match) handleOpenQuizStart(match);
                else setStage('LIST');
              }}
              className="px-5 py-2.5 rounded-lg bg-elevated border border-line text-ink font-semibold text-xs uppercase"
            >
              {t('iq.tryAgain')}
            </button>
            <button
              type="button"
              onClick={() => setStage('LIST')}
              className="px-5 py-2.5 rounded-lg border border-line text-ink-secondary hover:text-ink text-xs font-semibold uppercase"
            >
              {t('iq.allTests')}
            </button>
          </div>
        </div>

        {meritData && meritData.players > 0 && (
          <div className="bg-surface border border-line rounded-xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Trophy className="w-5 h-5 text-accent-gold" />
                <h3 className="text-lg font-bold text-ink">{t('iq.meritList')}</h3>
              </div>
              <span className="text-xs text-ink-muted">
                {t('iq.studentsRanked', { count: meritData.players })}
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="text-xs text-ink-muted border-b border-line">
                  <tr>
                    <th className="py-2 pr-4">{t('iq.rank')}</th>
                    <th className="py-2 pr-4">{t('iq.candidate')}</th>
                    <th className="py-2 text-right">{t('iq.score')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {meritData.top.map((row: any, i: number) => (
                    <tr key={i} className={row.isMe ? 'bg-forest-soft text-ink font-semibold' : 'text-ink-secondary'}>
                      <td className="py-2.5 pr-4">{row.rank}</td>
                      <td className="py-2.5 pr-4">
                        {row.name}
                        {row.isMe && (
                          <span className="ml-2 text-[10px] px-2 py-0.5 rounded bg-forest text-white">
                            {t('iq.you')}
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 text-right font-mono">
                        {row.score}/{row.total}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    );
  }

  /* ========================================================
     VIEW 4: ANSWER REVIEW SCREEN
     ======================================================== */
  if (stage === 'REVIEW') {
    return (
      <div className="max-w-4xl mx-auto py-2 px-1 sm:px-3 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 bg-surface border border-line rounded-xl p-5">
          <div>
            <h2 className="text-xl font-bold text-ink">
              {t('iq.reviewTitle', { title: reviewMeta?.quizTitle || '' })}
            </h2>
            <p className="text-xs text-ink-muted mt-0.5">
              {t('iq.score')}: <strong className="text-accent-gold">{reviewMeta?.score} / {reviewMeta?.total}</strong>
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              onClearInitialReview?.();
              setStage('LIST');
            }}
            className="px-4 py-2 rounded-lg border border-line text-xs font-semibold text-ink-secondary hover:text-ink"
          >
            {t('iq.backToSets')}
          </button>
        </div>

        <div className="space-y-4">
          {reviewItems.map((item) => (
            <div key={item.id} className="bg-surface border border-line rounded-xl p-5 space-y-3">
              <div className="flex items-start justify-between gap-3">
                <p className="text-sm font-semibold text-ink">
                  <span className="text-accent-gold mr-1.5">{item.number}.</span>
                  {item.questionText}
                </p>
                {!item.pickedKey && (
                  <span className="text-[10px] px-2 py-0.5 rounded bg-elevated text-ink-muted shrink-0">
                    {t('iq.notAnswered')}
                  </span>
                )}
              </div>

              {item.imageUrl && (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={item.imageUrl}
                  alt={`Question ${item.number} diagram`}
                  className="max-h-[380px] w-full max-w-lg rounded-lg border border-line-strong object-contain bg-white p-1.5"
                />
              )}

              <div className="space-y-2">
                {(item.options || []).map((opt: any) => {
                  const isCorrect = opt.key === item.correctAnswer;
                  const isPicked = opt.key === item.pickedKey;
                  return (
                    <div
                      key={opt.key}
                      className={`p-3 rounded-lg border text-xs flex items-center justify-between gap-2 ${
                        isCorrect
                          ? 'bg-forest-soft border-accent-emerald text-ink'
                          : isPicked
                          ? 'bg-accent-crimson/10 border-accent-crimson text-accent-crimson'
                          : 'bg-canvas border-line text-ink-secondary'
                      }`}
                    >
                      <span>
                        <strong className="mr-2">{opt.key}.</strong>
                        {opt.text}
                      </span>
                      {isCorrect && isPicked && (
                        <span className="font-semibold text-accent-emerald shrink-0">{t('iq.yourCorrect')}</span>
                      )}
                      {isCorrect && !isPicked && (
                        <span className="font-semibold text-accent-emerald shrink-0">{t('iq.correctAnswer')}</span>
                      )}
                      {!isCorrect && isPicked && (
                        <span className="font-semibold text-accent-crimson shrink-0">{t('iq.yourWrong')}</span>
                      )}
                    </div>
                  );
                })}
              </div>

              {item.explanation && (
                <div className="p-3 rounded-lg bg-elevated border border-line text-xs text-ink-secondary">
                  <strong className="text-accent-gold">{t('iq.explanation')} </strong>
                  {item.explanation}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    );
  }

  const renderCardList = (items: any[]) => (
    <div
      className={
        viewMode === 'grid'
          ? 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4'
          : viewMode === 'column'
          ? 'grid grid-cols-1 md:grid-cols-2 gap-4'
          : 'space-y-3'
      }
    >
      {items.map((row) => (
        <div
          key={row.id}
          className={`rounded-xl p-5 border transition flex ${
            viewMode === 'list'
              ? 'flex-col sm:flex-row sm:items-center justify-between gap-4'
              : 'flex-col justify-between gap-4'
          } ${
            !row.isUnlocked
              ? 'bg-surface/60 border-line opacity-80'
              : row.isCompleted
              ? 'bg-surface border-accent-emerald/50'
              : 'bg-surface border-line hover:border-line-strong'
          }`}
        >
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="w-7 h-7 rounded-lg bg-elevated border border-line text-ink text-xs font-bold flex items-center justify-center">
                {row.step}
              </span>
              {row.isFree && (
                <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-elevated border border-line text-accent-gold">
                  ★ {t('iq.freeBadge')}
                </span>
              )}
              {row.isRestricted && (
                <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-elevated text-ink-muted">
                  {t('iq.membersBadge')}
                </span>
              )}
              {!row.isUnlocked ? (
                <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-elevated text-ink-muted flex items-center gap-1">
                  <Lock className="w-3 h-3" /> {t('iq.lockedBadge')}
                </span>
              ) : row.isCompleted ? (
                <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-forest-soft text-accent-emerald flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3" /> {t('iq.completedBadge')}
                </span>
              ) : null}
            </div>

            <div>
              <h4 className="text-base font-bold text-ink">{row.title}</h4>
              {row.description && (
                <p className="text-xs text-ink-muted mt-1 line-clamp-2">{row.description}</p>
              )}
            </div>

            <div className="text-xs text-ink-muted flex flex-wrap items-center gap-2.5">
              <span>
                {row.questionCount} {t('common.questions')}
              </span>
              <span>·</span>
              <span>
                {row.quizType === 'IQ_NONVERBAL' ? '20 / 25' : '15 / 22'} {t('common.minutes')}
              </span>
              {row.isCompleted && (
                <>
                  <span>·</span>
                  <span className="text-accent-emerald font-semibold">
                    {t('iq.bestScore', { score: row.bestScore, total: row.bestTotal })}
                  </span>
                </>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {!row.isUnlocked ? (
              <div className="text-xs text-ink-muted flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5" />
                <span>
                  {row.lockReason === 'FINISH_LEVEL_1'
                    ? t('iq.finishLevel1Hint', {
                        done: row.level1Done ?? 0,
                        total: row.level1Total ?? 10,
                      })
                    : row.isRestricted
                    ? t('iq.enrolledOnlyHint')
                    : t('iq.finishPrevHint')}
                </span>
              </div>
            ) : !row.isFree && !isAuthenticated ? (
              <Link
                href="/login"
                className="px-4 py-2 rounded-lg bg-forest text-white text-xs font-bold"
              >
                {t('iq.loginToStart')}
              </Link>
            ) : row.isCompleted ? (
              <>
                <button
                  type="button"
                  onClick={() => handleOpenQuizStart(row)}
                  className="px-4 py-2 rounded-lg bg-forest text-white text-xs font-bold"
                >
                  {t('iq.retake')}
                </button>
                {row.lastAttemptId && (
                  <button
                    type="button"
                    onClick={() => openReview(row.lastAttemptId)}
                    className="px-4 py-2 rounded-lg border border-line hover:border-line-strong text-ink-secondary hover:text-ink text-xs font-semibold"
                  >
                    {t('iq.review')}
                  </button>
                )}
              </>
            ) : (
              <button
                type="button"
                onClick={() => handleOpenQuizStart(row)}
                className="px-5 py-2 rounded-lg bg-forest hover:opacity-95 text-white text-xs font-bold"
              >
                {row.isFree ? t('iq.startFree') : t('iq.start')}
              </button>
            )}
          </div>
        </div>
      ))}
    </div>
  );

  /* ========================================================
     VIEW 0: PRACTICE PROGRESSION LIST
     ======================================================== */
  const renderTrack = (title: string, rows: any[]) => {
    if (!rows || rows.length === 0) return null;

    const level1Rows = rows.filter((r) => (r.level || 1) === 1);
    const level2Rows = rows.filter((r) => (r.level || 1) === 2);
    const hasLevels = level2Rows.length > 0;

    if (!hasLevels) {
      return (
        <div className="space-y-4">
          <h3 className="text-lg font-bold text-ink border-b border-line pb-2">{title}</h3>
          {renderCardList(rows)}
        </div>
      );
    }

    const l1Done = level1Rows.filter((r) => r.isCompleted).length;
    const l1Total = level1Rows.length;
    const level2Unlocked = level2Rows.some((r) => r.isUnlocked);
    const l1Pct = l1Total > 0 ? Math.round((l1Done / l1Total) * 100) : 0;

    return (
      <div className="space-y-8">
        {/* Level 1 Section */}
        <section className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-line pb-3">
            <div>
              <div className="text-[11px] font-mono font-bold uppercase tracking-widest text-accent-emerald">
                LEVEL 01 · FOUNDATION
              </div>
              <h3 className="text-lg sm:text-xl font-bold text-ink mt-0.5">{t('iq.level1Title')}</h3>
              <p className="text-xs text-ink-muted mt-0.5">{t('iq.level1Subtitle')}</p>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              <div className="text-right">
                <div className="text-xs font-semibold text-ink">
                  {t('iq.levelProgress', { done: l1Done, total: l1Total })}
                </div>
                <div className="w-36 h-1.5 rounded-full bg-elevated overflow-hidden mt-1 border border-line">
                  <div
                    className="h-full bg-accent-emerald transition-all duration-300"
                    style={{ width: `${l1Pct}%` }}
                  />
                </div>
              </div>
            </div>
          </div>
          {renderCardList(level1Rows)}
        </section>

        {/* Level 2 Section */}
        <section className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-line pb-3">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-mono font-bold uppercase tracking-widest text-accent-gold">
                  LEVEL 02 · OFFICER SERIES
                </span>
                <span
                  className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${
                    level2Unlocked
                      ? 'bg-forest-soft border-accent-emerald/40 text-accent-emerald'
                      : 'bg-elevated border-line text-ink-muted'
                  }`}
                >
                  {level2Unlocked ? (
                    <>
                      <CheckCircle2 className="w-3 h-3" /> {t('iq.level2UnlockedBadge')}
                    </>
                  ) : (
                    <>
                      <Lock className="w-3 h-3" /> {t('iq.level2LockedBadge')}
                    </>
                  )}
                </span>
              </div>
              <h3 className="text-lg sm:text-xl font-bold text-ink mt-1">{t('iq.level2Title')}</h3>
              <p className="text-xs text-ink-muted mt-0.5">{t('iq.level2Subtitle')}</p>
            </div>
          </div>

          {!level2Unlocked && (
            <div className="rounded-xl p-4 bg-elevated/70 border border-line-strong flex items-start sm:items-center gap-3 text-xs sm:text-sm text-ink-secondary">
              <div className="w-8 h-8 rounded-lg bg-surface border border-line flex items-center justify-center text-accent-gold shrink-0">
                <Lock className="w-4 h-4" />
              </div>
              <span>{t('iq.level2LockedBanner', { done: l1Done, total: l1Total })}</span>
            </div>
          )}

          {renderCardList(level2Rows)}
        </section>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        {!hideHeader ? (
          <div>
            <h2 className="text-2xl font-bold text-ink">{t('iq.centerTitle')}</h2>
            <p className="text-sm text-ink-muted mt-1">{t('iq.centerSubtitle')}</p>
          </div>
        ) : (
          <div className="text-xs font-mono uppercase tracking-wider text-accent-gold font-bold">
            {t('iq.centerSubtitle')}
          </div>
        )}

        <div className="flex items-center gap-1 bg-surface border border-line p-1 rounded-lg self-start">
          <button
            type="button"
            onClick={() => changeViewMode('grid')}
            className={`p-2 rounded-md transition ${viewMode === 'grid' ? 'bg-elevated text-ink' : 'text-ink-muted hover:text-ink'}`}
            title="Grid View"
          >
            <LayoutGrid className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => changeViewMode('list')}
            className={`p-2 rounded-md transition ${viewMode === 'list' ? 'bg-elevated text-ink' : 'text-ink-muted hover:text-ink'}`}
            title="List View"
          >
            <List className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => changeViewMode('column')}
            className={`p-2 rounded-md transition ${viewMode === 'column' ? 'bg-elevated text-ink' : 'text-ink-muted hover:text-ink'}`}
            title="Column View"
          >
            <Columns className="w-4 h-4" />
          </button>
        </div>
      </div>

      {!isAuthenticated && (
        <div className="p-4 rounded-xl bg-surface border border-line text-sm text-ink-secondary">
          {t('iq.guestNotice')}
        </div>
      )}

      {(trackFilter === 'ALL' || trackFilter === 'NON_VERBAL') &&
        renderTrack(t('iq.nonVerbalHeading'), nonVerbalRows)}
      {(trackFilter === 'ALL' || trackFilter === 'VERBAL') &&
        renderTrack(t('iq.verbalHeading'), verbalRows)}
      {trackFilter === 'ALL' && renderTrack('Model Tests', modelRows)}
    </div>
  );
};
