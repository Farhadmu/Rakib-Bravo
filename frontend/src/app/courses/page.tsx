'use client';

import React, { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Shield, Compass, Crosshair, Search, Check, ArrowRight } from 'lucide-react';
import { motion } from 'framer-motion';
import { tacticalAudio } from '@/lib/audio';
import { DEFENSE_MODULES } from '@/lib/modules';
import { useI18n } from '@/lib/i18n';

function CoursesContent() {
  const searchParams = useSearchParams();
  const initialForce = searchParams.get('force') || 'ALL';
  const { t } = useI18n();

  const [courses, setCourses] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedForce, setSelectedForce] = useState(initialForce);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    const f = searchParams.get('force');
    if (f) setSelectedForce(f);
  }, [searchParams]);

  useEffect(() => {
    fetch('/api/courses', { credentials: 'include' })
      .then((res) => res.json())
      .then((data) => {
        if (data.success) setCourses(data.courses || []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  const filteredCourses = courses.filter((c) => {
    const matchForce =
      selectedForce === 'ALL' || c.targetForce === selectedForce || c.targetForce === 'ALL';
    const q = searchQuery.trim().toLowerCase();
    const matchSearch =
      !q ||
      (c.title || '').toLowerCase().includes(q) ||
      (c.description || '').toLowerCase().includes(q);
    return matchForce && matchSearch;
  });

  const handleSound = () => tacticalAudio.playInterfaceClick();

  return (
    <div className="min-h-screen bg-canvas bg-military-grid pt-28 pb-20 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-10">
        {/* Editorial Header */}
        <div className="border-b border-line pb-8 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-2xl space-y-3">
            <div className="inline-flex items-center gap-2 text-xs font-mono font-bold uppercase tracking-widest text-accent-gold">
              <span className="w-4 h-[2px] bg-accent-crimson" />
              <span>{t('courses.kicker')}</span>
            </div>
            <h1 className="text-3xl sm:text-5xl font-black uppercase text-ink font-military tracking-tight">
              {t('courses.title')}
            </h1>
            <p className="text-sm sm:text-base text-ink-secondary leading-relaxed">
              {t('courses.subtitle')}
            </p>
          </div>

          {/* Search Input */}
          <div className="relative w-full lg:w-72">
            <Search className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t('courses.searchPlaceholder')}
              className="w-full pl-9 pr-3 py-2.5 rounded-lg bg-surface border border-line text-sm text-ink placeholder-ink-muted focus:outline-none focus:border-line-strong"
            />
          </div>
        </div>

        {/* Force Filter Bar */}
        <div className="flex flex-wrap items-center gap-2">
          {[
            { id: 'ALL', label: t('courses.filters.ALL'), icon: Shield },
            { id: 'ARMY', label: t('courses.filters.ARMY'), icon: Shield },
            { id: 'NAVY', label: t('courses.filters.NAVY'), icon: Compass },
            { id: 'AIR_FORCE', label: t('courses.filters.AIR_FORCE'), icon: Crosshair },
          ].map((f) => {
            const Icon = f.icon;
            const active = selectedForce === f.id;
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => {
                  handleSound();
                  setSelectedForce(f.id);
                }}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold border transition ${
                  active
                    ? 'bg-forest text-white border-forest shadow-sm'
                    : 'bg-surface border-line text-ink-secondary hover:text-ink hover:border-line-strong'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${active ? 'text-gold-400' : 'text-accent-gold'}`} />
                <span>{f.label}</span>
              </button>
            );
          })}
        </div>

        {/* Catalog Grid */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-96 rounded-xl bg-surface border border-line animate-pulse" />
            ))}
          </div>
        ) : filteredCourses.length === 0 ? (
          <div className="rounded-xl bg-surface border border-line p-10 text-center text-sm text-ink-muted">
            {t('courses.empty')}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredCourses.map((course, cIdx) => {
              let features: string[] = [];
              try {
                features = JSON.parse(course.includedFeatures || '[]');
              } catch {
                features = [];
              }

              return (
                <motion.article
                  key={course.id}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.24, delay: Math.min(cIdx * 0.04, 0.24) }}
                  whileHover={{ y: -3 }}
                  className="rounded-xl bg-surface border border-line hover:border-line-strong transition flex flex-col justify-between overflow-hidden shadow-sm"
                >
                  <div className="h-1 w-full bg-forest" />

                  <div className="relative h-40 w-full bg-elevated overflow-hidden border-b border-line">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={
                        course.thumbnail ||
                        (course.targetForce === 'ARMY'
                          ? '/images/army/army-convoy.jpg'
                          : course.targetForce === 'NAVY'
                            ? '/images/navy/navy-fleet.jpg'
                            : course.targetForce === 'AIR_FORCE'
                              ? '/images/airforce/airforce-mig29.jpg'
                              : '/world/plates/tri-service-horizon.jpg')
                      }
                      alt={course.title}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute top-3 left-3">
                      <span className="text-[10px] font-mono font-bold uppercase px-2.5 py-0.5 rounded bg-surface/90 border border-line text-ink">
                        {course.targetForce}
                      </span>
                    </div>
                  </div>

                  <div className="p-6 space-y-4 flex-1 flex flex-col justify-between">
                    <div className="space-y-3">
                      <h2 className="text-lg font-black uppercase text-ink font-military leading-snug">
                        {course.title}
                      </h2>
                      <p className="text-xs text-ink-muted leading-relaxed line-clamp-3">
                        {course.description}
                      </p>

                      {features.length > 0 && (
                        <div className="space-y-2 pt-3 border-t border-line">
                          <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-accent-gold">
                            {t('courses.includedModules')}
                          </div>
                          <div className="flex flex-wrap gap-1.5">
                            {features.slice(0, 4).map((featId: string, idx: number) => {
                              const mod = DEFENSE_MODULES.find((m) => m.id === featId);
                              const label = mod ? mod.shortName : featId;
                              return (
                                <span
                                  key={idx}
                                  className="text-[10px] font-mono bg-elevated border border-line text-ink-secondary px-2 py-0.5 rounded inline-flex items-center gap-1"
                                >
                                  <Check className="w-2.5 h-2.5 text-accent-emerald" />
                                  <span>{label}</span>
                                </span>
                              );
                            })}
                            {features.length > 4 && (
                              <span className="text-[10px] font-mono bg-elevated border border-line text-ink-muted px-2 py-0.5 rounded">
                                {t('courses.moreModules', { count: features.length - 4 })}
                              </span>
                            )}
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="pt-4 border-t border-line space-y-4">
                      <div className="flex items-baseline justify-between gap-2">
                        <div>
                          <div className="text-2xl font-black text-accent-gold font-military">
                            ৳{Number(course.discountPrice || 0).toLocaleString()}
                          </div>
                          <div className="text-[11px] text-ink-muted line-through">
                            ৳{Number(course.regularPrice || 0).toLocaleString()}
                          </div>
                        </div>
                        <div className="text-right text-[11px] font-mono text-ink-muted space-y-0.5">
                          <div className="text-accent-emerald font-bold">
                            {t('courses.durationLabel', { weeks: course.durationWeeks })}
                          </div>
                          <div>{t('courses.validityLabel', { days: course.validityDays })}</div>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2.5">
                        <Link
                          href={`/courses/${course.slug}`}
                          onClick={handleSound}
                          className="text-center py-2.5 px-3 rounded-lg bg-elevated hover:border-line-strong border border-line text-ink text-xs font-semibold transition"
                        >
                          {t('courses.detailsBtn')}
                        </Link>
                        <Link
                          href={`/checkout?courseId=${course.id}`}
                          onClick={handleSound}
                          className="text-center py-2.5 px-3 rounded-lg bg-forest hover:opacity-95 text-white text-xs font-bold uppercase transition inline-flex items-center justify-center gap-1"
                        >
                          <span>{t('courses.enrollBtn')}</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </Link>
                      </div>
                    </div>
                  </div>
                </motion.article>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

export default function CoursesPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-canvas pt-28 px-6 text-center text-sm text-ink-muted">Loading...</div>}>
      <CoursesContent />
    </Suspense>
  );
}
