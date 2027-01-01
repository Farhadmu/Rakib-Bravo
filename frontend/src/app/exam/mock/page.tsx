'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { Shield, Award, Flag, RotateCcw } from 'lucide-react';
import { tacticalAudio } from '@/lib/audio';
import { useI18n } from '@/lib/i18n';

interface QuestionItem {
  id: string;
  questionText: string;
  iqSection: string;
  difficulty: string;
  imageUrl?: string;
  correctAnswer: string;
  explanation?: string;
  options: { key: string; text: string }[];
}

export default function MockExamPage() {
  const { t } = useI18n();
  const [questions, setQuestions] = useState<QuestionItem[]>([]);
  const [loading, setLoading] = useState(true);

  const [stage, setStage] = useState<'BRIEFING' | 'EXAM' | 'RESULT'>('BRIEFING');
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [flagged, setFlagged] = useState<Record<string, boolean>>({});
  const [timeLeft, setTimeLeft] = useState(3600);
  const [negativeMarking] = useState(true);

  const loadMockQuestions = async () => {
    setLoading(true);
    try {
      const [verbalRes, nonVerbalRes] = await Promise.all([
        fetch('/api/questions?iqSection=VERBAL&random=true&limit=50', { credentials: 'include' }).then((r) => r.json()),
        fetch('/api/questions?iqSection=NON_VERBAL&random=true&limit=50', { credentials: 'include' }).then((r) => r.json()),
      ]);

      let pool: QuestionItem[] = [];
      if (verbalRes.success && verbalRes.questions) pool = pool.concat(verbalRes.questions);
      if (nonVerbalRes.success && nonVerbalRes.questions) pool = pool.concat(nonVerbalRes.questions);

      if (pool.length < 50) {
        const fillRes = await fetch('/api/questions?random=true&limit=100', { credentials: 'include' }).then((r) => r.json());
        if (fillRes.success && fillRes.questions) pool = fillRes.questions;
      }

      setQuestions(pool);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMockQuestions();
  }, []);

  useEffect(() => {
    if (stage !== 'EXAM') return;
    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          setStage('RESULT');
          tacticalAudio.playRadarPing();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [stage]);

  const handleStartExam = () => {
    setTimeLeft(3600);
    setCurrentIndex(0);
    setAnswers({});
    setFlagged({});
    setStage('EXAM');
    tacticalAudio.playRadarPing();
  };

  const handleSelectOption = (key: string) => {
    tacticalAudio.playInterfaceClick();
    const qId = questions[currentIndex]?.id;
    if (qId) setAnswers({ ...answers, [qId]: key });
  };

  const handleToggleFlag = () => {
    const qId = questions[currentIndex]?.id;
    if (qId) {
      setFlagged({ ...flagged, [qId]: !flagged[qId] });
      tacticalAudio.playInterfaceClick();
    }
  };

  const currentQ = questions[currentIndex];
  const answeredCount = Object.keys(answers).length;

  const correctCount = questions.filter((q) => answers[q.id] === q.correctAnswer).length;
  const incorrectCount = answeredCount - correctCount;
  const penalty = negativeMarking ? incorrectCount * 0.25 : 0;
  const finalScore = Math.max(0, Math.round((correctCount - penalty) * 10) / 10);
  const percentage = Math.round((finalScore / (questions.length || 100)) * 100);
  const isPassed = percentage >= 60;

  return (
    <div className="min-h-screen bg-canvas bg-military-grid text-ink pt-24 pb-20 px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-line pb-4">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-mono font-bold tracking-widest uppercase text-accent-gold">
              <Shield className="w-3.5 h-3.5 text-accent-crimson" />
              <span>{t('mock.kicker')}</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black uppercase text-ink font-military mt-1">
              {t('mock.title')}
            </h1>
            <p className="text-xs sm:text-sm text-ink-muted mt-0.5">{t('mock.subtitle')}</p>
          </div>
          <Link
            href="/dashboard"
            className="px-4 py-2 rounded-lg bg-surface border border-line hover:border-line-strong text-ink text-xs font-semibold transition"
          >
            ← {t('common.backDashboard')}
          </Link>
        </div>

        {stage === 'BRIEFING' && (
          <div className="p-8 rounded-xl bg-surface border border-line-strong space-y-6 max-w-2xl mx-auto text-center shadow-sm">
            <div className="w-14 h-14 rounded-xl bg-elevated border border-line flex items-center justify-center text-accent-gold mx-auto">
              <Award className="w-7 h-7" />
            </div>

            <div className="space-y-2">
              <h2 className="text-2xl font-black uppercase text-ink font-military">{t('mock.title')}</h2>
              <p className="text-xs sm:text-sm text-ink-secondary">{t('mock.subtitle')}</p>
            </div>

            <div className="p-4 rounded-xl bg-elevated border border-line grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-mono text-center">
              <div>
                <span className="text-ink-muted block">{t('mock.totalQ')}</span>
                <span className="text-base font-bold text-ink">{questions.length}</span>
              </div>
              <div>
                <span className="text-ink-muted block">{t('mock.timeLimit')}</span>
                <span className="text-base font-bold text-accent-gold">60 {t('common.minutes')}</span>
              </div>
              <div>
                <span className="text-ink-muted block">{t('mock.passCutoff')}</span>
                <span className="text-base font-bold text-accent-emerald">60%</span>
              </div>
              <div>
                <span className="text-ink-muted block">{t('mock.penalty')}</span>
                <span className="text-base font-bold text-accent-crimson">-0.25</span>
              </div>
            </div>

            <button
              onClick={handleStartExam}
              disabled={loading || questions.length === 0}
              className="px-8 py-3.5 rounded-lg bg-forest hover:opacity-95 text-white font-bold text-xs uppercase tracking-wider shadow transition disabled:opacity-50"
            >
              {loading ? t('common.loading') : t('mock.beginBtn')}
            </button>
          </div>
        )}

        {stage === 'EXAM' && currentQ && (
          <div className="space-y-6">
            <div className="p-4 rounded-xl bg-surface border border-line-strong flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <span className="px-3 py-1 rounded bg-elevated border border-line text-ink font-mono text-xs font-bold">
                  {currentIndex + 1} / {questions.length}
                </span>
                <span className="px-2 py-0.5 rounded bg-forest-soft text-accent-emerald font-mono text-[11px] font-bold uppercase">
                  {currentQ.iqSection}
                </span>
              </div>

              <div className="flex items-center gap-3">
                <span className="text-xs font-mono text-ink-muted">
                  {t('iq.answered')}: {answeredCount}/{questions.length}
                </span>
                <div
                  className={`px-3.5 py-1.5 rounded-lg border font-mono text-base font-black ${
                    timeLeft <= 300
                      ? 'bg-accent-crimson/15 border-accent-crimson text-accent-crimson animate-pulse'
                      : 'bg-elevated border-line text-accent-gold'
                  }`}
                >
                  {Math.floor(timeLeft / 60)}:{(timeLeft % 60).toString().padStart(2, '0')}
                </div>
                <button
                  onClick={() => {
                    if (confirm(t('iq.submitModalTitle'))) {
                      setStage('RESULT');
                      tacticalAudio.playRadarPing();
                    }
                  }}
                  className="px-4 py-2 rounded-lg bg-forest text-white font-bold text-xs uppercase"
                >
                  {t('iq.submitConfirm')}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
              <div className="lg:col-span-3 p-6 sm:p-8 rounded-xl bg-surface border border-line space-y-6">
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-mono text-ink-muted uppercase">
                      {currentQ.difficulty || 'MEDIUM'}
                    </span>
                    <button
                      onClick={handleToggleFlag}
                      className={`px-3 py-1 rounded-lg text-xs font-mono flex items-center gap-1.5 border ${
                        flagged[currentQ.id]
                          ? 'bg-accent-gold/15 border-accent-gold text-accent-gold'
                          : 'bg-elevated border-line text-ink-muted'
                      }`}
                    >
                      <Flag className="w-3.5 h-3.5" />
                      <span>{flagged[currentQ.id] ? t('iq.flagged') : t('iq.flag')}</span>
                    </button>
                  </div>

                  <h3 className="text-base sm:text-lg font-bold text-ink leading-relaxed">
                    {currentQ.questionText}
                  </h3>

                  {currentQ.imageUrl && (
                    <div className="max-w-md mx-auto p-4 rounded-lg bg-canvas border border-line">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={currentQ.imageUrl} alt="Diagram" className="max-h-64 mx-auto object-contain" />
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                  {currentQ.options?.map((opt) => {
                    const isSelected = answers[currentQ.id] === opt.key;
                    return (
                      <button
                        key={opt.key}
                        onClick={() => handleSelectOption(opt.key)}
                        className={`p-4 rounded-lg text-left border transition flex items-start gap-3 ${
                          isSelected
                            ? 'bg-forest text-white border-forest'
                            : 'bg-canvas border-line text-ink hover:border-line-strong'
                        }`}
                      >
                        <span
                          className={`w-7 h-7 rounded-md flex items-center justify-center font-mono font-bold text-xs shrink-0 ${
                            isSelected ? 'bg-gold-400 text-navy-950' : 'bg-elevated text-ink-secondary'
                          }`}
                        >
                          {opt.key}
                        </span>
                        <span className="text-xs sm:text-sm mt-0.5">{opt.text}</span>
                      </button>
                    );
                  })}
                </div>

                <div className="flex justify-between items-center pt-4 border-t border-line">
                  <button
                    disabled={currentIndex <= 0}
                    onClick={() => {
                      setCurrentIndex((i) => i - 1);
                      tacticalAudio.playInterfaceClick();
                    }}
                    className="px-4 py-2 rounded-lg bg-elevated border border-line text-xs font-semibold text-ink disabled:opacity-40"
                  >
                    ← {t('common.previous')}
                  </button>
                  <button
                    disabled={currentIndex >= questions.length - 1}
                    onClick={() => {
                      setCurrentIndex((i) => i + 1);
                      tacticalAudio.playInterfaceClick();
                    }}
                    className="px-5 py-2 rounded-lg bg-forest text-white text-xs font-bold uppercase disabled:opacity-40"
                  >
                    {t('common.next')} →
                  </button>
                </div>
              </div>

              <div className="p-5 rounded-xl bg-surface border border-line space-y-4">
                <span className="text-xs font-mono font-bold text-accent-gold uppercase block">
                  {t('iq.navigator')} ({questions.length})
                </span>

                <div className="grid grid-cols-5 gap-1.5 max-h-[50vh] overflow-y-auto pr-1">
                  {questions.map((q, idx) => {
                    const isAnswered = !!answers[q.id];
                    const isFlagged = !!flagged[q.id];
                    const isCurrent = currentIndex === idx;

                    return (
                      <button
                        key={q.id || idx}
                        onClick={() => {
                          setCurrentIndex(idx);
                          tacticalAudio.playInterfaceClick();
                        }}
                        className={`h-8 rounded text-xs font-mono font-bold transition ${
                          isCurrent
                            ? 'ring-2 ring-accent-gold text-ink bg-elevated'
                            : isFlagged
                            ? 'bg-accent-crimson text-white'
                            : isAnswered
                            ? 'bg-forest text-white'
                            : 'bg-canvas border border-line text-ink-muted hover:border-line-strong'
                        }`}
                      >
                        {idx + 1}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        )}

        {stage === 'RESULT' && (
          <div className="p-6 sm:p-8 rounded-xl bg-surface border border-line-strong space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-line pb-4">
              <div>
                <span className="text-xs font-mono text-accent-gold font-bold uppercase">
                  {t('iq.resultTitle')}
                </span>
                <h2 className="text-2xl font-black text-ink font-military uppercase mt-1">
                  {t('mock.title')}
                </h2>
              </div>
              <button
                onClick={handleStartExam}
                className="px-4 py-2 rounded-lg bg-forest text-white font-bold text-xs uppercase flex items-center gap-2"
              >
                <RotateCcw className="w-4 h-4" />
                <span>{t('iq.tryAgain')}</span>
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-center">
              <div className="p-4 rounded-xl bg-elevated border border-line space-y-1">
                <span className="text-[11px] font-mono text-ink-muted uppercase">{t('iq.score')}</span>
                <span className="text-2xl font-black font-mono text-accent-gold">
                  {finalScore} / {questions.length}
                </span>
              </div>
              <div className="p-4 rounded-xl bg-elevated border border-line space-y-1">
                <span className="text-[11px] font-mono text-ink-muted uppercase">%</span>
                <span className="text-2xl font-black font-mono text-ink">{percentage}%</span>
              </div>
              <div className="p-4 rounded-xl bg-elevated border border-line space-y-1">
                <span className="text-[11px] font-mono text-ink-muted uppercase">{t('iq.correct')}</span>
                <span className="text-2xl font-black font-mono text-accent-emerald">{correctCount}</span>
              </div>
              <div className="p-4 rounded-xl bg-elevated border border-line space-y-1">
                <span className="text-[11px] font-mono text-ink-muted uppercase">Status</span>
                <span className={`text-base font-black font-mono block ${isPassed ? 'text-accent-emerald' : 'text-accent-crimson'}`}>
                  {isPassed ? 'PASSED' : 'REVIEW'}
                </span>
              </div>
            </div>

            <div className="space-y-3 max-h-[60vh] overflow-y-auto pr-2 pt-2 border-t border-line">
              {questions.map((q, idx) => {
                const userAns = answers[q.id];
                const isCorrect = userAns === q.correctAnswer;
                return (
                  <div key={q.id || idx} className="p-4 rounded-lg bg-canvas border border-line space-y-2 text-xs">
                    <div className="flex items-center justify-between text-ink-muted font-mono">
                      <span>Q{idx + 1} · {q.iqSection}</span>
                      <span className={`font-bold ${isCorrect ? 'text-accent-emerald' : userAns ? 'text-accent-crimson' : 'text-ink-muted'}`}>
                        {isCorrect ? t('iq.correct') : userAns ? `${t('iq.incorrect')} (${userAns})` : t('iq.skipped')}
                      </span>
                    </div>
                    <p className="text-ink font-semibold">{q.questionText}</p>
                    <div className="text-accent-emerald font-mono">
                      {t('iq.correctAnswer')}: <strong>{q.correctAnswer}</strong>
                    </div>
                    {q.explanation && (
                      <div className="p-2.5 rounded bg-elevated border border-line text-ink-secondary">
                        <strong className="text-accent-gold">{t('iq.explanation')} </strong>
                        {q.explanation}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
