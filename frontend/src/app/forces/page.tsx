'use client';

import React from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { Shield, Compass, Crosshair, ArrowRight, CheckCircle2 } from 'lucide-react';
import { useI18n } from '@/lib/i18n';
import { tacticalAudio } from '@/lib/audio';

export default function ForcesPage() {
  const { t, dict } = useI18n();

  const wings = [
    {
      id: 'ARMY',
      code: dict.forces.army.code,
      title: dict.forces.army.title,
      subtitle: dict.forces.army.subtitle,
      focusTitle: dict.forces.army.focusTitle,
      focusItems: dict.forces.army.focusItems,
      qualities: dict.forces.army.qualities,
      cta: dict.forces.army.cta,
      image: '/images/army/army-jungle.jpg',
      gallery: ['/images/army/army-marksman.jpg', '/images/army/army-convoy.jpg'],
      icon: Shield,
      accentBar: 'bg-forest',
      href: '/courses?force=ARMY',
    },
    {
      id: 'NAVY',
      code: dict.forces.navy.code,
      title: dict.forces.navy.title,
      subtitle: dict.forces.navy.subtitle,
      focusTitle: dict.forces.navy.focusTitle,
      focusItems: dict.forces.navy.focusItems,
      qualities: dict.forces.navy.qualities,
      cta: dict.forces.navy.cta,
      image: '/images/navy/navy-fleet.jpg',
      gallery: [
        '/images/navy/navy-parade.jpg',
        '/images/navy/navy-swads-deck.jpg',
        '/images/navy/navy-swads-pair.jpg',
      ],
      icon: Compass,
      accentBar: 'bg-defense-navy',
      href: '/courses?force=NAVY',
    },
    {
      id: 'AIR_FORCE',
      code: dict.forces.airforce.code,
      title: dict.forces.airforce.title,
      subtitle: dict.forces.airforce.subtitle,
      focusTitle: dict.forces.airforce.focusTitle,
      focusItems: dict.forces.airforce.focusItems,
      qualities: dict.forces.airforce.qualities,
      cta: dict.forces.airforce.cta,
      image: '/images/airforce/airforce-mig29.jpg',
      gallery: [
        '/images/airforce/airforce-pilots.jpg',
        '/images/airforce/airforce-cockpit.jpg',
        '/images/airforce/airforce-nvg.jpg',
      ],
      icon: Crosshair,
      accentBar: 'bg-accent-goldBg',
      href: '/courses?force=AIR_FORCE',
    },
  ];

  return (
    <div className="min-h-screen bg-canvas bg-military-grid pt-28 pb-20 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-12">
        {/* Editorial Header */}
        <div className="max-w-3xl space-y-3 border-b border-line pb-8">
          <div className="inline-flex items-center gap-2 text-xs font-mono font-bold uppercase tracking-widest text-accent-gold">
            <span className="w-4 h-[2px] bg-accent-crimson" />
            <span>{t('forces.kicker')}</span>
          </div>
          <h1 className="text-3xl sm:text-5xl font-black uppercase tracking-tight text-ink font-military">
            {t('forces.title')}
          </h1>
          <p className="text-sm sm:text-base text-ink-secondary leading-relaxed">
            {t('forces.subtitle')}
          </p>
        </div>

        {/* Distinct Asymmetric Dossiers (Alternating Layouts) */}
        <div className="space-y-10">
          {wings.map((wing, idx) => {
            const Icon = wing.icon;
            const reversed = idx % 2 === 1;
            return (
              <motion.article
                key={wing.id}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.35 }}
                className="rounded-xl bg-surface border border-line overflow-hidden shadow-sm"
              >
                <div className={`h-1 w-full ${wing.accentBar}`} />
                <div className="grid grid-cols-1 lg:grid-cols-12">
                  {/* Visual Panel */}
                  <div
                    className={`lg:col-span-5 relative min-h-[240px] sm:min-h-[300px] bg-elevated overflow-hidden ${
                      reversed ? 'lg:order-2' : ''
                    }`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={wing.image}
                      alt={wing.title}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-transparent" />
                    <div className="absolute bottom-4 left-4 right-4 flex items-end justify-between gap-3">
                      <div>
                        <span className="text-[11px] font-mono uppercase tracking-widest text-gold-400 font-bold">
                          {wing.code}
                        </span>
                        <h2 className="text-2xl font-black uppercase text-white font-military">
                          {wing.title}
                        </h2>
                      </div>
                      <div className="w-10 h-10 rounded-lg bg-black/50 border border-white/20 flex items-center justify-center text-gold-400 shrink-0">
                        <Icon className="w-5 h-5" />
                      </div>
                    </div>
                  </div>

                  {/* Dossier Content */}
                  <div
                    className={`lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between gap-6 ${
                      reversed ? 'lg:order-1' : ''
                    }`}
                  >
                    <div className="space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3">
                        <span className="text-xs font-mono font-bold uppercase tracking-wider text-accent-gold">
                          {wing.subtitle}
                        </span>
                        <span className="text-[11px] font-mono text-ink-muted">
                          0{idx + 1} / 03
                        </span>
                      </div>

                      <div className="space-y-2.5">
                        <p className="text-xs font-mono font-bold uppercase tracking-wider text-ink-muted">
                          {wing.focusTitle}
                        </p>
                        <ul className="space-y-2.5">
                          {wing.focusItems.map((item, i) => (
                            <li key={i} className="flex items-start gap-2.5 text-sm text-ink-secondary">
                              <CheckCircle2 className="w-4 h-4 text-accent-emerald shrink-0 mt-0.5" />
                              <span>{item}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      {'gallery' in wing && Array.isArray(wing.gallery) && (
                        <div
                          className={`grid gap-3 pt-2 ${
                            wing.gallery.length >= 3
                              ? 'grid-cols-1 sm:grid-cols-3'
                              : 'grid-cols-1 sm:grid-cols-2'
                          }`}
                        >
                          {wing.gallery.map((gImg: string, gIdx: number) => (
                            <div
                              key={gImg}
                              className="relative aspect-[16/10] rounded-lg overflow-hidden border border-line"
                            >
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img
                                src={gImg}
                                alt={`${wing.title} tactical field view ${gIdx + 1}`}
                                className="w-full h-full object-cover object-top"
                              />
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="pt-4 border-t border-line flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <p className="text-xs font-mono text-ink-muted">{wing.qualities}</p>
                      <div className="flex items-center gap-2.5 shrink-0">
                        <Link
                          href={wing.href}
                          onClick={() => tacticalAudio.playInterfaceClick()}
                          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-forest hover:opacity-95 text-white text-xs font-semibold transition"
                        >
                          <span>{wing.cta}</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </Link>
                        <Link
                          href="/dashboard"
                          onClick={() => tacticalAudio.playInterfaceClick()}
                          className="px-4 py-2.5 rounded-lg bg-elevated hover:border-line-strong border border-line text-ink text-xs font-semibold transition"
                        >
                          {t('common.openPortal')}
                        </Link>
                      </div>
                    </div>
                  </div>
                </div>
              </motion.article>
            );
          })}
        </div>
      </div>
    </div>
  );
}
