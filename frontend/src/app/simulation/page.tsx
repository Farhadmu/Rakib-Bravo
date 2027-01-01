'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Shield, ArrowRight } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { tacticalAudio } from '@/lib/audio';
import { useI18n } from '@/lib/i18n';

export default function SimulationPage() {
  const [activeDay, setActiveDay] = useState(1);
  const { t, lang } = useI18n();

  const daysData =
    lang === 'bn'
      ? [
          {
            day: 1,
            title: '১ম দিন: স্ক্রিনিং পর্ব',
            subtitle: 'ভার্বাল/নন-ভার্বাল আইকিউ ও পিপিডিটি গল্প লেখা',
            modules: [
              { name: '১০০ নম্বরের ইন্টেলিজেন্স মক পরীক্ষা', link: '/exam/mock' },
              { name: 'পিপিডিটি ছবি পর্যবেক্ষণ (৩০ সেঃ) ও গল্প লেখা (৪ মিঃ)', link: '/practice/ppdt' },
              { name: 'আইকিউ অনুশীলন ব্যাংক (১০টি নন-ভার্বাল সেট)', link: '/exam/iq' },
            ],
            description:
              'সবচেয়ে গুরুত্বপূর্ণ বাছাই ধাপ। গতি, আইকিউ নির্ভুলতা এবং ইতিবাচক চরিত্র উপস্থাপন এখানে প্রধান ভূমিকা রাখে।',
          },
          {
            day: 2,
            title: '২য় দিন: সাইকোলজি ব্যাটারি',
            subtitle: 'TAT, WAT, SCT, SRT ও আত্ম-বিবরণী',
            modules: [
              { name: 'TAT — থিম্যাটিক অ্যাপারসেপশন টেস্ট (১২টি স্লাইড)', link: '/practice/psychology' },
              { name: 'WAT — ওয়ার্ড অ্যাসোসিয়েশন টেস্ট (১৫ সেকেন্ড ফ্ল্যাশ)', link: '/practice/psychology' },
              { name: 'SCT — অসম্পূর্ণ বাক্য পূরণ (২০টি বাক্যাংশ)', link: '/practice/psychology' },
              { name: 'SRT — সিচুয়েশন রিঅ্যাকশন টেস্ট (১৫টি সংকট পরিস্থিতি)', link: '/practice/psychology' },
            ],
            description:
              'সাইকোলজিস্ট অবচেতন মানসিক দৃঢ়তা, আবেগীয় স্থিরতা, চাপ সামলানোর ক্ষমতা এবং অফিসারসুলভ গুণাবলি যাচাই করেন।',
          },
          {
            day: 3,
            title: '৩য় দিন: জিটিও গ্রাউন্ড টাস্ক ও ইন্টারভিউ',
            subtitle: 'আউটডোর ব্রিজিং, কমান্ড টাস্ক ও বোর্ড ভাইভা',
            modules: [
              { name: 'প্রোগ্রেসিভ ও হাফ গ্রুপ টাস্ক (PGT / HGT)', link: '/practice/gto' },
              { name: 'মিলিটারি প্ল্যানিং এক্সারসাইজ (MPE ম্যাপ সিমুলেশন)', link: '/practice/mpe' },
              { name: '৯টি ইন্ডিভিজুয়াল অবস্ট্যাকল (৫৫ নম্বর, ৩ মিনিট)', link: '/practice/physical' },
              { name: 'ডেপুটি প্রেসিডেন্ট / প্রেসিডেন্ট পার্সোনাল ইন্টারভিউ', link: '/practice/interview' },
            ],
            description:
              'শারীরিক পরিশ্রমের মধ্যে তাৎক্ষণিক বুদ্ধিমত্তা, দলীয় সমন্বয়, উচ্চতায় সাহস ও সাক্ষাৎকারে ব্যক্তিত্ব পরীক্ষা করা হয়।',
          },
          {
            day: 4,
            title: '৪র্থ দিন: বোর্ড কনফারেন্স ও মূল্যায়ন',
            subtitle: 'চূড়ান্ত পর্যালোচনা ও গ্রিন কার্ড প্রস্তুতি',
            modules: [
              { name: 'বোর্ড কনফারেন্স ফলো-আপ ইন্টারভিউ অনুশীলন', link: '/practice/interview' },
              { name: 'প্রার্থী ড্যাশবোর্ডে ফলাফল ও অগ্রগতি বিশ্লেষণ', link: '/dashboard' },
            ],
            description:
              'সাইকোলজিস্ট, জিটিও এবং সিনিয়র বোর্ড অফিসারদের সম্মিলিত মূল্যায়নে চূড়ান্ত সুপারিশ নির্ধারিত হয়।',
          },
        ]
      : [
          {
            day: 1,
            title: 'DAY 1: SCREENING PHASE',
            subtitle: 'Intelligence Tests & PPDT Picture Perception',
            modules: [
              { name: '100-Mark Screening Intelligence Mock Examination', link: '/exam/mock' },
              { name: 'PPDT Picture Observation (30s) & Story Writing (4m)', link: '/practice/ppdt' },
              { name: '10 Non-Verbal IQ Practice Question Sets', link: '/exam/iq' },
            ],
            description:
              'The critical initial filter. Speed, analytical accuracy, and proactive protagonist framing determine Day 1 screening success.',
          },
          {
            day: 2,
            title: 'DAY 2: PSYCHOLOGY BATTERY',
            subtitle: 'TAT, WAT, SCT, SRT & Self-Description',
            modules: [
              { name: 'TAT — Thematic Apperception Test (12 Slides)', link: '/practice/psychology' },
              { name: 'WAT — Word Association Test (15s Flashcards)', link: '/practice/psychology' },
              { name: 'SCT — Incomplete Sentence Completion (20 Stems)', link: '/practice/psychology' },
              { name: 'SRT — Situation Reaction Test (15 Dilemmas)', link: '/practice/psychology' },
            ],
            description:
              'Assesses subconscious initiative, emotional stability, stress tolerance, and genuine Officer-Like Qualities (OLQ).',
          },
          {
            day: 3,
            title: 'DAY 3: GTO GROUND TASKS & INTERVIEW',
            subtitle: 'Outdoor Bridging, Planning & Board Viva',
            modules: [
              { name: 'Progressive Group Task (PGT) & Half Group Task (HGT)', link: '/practice/gto' },
              { name: 'Military Planning Exercise (MPE Map Simulation)', link: '/practice/mpe' },
              { name: '9 Individual Obstacles (55 Marks, 3 Minutes)', link: '/practice/physical' },
              { name: 'President / Deputy President Personal Interview', link: '/practice/interview' },
            ],
            description:
              'Evaluates resourcefulness under physical fatigue, team cooperation, courage, and interpersonal command presence.',
          },
          {
            day: 4,
            title: 'DAY 4: BOARD CONFERENCE & REVIEW',
            subtitle: 'Final Deliberation & Readiness Review',
            modules: [
              { name: 'Board Conference Review & Follow-Up Questions', link: '/practice/interview' },
              { name: 'Candidate Dashboard Progress & Analytics', link: '/dashboard' },
            ],
            description:
              'The combined panel reviews consistency across Psychologist, GTO, and Interview assessments for final deliberation.',
          },
        ];

  const currentDay = daysData[activeDay - 1];

  return (
    <div className="min-h-screen bg-canvas bg-military-grid text-ink pt-24 pb-20 px-4 sm:px-6 lg:px-8">
      <div className="max-w-5xl mx-auto space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-line pb-5">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-mono font-bold tracking-widest uppercase text-accent-gold">
              <Shield className="w-3.5 h-3.5 text-accent-crimson" />
              <span>{t('simulation.kicker')}</span>
            </div>
            <h1 className="text-2xl sm:text-4xl font-black uppercase text-ink font-military mt-1">
              {t('simulation.title')}
            </h1>
            <p className="text-xs sm:text-sm text-ink-muted mt-1">{t('simulation.subtitle')}</p>
          </div>
          <Link
            href="/dashboard"
            className="px-4 py-2 rounded-lg bg-surface border border-line hover:border-line-strong text-ink text-xs font-semibold transition"
          >
            ← {t('common.backDashboard')}
          </Link>
        </div>

        {/* Day 1-4 Switcher */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {daysData.map((d) => {
            const active = activeDay === d.day;
            return (
              <button
                key={d.day}
                type="button"
                onClick={() => {
                  tacticalAudio.playInterfaceClick();
                  setActiveDay(d.day);
                }}
                className={`p-4 rounded-xl border text-left transition ${
                  active
                    ? 'bg-forest text-white border-forest shadow-sm'
                    : 'bg-surface border-line hover:border-line-strong text-ink'
                }`}
              >
                <div className={`text-xs font-mono font-bold ${active ? 'text-gold-400' : 'text-accent-gold'}`}>
                  {t('simulation.dayPrefix', { day: d.day })}
                </div>
                <div className="text-sm font-bold font-military uppercase mt-1 line-clamp-1">
                  {d.title.split(':')[1] || d.title}
                </div>
              </button>
            );
          })}
        </div>

        {/* Active Day Details */}
        <AnimatePresence mode="wait">
          <motion.div
            key={activeDay}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.22 }}
            className="p-6 sm:p-8 rounded-xl bg-surface border border-line-strong space-y-6 shadow-sm"
          >
          <div className="border-b border-line pb-4">
            <div className="text-xs font-mono text-accent-gold font-bold">{currentDay.subtitle}</div>
            <h2 className="text-2xl sm:text-3xl font-black text-ink font-military mt-1">{currentDay.title}</h2>
            <p className="text-xs sm:text-sm text-ink-secondary mt-2 leading-relaxed">{currentDay.description}</p>
          </div>

          <div className="space-y-3">
            <div className="text-xs font-mono text-ink-muted font-bold uppercase">
              {t('simulation.scheduledModules', { day: activeDay })}
            </div>
            {currentDay.modules.map((m, idx) => (
              <div
                key={idx}
                className="p-4 rounded-lg bg-canvas border border-line flex flex-wrap items-center justify-between gap-3 hover:border-line-strong transition"
              >
                <div className="flex items-center gap-3">
                  <span className="w-7 h-7 rounded-md bg-elevated text-accent-gold font-mono text-xs font-bold flex items-center justify-center border border-line">
                    {idx + 1}
                  </span>
                  <span className="text-xs sm:text-sm font-semibold text-ink">{m.name}</span>
                </div>

                <Link
                  href={m.link}
                  onClick={() => tacticalAudio.playInterfaceClick()}
                  className="px-4 py-2 rounded-lg bg-forest hover:opacity-95 text-white text-xs font-bold uppercase tracking-wider inline-flex items-center gap-1.5"
                >
                  <span>{t('simulation.startDrill')}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            ))}
          </div>
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
