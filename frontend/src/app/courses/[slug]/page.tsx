'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { Shield, Clock, Calendar, ArrowRight, Check } from 'lucide-react';
import { tacticalAudio } from '@/lib/audio';
import { DEFENSE_MODULES } from '@/lib/modules';
import { useI18n } from '@/lib/i18n';

export default function CourseDetailPage() {
  const params = useParams();
  const slug = params.slug as string;
  const { t } = useI18n();

  const [course, setCourse] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`/api/courses/${slug}`, { credentials: 'include' })
      .then((res) => res.json())
      .then((data) => {
        if (data.success) setCourse(data.course);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [slug]);

  if (loading) {
    return (
      <div className="min-h-screen bg-canvas flex flex-col items-center justify-center text-ink-muted space-y-3">
        <div className="w-8 h-8 border-2 border-accent-gold border-t-transparent rounded-full animate-spin" />
        <span className="text-xs font-mono uppercase tracking-widest">{t('common.loading')}</span>
      </div>
    );
  }

  if (!course) {
    return (
      <div className="min-h-screen bg-canvas flex flex-col items-center justify-center text-ink space-y-4">
        <h2 className="text-xl font-bold font-military">{t('courses.detail.notFound')}</h2>
        <Link href="/courses" className="text-accent-gold text-xs font-semibold hover:underline">
          {t('courses.detail.returnCatalog')}
        </Link>
      </div>
    );
  }

  let curriculum: any[] = [];
  try {
    curriculum = JSON.parse(course.curriculum || '[]');
  } catch {
    curriculum = [];
  }

  let features: string[] = [];
  try {
    features = JSON.parse(course.includedFeatures || '[]');
  } catch {
    features = [];
  }

  return (
    <div className="min-h-screen bg-canvas bg-military-grid pt-28 pb-20 px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto space-y-8">
        <Link href="/courses" className="inline-flex text-xs font-semibold text-accent-gold hover:underline">
          {t('courses.detail.returnCatalog')}
        </Link>

        {/* Overview Banner */}
        <div className="rounded-xl p-6 sm:p-10 border border-line-strong bg-surface shadow-sm">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-8 space-y-4">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-elevated border border-line text-accent-gold text-xs font-mono font-bold uppercase">
                <Shield className="w-3.5 h-3.5" />
                <span>{course.targetForce}</span>
              </div>

              <h1 className="text-3xl sm:text-4xl font-black uppercase text-ink font-military">
                {course.title}
              </h1>

              <p className="text-sm sm:text-base text-ink-secondary leading-relaxed">
                {course.description}
              </p>

              <div className="flex flex-wrap items-center gap-6 pt-1 text-xs font-mono text-ink-muted">
                <span className="flex items-center gap-2">
                  <Clock className="w-4 h-4 text-accent-emerald" />
                  {t('courses.durationLabel', { weeks: course.durationWeeks })}
                </span>
                <span className="flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-accent-gold" />
                  {t('courses.validityLabel', { days: course.validityDays })}
                </span>
              </div>

              <div className="pt-4 flex flex-col sm:flex-row sm:items-center gap-4">
                <div className="flex items-baseline gap-3">
                  <span className="text-3xl sm:text-4xl font-black text-accent-gold font-military">
                    ৳{Number(course.discountPrice || 0).toLocaleString()}
                  </span>
                  <span className="text-sm text-ink-muted line-through">
                    ৳{Number(course.regularPrice || 0).toLocaleString()}
                  </span>
                </div>

                <Link
                  href={`/checkout?courseId=${course.id}`}
                  onClick={() => tacticalAudio.playInterfaceClick()}
                  className="px-6 py-3 rounded-lg bg-forest hover:opacity-95 text-white font-bold text-xs uppercase tracking-wider transition inline-flex items-center justify-center gap-2"
                >
                  <span>{t('courses.detail.proceedCheckout')}</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>

            <div className="lg:col-span-4">
              <div className="rounded-xl overflow-hidden border border-line bg-elevated aspect-video lg:aspect-square flex items-center justify-center">
                {course.thumbnail ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img src={course.thumbnail} alt={course.title} className="w-full h-full object-cover" />
                ) : (
                  <div className="p-6 text-center space-y-2">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src="/images/bravo-emblem-transparent.png"
                      alt="Bravo Academy Crest"
                      className="w-20 h-20 object-contain mx-auto"
                    />
                    <div className="font-mono text-xs font-bold text-accent-gold uppercase">
                      {t('common.brandName')}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* 2-Column Syllabus & Modules */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 rounded-xl p-6 sm:p-8 bg-surface border border-line space-y-5">
            <h2 className="text-lg font-black uppercase text-ink font-military border-b border-line pb-3 flex items-center gap-2">
              <Shield className="w-4 h-4 text-accent-gold" />
              <span>{t('courses.detail.syllabusTitle')}</span>
            </h2>

            <div className="space-y-3">
              {curriculum.length > 0 ? (
                curriculum.map((item: any, idx: number) => (
                  <div
                    key={idx}
                    className="p-4 rounded-lg bg-elevated/60 border border-line flex items-start gap-4"
                  >
                    <span className="w-8 h-8 rounded-lg bg-forest text-white font-mono font-bold flex items-center justify-center shrink-0 text-xs">
                      {idx + 1}
                    </span>
                    <div className="space-y-1">
                      <h3 className="text-sm font-bold text-ink">{item.title}</h3>
                      {item.description && <p className="text-xs text-ink-muted">{item.description}</p>}
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-xs text-ink-muted p-4 rounded-lg bg-elevated border border-line">
                  {t('courses.detail.defaultSyllabus')}
                </div>
              )}
            </div>
          </div>

          <div className="rounded-xl p-6 sm:p-8 bg-surface border border-line space-y-5 h-fit">
            <h2 className="text-lg font-black uppercase text-accent-gold font-military border-b border-line pb-3">
              {t('courses.detail.entitledTitle')}
            </h2>

            <div className="space-y-2.5 text-xs">
              {DEFENSE_MODULES.map((mod) => {
                const isIncluded = features.includes(mod.id) || features.includes('ALL');
                return (
                  <div
                    key={mod.id}
                    className={`p-3 rounded-lg border flex items-center justify-between gap-2 ${
                      isIncluded
                        ? 'bg-forest-soft border-line-strong text-ink'
                        : 'bg-elevated/40 border-line text-ink-muted opacity-60'
                    }`}
                  >
                    <div className="flex items-center gap-2 truncate">
                      <Check
                        className={`w-4 h-4 shrink-0 ${
                          isIncluded ? 'text-accent-emerald' : 'text-ink-muted'
                        }`}
                      />
                      <span className="font-medium truncate">{mod.shortName}</span>
                    </div>
                    <span className="text-[10px] font-mono uppercase shrink-0">
                      {isIncluded ? t('courses.detail.unlocked') : t('courses.detail.notIncluded')}
                    </span>
                  </div>
                );
              })}
            </div>

            <Link
              href={`/checkout?courseId=${course.id}`}
              className="w-full py-3 rounded-lg bg-forest hover:opacity-95 text-white font-bold text-xs uppercase tracking-wider transition flex items-center justify-center gap-2"
            >
              <span>{t('courses.detail.proceedCheckout')}</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
