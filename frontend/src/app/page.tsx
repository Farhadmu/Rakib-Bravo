'use client';

import React, { useState, useEffect } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Shield,
  Compass,
  Crosshair,
  ArrowRight,
  ChevronRight,
  ChevronDown,
  FileText,
  Check,
  Star,
  Clock,
  Award,
  Square,
  Eye,
  Zap,
  Layers,
  Facebook,
  MapPin,
  Phone,
  Navigation,
} from 'lucide-react';
import { tacticalAudio } from '@/lib/audio';
import { useI18n } from '@/lib/i18n';

const HeroSkyCanvas = dynamic(
  () => import('@/components/world/HeroSkyCanvas').then((m) => m.HeroSkyCanvas),
  { ssr: false }
);

const FALLBACK_COURSES = [
  {
    id: 'course-army-bma',
    title: 'Complete ISSB Preparation Mastery',
    targetForce: 'ALL',
    slug: 'complete-issb-preparation',
    cover: '/world/plates/tri-service-horizon.jpg',
    description:
      'End-to-end 4-day ISSB preparation covering IQ, PPDT, Psychology (WAT/TAT/SRT/SCT), GTO tasks, and Board Interview.',
    regularPrice: 7500,
    discountPrice: 4499,
    validityDays: 120,
    features: ['17 Verbal IQ Sets (Level 1 & 2)', '40 Blurred PPDT Slides', '10×80 WAT, 20 TAT, 60 SRT & SCT'],
  },
  {
    id: 'course-navy-bna',
    title: 'Bangladesh Navy Officer Cadet Course',
    targetForce: 'NAVY',
    slug: 'bangladesh-navy-issb',
    cover: '/world/plates/navy-ocean.jpg',
    description:
      'Specialized maritime reasoning, spatial intelligence drills, and officer personality preparation for BNA.',
    regularPrice: 6000,
    discountPrice: 3499,
    validityDays: 90,
    features: ['Naval Spatial & Pattern Drills', 'Timed 30s PPDT Perception', 'Board Interview Guidance'],
  },
  {
    id: 'course-airforce-bafa',
    title: 'Bangladesh Air Force (BAFA) Course',
    targetForce: 'AIR_FORCE',
    slug: 'bangladesh-air-force-issb',
    cover: '/world/plates/air-force-sky.jpg',
    description:
      'High-speed decision drills, flight psychology readiness, and complete ISSB screening preparation for BAFA.',
    regularPrice: 6000,
    discountPrice: 3499,
    validityDays: 90,
    features: ['Rapid Decision IQ Drills', '15s WAT Flashcard Training', '4-Day ISSB Simulation'],
  },
];

const FALLBACK_TESTIMONIALS = [
  {
    id: 'test-1',
    candidateName: 'Lt. Fahim Chowdhury',
    cadetCourse: '88 BMA Long Course',
    forceSelected: 'Bangladesh Army',
    rating: 5,
    reviewText:
      'Strict timed IQ sets and realistic blurred PPDT drills built the composure I needed to earn my Green Card on the first attempt.',
  },
  {
    id: 'test-2',
    candidateName: 'Sub-Lt. S. M. Rayhan',
    cadetCourse: 'BNA 2024-A Batch',
    forceSelected: 'Bangladesh Navy',
    rating: 5,
    reviewText:
      'Having IQ, PPDT, and all four psychology tests structured cleanly inside one dashboard made daily practice effortless.',
  },
  {
    id: 'test-3',
    candidateName: 'Fg Offr. Nafisa Islam',
    cadetCourse: '80 BAFA Course',
    forceSelected: 'Bangladesh Air Force',
    rating: 5,
    reviewText:
      'The 10-second auto WAT pace and realistic blurred PPDT drills sharpened my spontaneous thinking before board day.',
  },
];

const FALLBACK_FAQS = [
  {
    id: 'faq-1',
    question: 'What is included inside the Candidate ISSB Dashboard?',
    answer:
      'Inside your dashboard under ISSB Course, you get 17 Verbal IQ sets across Level 1 and Level 2 (1,699+ questions), 40 blurred PPDT perception slides with 30s + 4m timers, and the complete Psychology Test suite (10×80 WAT, 20 TAT pictures, 60 mixed EN/বাংলা SRT, and SCT).',
  },
  {
    id: 'faq-2',
    question: 'Can I practice on mobile as well as desktop?',
    answer:
      'Yes. Every test engine, timer, blurred slide, and dashboard menu adapts cleanly across mobile phones, tablets, and desktop screens.',
  },
  {
    id: 'faq-3',
    question: 'How do bKash and Nagad course enrollments unlock?',
    answer:
      'After completing checkout via bKash or Nagad, submit your transaction reference and your enrolled course modules unlock in your portal once verified.',
  },
  {
    id: 'faq-4',
    question: 'Can I try an IQ set before signing up?',
    answer:
      'Yes. IQ Practice Set 1 is open free so you can experience the real exam timer, merit list, and step-by-step explanations right away.',
  },
];

const FALLBACK_FAQS_BN = [
  {
    id: 'faq-bn-1',
    question: 'প্রার্থীর আইএসএসবি ড্যাশবোর্ডে কী কী অন্তর্ভুক্ত রয়েছে?',
    answer:
      'আপনার ড্যাশবোর্ডের আইএসএসবি কোর্সের অধীনে রয়েছে লেভেল ১ ও লেভেল ২ সহ ১৭টি ভার্বাল আইকিউ সেট (১,৬৯৯+ প্রশ্ন), ৪০টি ঝাপসা পিপিডিটি স্লাইড (৩০ সেকেন্ড + ৪ মিনিট টাইমারসহ) এবং পূর্ণাঙ্গ সাইকোলজি স্যুইট (১০×৮০ WAT, ২০টি TAT, ৬০টি মিশ্র SRT ও Incomplete Sentence)।',
  },
  {
    id: 'faq-bn-2',
    question: 'মোবাইল ও ডেস্কটপ উভয় ডিভাইসেই কি অনুশীলন করা যাবে?',
    answer:
      'হ্যাঁ। প্রতিটি পরীক্ষার টাইমার, ঝাপসা স্লাইড, অনুশীলন ইঞ্জিন এবং ড্যাশবোর্ড মোবাইল ফোন, ট্যাবলেট ও ডেস্কটপ স্ক্রিনে সুন্দরভাবে কাজ করে।',
  },
  {
    id: 'faq-bn-3',
    question: 'বিকাশ বা নগদের মাধ্যমে কোর্স কীভাবে আনলক হয়?',
    answer:
      'চেকআউটে বিকাশ বা নগদে পেমেন্ট সম্পন্ন করে ট্রানজেকশন নম্বর জমা দিলে যাচাইয়ের পর আপনার ড্যাশবোর্ডে কোর্সটি সক্রিয় হয়ে যাবে।',
  },
  {
    id: 'faq-bn-4',
    question: 'ভর্তির আগে কি বিনামূল্যে আইকিউ সেট অনুশীলন করা যায়?',
    answer:
      'হ্যাঁ। আইকিউ অনুশীলন সেট-১ সবার জন্য উন্মুক্ত—সরাসরি আসল পরীক্ষার টাইমার, মেরিট র‍্যাংক ও সমাধান অভিজ্ঞতা নিতে পারবেন।',
  },
];

const FORCE_COVERS: Record<string, string> = {
  ALL: '/world/plates/tri-service-horizon.jpg',
  ARMY: '/images/army/army-convoy.jpg',
  NAVY: '/images/navy/navy-fleet.jpg',
  AIR_FORCE: '/images/airforce/airforce-mig29.jpg',
};

const revealUp = {
  initial: { opacity: 0, y: 16 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, amount: 0.15 },
  transition: { duration: 0.45, ease: [0.22, 1, 0.36, 1] as const },
};

export default function HomePage() {
  const { t, dict, lang } = useI18n();
  const [data, setData] = useState<any>(null);
  const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null);
  const [ppdtBlur, setPpdtBlur] = useState(5);
  const [ppdtPreviewIdx, setPpdtPreviewIdx] = useState(0);
  const [studioTab, setStudioTab] = useState<'ppdt' | 'wat' | 'psych'>('ppdt');
  const [watIdx, setWatIdx] = useState(0);
  const [activeWing, setActiveWing] = useState<'ARMY' | 'NAVY' | 'AIR_FORCE'>('ARMY');
  const [activeFaq, setActiveFaq] = useState<number | null>(0);
  const [countdownLeft, setCountdownLeft] = useState<{
    days: number;
    hours: number;
    mins: number;
    secs: number;
  } | null>(null);

  const watPreviewWords =
    lang === 'bn'
      ? [
          { word: 'COURAGE', hint: 'সত্য ও ন্যায়ের পক্ষে দৃঢ় অবস্থান নিতে নৈতিক সাহস সহায়তা করে।' },
          { word: 'DUTY', hint: 'অর্পিত দায়িত্ব নিষ্ঠার সাথে পালন করলে স্থায়ী আস্থা তৈরি হয়।' },
          { word: 'LEADER', hint: 'একজন প্রকৃত নেতা শান্ত উদাহরণের মাধ্যমে দলকে ঐক্যবদ্ধ করেন।' },
        ]
      : [
          { word: 'COURAGE', hint: 'Moral courage helps stand firmly for truth under pressure.' },
          { word: 'DUTY', hint: 'Performing assigned duty sincerely earns lasting trust.' },
          { word: 'LEADER', hint: 'A true leader unites the team through calm example.' },
        ];

  useEffect(() => {
    fetch('/api/home', { credentials: 'include' })
      .then((res) => res.json())
      .then((res) => {
        if (res.success) setData(res);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    const targetIso = data?.cms?.countdownTarget;
    if (!targetIso || !data?.cms?.countdownTitle) {
      setCountdownLeft(null);
      return;
    }
    const tick = () => {
      const diff = new Date(targetIso).getTime() - Date.now();
      if (diff <= 0) {
        setCountdownLeft(null);
        return;
      }
      setCountdownLeft({
        days: Math.floor(diff / (1000 * 60 * 60 * 24)),
        hours: Math.floor((diff / (1000 * 60 * 60)) % 24),
        mins: Math.floor((diff / (1000 * 60)) % 60),
        secs: Math.floor((diff / 1000) % 60),
      });
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [data?.cms?.countdownTarget, data?.cms?.countdownTitle]);

  const handleSound = () => tacticalAudio.playInterfaceClick();

  const stats = data?.stats || {
    totalStudents: 0,
    availableCourses: 0,
    totalQuestions: 1699,
    successfulCandidates: 0,
  };

  const cms = data?.cms || {};
  const heroTitleText =
    lang === 'en' ? cms.heroTitle || t('home.heroHeadline') : t('home.heroHeadline');
  const heroSubtitleText =
    lang === 'en' ? cms.heroSubtitle || t('home.heroSubhead') : t('home.heroSubhead');

  const coursesToDisplay =
    data?.featuredCourses && data.featuredCourses.length > 0
      ? data.featuredCourses.slice(0, 3)
      : FALLBACK_COURSES;
  const testimonialsToDisplay =
    data?.testimonials && data.testimonials.length > 0
      ? data.testimonials.slice(0, 3)
      : FALLBACK_TESTIMONIALS;
  const faqsToDisplay =
    lang === 'bn'
      ? FALLBACK_FAQS_BN
      : data?.faqs && data.faqs.length > 0
        ? data.faqs.slice(0, 5)
        : FALLBACK_FAQS;

  const wingPillars = [
    {
      key: 'ARMY' as const,
      icon: Shield,
      image: '/images/army/army-marksman.jpg',
      badge: 'BMA',
      data: dict.forces.army,
    },
    {
      key: 'NAVY' as const,
      icon: Compass,
      image: '/images/navy/navy-fleet.jpg',
      badge: 'BNA',
      data: dict.forces.navy,
    },
    {
      key: 'AIR_FORCE' as const,
      icon: Crosshair,
      image: '/images/airforce/airforce-mig29.jpg',
      badge: 'BAFA',
      data: dict.forces.airforce,
    },
  ];

  const activeWingObj = wingPillars.find((w) => w.key === activeWing) || wingPillars[0];
  const ActiveWingIcon = activeWingObj.icon;

  return (
    <div className="bg-canvas text-ink selection:bg-accent-goldBg/30 overflow-x-hidden">
      {/* ========================================================================
          1. FULL-BLEED CINEMATIC HERO STAGE (Call of Duty Editorial Architecture)
          ======================================================================== */}
      <section className="relative min-h-[78vh] lg:min-h-[84vh] flex items-center pt-24 pb-16 sm:pt-28 sm:pb-20 overflow-hidden border-b border-line">
        {/* Background Visual Plate */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/world/plates/army-highlands.jpg"
          alt="Bangladesh Defence Forces Mountain Highlands"
          className="absolute inset-0 w-full h-full object-cover object-center scale-[1.02]"
        />

        {/* Subtle Real-Time HDRI + NASA Aircraft Sky Pass */}
        <HeroSkyCanvas />

        {/* Controlled Readability Vignette (Dark vignette on Dark mode, Crisp Ivory left-fade on Daylight mode) */}
        <div
          aria-hidden="true"
          className="
            absolute inset-0 z-[3] pointer-events-none
            bg-gradient-to-r from-canvas/[0.97] via-canvas/[0.88] to-canvas/60 sm:to-canvas/25
            dark:from-[#090B0D]/95 dark:via-[#090B0D]/80 dark:to-[#090B0D]/45 sm:dark:to-[#090B0D]/20
          "
        />
        <div
          aria-hidden="true"
          className="
            absolute inset-x-0 bottom-0 h-32 z-[3] pointer-events-none
            bg-gradient-to-t from-canvas to-transparent
          "
        />

        {/* Hero Typography & Rectangular Gold Actions */}
        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
            className="max-w-2xl space-y-5"
          >
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded bg-surface/90 dark:bg-black/60 backdrop-blur-md border border-line-strong text-[11px] font-mono uppercase tracking-[0.18em] text-accent-gold font-bold">
              <span className="w-1.5 h-1.5 bg-accent-goldBg shrink-0" />
              <span>{t('home.eyebrow')}</span>
            </div>

            <h1 className="font-military text-4xl sm:text-6xl lg:text-[4.25rem] font-bold uppercase tracking-tight leading-[0.98] text-ink drop-shadow-sm">
              {heroTitleText}
            </h1>

            <p className="text-base sm:text-lg text-ink-secondary max-w-xl leading-relaxed font-medium">
              {heroSubtitleText}
            </p>

            {countdownLeft && cms.countdownTitle && (
              <div className="inline-flex flex-wrap items-center gap-2.5 px-3.5 py-2 rounded bg-surface/95 dark:bg-surface border border-accent-gold/50 text-xs shadow-sm">
                <Clock className="w-3.5 h-3.5 text-accent-gold shrink-0" />
                <span className="font-bold uppercase tracking-wider text-ink">
                  {cms.countdownTitle}
                </span>
                <span className="font-mono font-bold text-accent-gold">
                  {countdownLeft.days}D {countdownLeft.hours}H {countdownLeft.mins}M{' '}
                  {countdownLeft.secs}S
                </span>
              </div>
            )}

            <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-3 pt-2">
              <Link
                href="/dashboard"
                onClick={handleSound}
                className="inline-flex items-center justify-center gap-2.5 px-7 py-3.5 rounded bg-accent-goldBg text-accent-goldInk font-bold uppercase tracking-wider text-xs sm:text-sm hover:brightness-105 transition-all shadow-lg"
              >
                <span>{t('home.ctaPrimary')}</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/exam/iq"
                onClick={handleSound}
                className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded bg-surface/95 dark:bg-black/65 border border-line-strong hover:border-accent-gold text-ink font-bold uppercase tracking-wider text-xs sm:text-sm transition-colors"
              >
                <span>{t('home.ctaFreeTest')}</span>
                <ChevronRight className="w-4 h-4 text-accent-gold" />
              </Link>
              <a
                href={cms.facebookLink || 'https://www.facebook.com/share/1bsgnmdu2m/'}
                target="_blank"
                rel="noopener noreferrer"
                onClick={handleSound}
                className="inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded bg-[#1877F2]/15 hover:bg-[#1877F2]/25 border border-[#1877F2]/40 text-ink dark:text-white font-bold uppercase tracking-wider text-xs sm:text-sm transition-colors backdrop-blur-md"
              >
                <Facebook className="w-4 h-4 text-[#1877F2]" />
                <span>{lang === 'bn' ? 'ফেসবুক পেজ' : 'Facebook Page'}</span>
              </a>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Slim Merit Marquee Bar (matches 00:05 press/metrics bar) */}
      <section className="bg-surface border-b border-line">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 items-center text-center sm:text-left">
            {[
              { value: `${stats.totalQuestions}+`, label: t('home.statsSection.questions') },
              { value: '40', label: t('home.metrics.ppdtSlides') },
              { value: '4', label: t('home.metrics.psychSuites') },
              {
                value: `${stats.successfulCandidates > 0 ? stats.successfulCandidates : 3}+`,
                label: t('home.statsSection.greenCards'),
              },
            ].map((item) => (
              <div
                key={item.label}
                className="flex flex-col sm:flex-row sm:items-baseline justify-center lg:justify-start gap-1 sm:gap-2.5"
              >
                <span className="font-military text-2xl sm:text-3xl font-bold text-accent-gold">
                  {item.value}
                </span>
                <span className="text-[11px] font-mono uppercase tracking-widest text-ink-secondary font-semibold">
                  {item.label}
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ========================================================================
          2. FEATURED MODULES BENTO + VERTICAL ACADEMY INTEL STACK (matches 00:05-00:07)
          ======================================================================== */}
      <section className="py-12 sm:py-16 lg:py-20 bg-canvas">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
            {/* Left 8 Columns: 1 Hero Visual Feature Card + 2 Tactical Module Cards */}
            <div className="lg:col-span-8 space-y-5">
              {/* Featured Top Visual Card */}
              <motion.div
                {...revealUp}
                className="group relative rounded overflow-hidden border border-line-strong bg-[#0B0D0F] min-h-[300px] sm:min-h-[360px] flex items-end shadow-xl"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/world/plates/tri-service-horizon.jpg"
                  alt="ISSB Full Simulation"
                  className="absolute inset-0 w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#090B0D] via-[#090B0D]/60 to-transparent" />
                <div className="relative z-10 p-6 sm:p-8 max-w-xl space-y-3 text-white">
                  <span className="text-[10px] font-mono uppercase tracking-[0.2em] text-[#F2BA1D] font-bold block">
                    {t('home.aboutSection.kicker')}
                  </span>
                  <h2 className="font-military text-2xl sm:text-4xl font-bold uppercase tracking-tight leading-none text-white">
                    {t('home.aboutSection.title')}
                  </h2>
                  <p className="text-xs sm:text-sm text-gray-200 leading-relaxed">
                    {t('home.aboutSection.lead')}
                  </p>
                  <Link
                    href="/simulation"
                    onClick={handleSound}
                    className="inline-flex items-center gap-2 pt-1 text-xs font-bold uppercase tracking-wider text-white hover:text-[#F2BA1D] transition-colors"
                  >
                    <span>{t('home.methodologySection.openPortal')}</span>
                    <Square className="w-2.5 h-2.5 fill-[#F2BA1D] text-[#F2BA1D]" />
                  </Link>
                </div>
              </motion.div>

              {/* Two Side-by-Side Image Module Cards Below */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                {[
                  {
                    tag: 'DAY 01 · STAGE B',
                    title: dict.home.methodologySection.stages[1].title,
                    desc: dict.home.methodologySection.stages[1].meta,
                    img: '/world/plates/navy-ocean.jpg',
                    href: '/practice/ppdt',
                    cta: dict.footer.ppdtStudio,
                  },
                  {
                    tag: 'DAY 02 · BATTERY',
                    title: dict.home.methodologySection.stages[2].title,
                    desc: dict.home.methodologySection.stages[2].meta,
                    img: '/world/plates/air-force-sky.jpg',
                    href: '/practice/psychology',
                    cta: dict.footer.psychSuite,
                  },
                ].map((card) => (
                  <Link
                    key={card.title}
                    href={card.href}
                    onClick={handleSound}
                    className="group relative rounded overflow-hidden border border-line-strong bg-[#0B0D0F] min-h-[240px] flex items-end shadow-lg"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={card.img}
                      alt={card.title}
                      className="absolute inset-0 w-full h-full object-cover group-hover:scale-[1.04] transition-transform duration-500"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#090B0D] via-[#090B0D]/65 to-transparent" />
                    <div className="relative z-10 p-5 sm:p-6 space-y-2 text-white w-full">
                      <div className="text-[10px] font-mono uppercase tracking-[0.18em] text-[#F2BA1D] font-bold">
                        {card.tag}
                      </div>
                      <h3 className="font-military text-2xl font-bold uppercase tracking-tight text-white">
                        {card.title}
                      </h3>
                      <p className="text-xs text-gray-300">{card.desc}</p>
                      <div className="inline-flex items-center gap-2 pt-1 text-[11px] font-bold uppercase tracking-wider text-white group-hover:text-[#F2BA1D] transition-colors">
                        <span>{card.cta}</span>
                        <Square className="w-2.5 h-2.5 fill-[#F2BA1D] text-[#F2BA1D]" />
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            </div>

            {/* Right 4 Columns: "TRAINING SEQUENCE" Vertical Intel Feed (matches COD INTEL column) */}
            <aside className="lg:col-span-4 bg-surface border border-line-strong rounded p-5 sm:p-6 shadow-md space-y-5">
              <div className="border-b border-line pb-4">
                <span className="text-[10px] font-mono uppercase tracking-[0.2em] text-accent-gold font-bold block">
                  {t('home.methodologySection.kicker')}
                </span>
                <h2 className="font-military text-3xl sm:text-4xl font-bold uppercase leading-[0.95] text-ink mt-1">
                  {t('home.methodologySection.title')}
                </h2>
              </div>

              <div className="divide-y divide-line">
                {dict.home.methodologySection.stages.map((stage, idx) => (
                  <Link
                    key={stage.title}
                    href={stage.href}
                    onClick={handleSound}
                    className="group py-4 first:pt-1 flex items-start gap-3.5"
                  >
                    <div className="w-20 h-14 rounded overflow-hidden shrink-0 border border-line bg-[#0B0D0F] relative">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={
                          idx === 0
                            ? '/world/plates/army-highlands.jpg'
                            : idx === 1
                              ? '/world/plates/navy-ocean.jpg'
                              : idx === 2
                                ? '/world/plates/air-force-sky.jpg'
                                : '/world/plates/tri-service-horizon.jpg'
                        }
                        alt={stage.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-[10px] font-mono uppercase tracking-wider text-accent-gold font-bold">
                        {stage.step}
                      </div>
                      <h3 className="text-sm font-bold text-ink group-hover:text-accent-gold transition-colors leading-snug mt-0.5">
                        {stage.title}
                      </h3>
                      <p className="text-xs text-ink-muted line-clamp-2 mt-0.5">{stage.meta}</p>
                    </div>
                  </Link>
                ))}
              </div>

              <Link
                href="/papers"
                onClick={handleSound}
                className="w-full inline-flex items-center justify-center gap-2 py-3 rounded border border-line-strong bg-elevated hover:border-accent-gold text-xs font-bold uppercase tracking-wider text-ink transition-colors"
              >
                <FileText className="w-3.5 h-3.5 text-accent-gold" />
                <span>{dict.nav.papers}</span>
              </Link>
            </aside>
          </div>
        </div>
      </section>

      {/* ========================================================================
          3. TRI-SERVICE 3-COLUMN VERTICAL DOSSIER PILLARS (matches 00:24-00:25 Vault strip)
          ======================================================================== */}
      <section id="forces" className="bg-surface border-y border-line">
        {/* Top Accent Banner */}
        <div className="bg-accent-goldBg text-accent-goldInk py-2.5 px-4 text-center">
          <div className="max-w-7xl mx-auto flex items-center justify-center gap-3 text-xs font-military font-bold uppercase tracking-[0.22em]">
            <span>{t('home.forcesSection.kicker')}</span>
            <span className="hidden sm:inline">·</span>
            <span className="hidden sm:inline">{t('common.brandTagline')}</span>
          </div>
        </div>

        {/* 3 Full-Height Interactive Wing Columns */}
        <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-white/15">
          {wingPillars.map((wing) => {
            const active = activeWing === wing.key;
            return (
              <button
                key={wing.key}
                type="button"
                onClick={() => {
                  handleSound();
                  setActiveWing(wing.key);
                }}
                className={`group relative h-72 sm:h-80 md:h-[380px] text-left overflow-hidden cursor-pointer transition-all ${
                  active ? 'ring-2 ring-inset ring-[#F2BA1D]' : ''
                }`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={wing.image}
                  alt={wing.data.title}
                  className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
                <div
                  className={`absolute inset-0 transition-opacity duration-300 ${
                    active
                      ? 'bg-gradient-to-t from-[#090B0D]/95 via-[#090B0D]/45 to-[#090B0D]/20'
                      : 'bg-gradient-to-t from-[#090B0D]/95 via-[#090B0D]/60 to-[#090B0D]/35 group-hover:via-[#090B0D]/45'
                  }`}
                />
                <div className="relative z-10 h-full p-6 sm:p-7 flex flex-col justify-between text-white">
                  <div className="flex items-center justify-between">
                    <span className="px-2.5 py-1 rounded bg-black/65 border border-white/20 text-[10px] font-mono uppercase tracking-[0.18em] text-[#F2BA1D] font-bold">
                      {wing.data.code}
                    </span>
                    <wing.icon
                      className={`w-5 h-5 ${active ? 'text-[#F2BA1D]' : 'text-white/70'}`}
                    />
                  </div>
                  <div>
                    <div className="text-[11px] font-mono uppercase tracking-wider text-gray-300">
                      {wing.data.subtitle}
                    </div>
                    <h3 className="font-military text-3xl sm:text-4xl font-bold uppercase tracking-tight text-white mt-1">
                      {wing.data.title}
                    </h3>
                    <div className="mt-3 inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#F2BA1D]">
                      <span>{active ? wing.data.cta : t('home.forcesSection.exploreTrack')}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </div>
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Active Wing Expanded Syllabus Dossier Bar (Solid High-Contrast Background) */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeWing}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.22 }}
              className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center"
            >
              <div className="lg:col-span-4 space-y-2">
                <div className="inline-flex items-center gap-2 text-[11px] font-mono uppercase tracking-widest text-accent-gold font-bold">
                  <ActiveWingIcon className="w-4 h-4" />
                  <span>{activeWingObj.data.focusTitle}</span>
                </div>
                <h3 className="font-military text-2xl sm:text-3xl font-bold uppercase text-ink">
                  {activeWingObj.data.title}
                </h3>
                <p className="text-xs font-mono text-ink-muted">{activeWingObj.data.qualities}</p>
                {activeWing === 'ARMY' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2">
                    <div className="relative aspect-[16/9] rounded overflow-hidden border border-line-strong">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src="/images/army/army-jungle.jpg"
                        alt="Bangladesh Army Jungle Tactical Patrol"
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="relative aspect-[16/9] rounded overflow-hidden border border-line-strong">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src="/images/army/army-convoy.jpg"
                        alt="Bangladesh Army Tactical Convoy"
                        className="w-full h-full object-cover"
                      />
                    </div>
                  </div>
                )}
                {activeWing === 'NAVY' && (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-2">
                    <div className="relative aspect-[16/10] sm:aspect-[4/3] rounded overflow-hidden border border-line-strong">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src="/images/navy/navy-parade.jpg"
                        alt="Bangladesh Navy Academy Parade"
                        className="w-full h-full object-cover object-top"
                      />
                    </div>
                    <div className="relative aspect-[16/10] sm:aspect-[4/3] rounded overflow-hidden border border-line-strong">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src="/images/navy/navy-swads-deck.jpg"
                        alt="Bangladesh Navy SWADS Flight Deck"
                        className="w-full h-full object-cover object-top"
                      />
                    </div>
                    <div className="relative aspect-[16/10] sm:aspect-[4/3] rounded overflow-hidden border border-line-strong">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src="/images/navy/navy-swads-pair.jpg"
                        alt="Bangladesh Navy SWADS Tactical Pair"
                        className="w-full h-full object-cover object-top"
                      />
                    </div>
                  </div>
                )}
                {activeWing === 'AIR_FORCE' && (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-2">
                    <div className="relative aspect-[16/10] sm:aspect-[4/3] rounded overflow-hidden border border-line-strong">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src="/images/airforce/airforce-pilots.jpg"
                        alt="Bangladesh Air Force Pilots Formation"
                        className="w-full h-full object-cover object-top"
                      />
                    </div>
                    <div className="relative aspect-[16/10] sm:aspect-[4/3] rounded overflow-hidden border border-line-strong">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src="/images/airforce/airforce-cockpit.jpg"
                        alt="Bangladesh Air Force Pilot in Cockpit"
                        className="w-full h-full object-cover object-top"
                      />
                    </div>
                    <div className="relative aspect-[16/10] sm:aspect-[4/3] rounded overflow-hidden border border-line-strong">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src="/images/airforce/airforce-nvg.jpg"
                        alt="Bangladesh Air Force Pilot NVG Readiness"
                        className="w-full h-full object-cover object-top"
                      />
                    </div>
                  </div>
                )}
              </div>

              <div className="lg:col-span-5 space-y-2">
                {activeWingObj.data.focusItems.map((item) => (
                  <div key={item} className="flex items-start gap-2.5 text-sm text-ink-secondary">
                    <Check className="w-4 h-4 text-accent-gold shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </div>
                ))}
              </div>

              <div className="lg:col-span-3 flex flex-col sm:flex-row lg:flex-col gap-2.5 lg:items-end">
                <Link
                  href={`/courses?force=${activeWing}`}
                  onClick={handleSound}
                  className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded bg-accent-goldBg text-accent-goldInk font-bold uppercase tracking-wider text-xs hover:brightness-105 transition-all"
                >
                  <span>{activeWingObj.data.cta}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
                <Link
                  href="/forces"
                  onClick={handleSound}
                  className="inline-flex items-center justify-center text-xs font-bold uppercase tracking-wider text-accent-gold hover:underline py-1"
                >
                  {t('home.forcesSection.exploreForcesPage')}
                </Link>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </section>

      {/* ========================================================================
          4. TWO ALTERNATING INTERACTIVE FEATURE SHOWCASES (matches 00:26-00:28 split blocks)
          ======================================================================== */}
      <section className="py-12 sm:py-16 lg:py-20 bg-canvas">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          {/* Showcase A: Visual Left + Interactive IQ Drill Panel Right */}
          <motion.div
            {...revealUp}
            className="grid grid-cols-1 lg:grid-cols-12 rounded overflow-hidden border border-line-strong bg-surface shadow-xl"
          >
            <div className="lg:col-span-6 relative min-h-[260px] lg:min-h-[380px] bg-[#0B0D0F]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/world/plates/navy-ocean.jpg"
                alt="Maritime Tactical Readiness"
                className="absolute inset-0 w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#090B0D]/90 via-transparent to-transparent lg:bg-gradient-to-r lg:from-transparent lg:to-[#090B0D]/40" />
              <div className="relative z-10 h-full p-6 sm:p-8 flex flex-col justify-end text-white">
                <span className="inline-block w-fit px-2 py-0.5 bg-[#F2BA1D] text-[#090B0D] text-[10px] font-mono font-bold uppercase tracking-wider">
                  {t('home.workbench.iqTag')}
                </span>
                <h3 className="font-military text-3xl sm:text-4xl font-bold uppercase mt-2">
                  {dict.home.methodologySection.stages[0].title}
                </h3>
                <p className="text-xs sm:text-sm text-gray-200 mt-1 max-w-md">
                  {dict.home.methodologySection.stages[0].desc}
                </p>
              </div>
            </div>

            <div className="lg:col-span-6 p-6 sm:p-9 lg:p-10 flex flex-col justify-center space-y-5 bg-surface">
              <div className="text-xs font-mono uppercase tracking-[0.18em] text-accent-gold font-bold">
                {t('home.workbench.header')} · IQ DRILL
              </div>
              <p className="text-base sm:text-lg font-bold text-ink leading-relaxed">
                {t('home.workbench.iqQuestion')}
              </p>

              <div className="grid grid-cols-4 gap-2.5">
                {[59, 78, 79, 81].map((opt, idx) => {
                  const picked = selectedAnswer === idx;
                  const isCorrect = idx === 2;
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => {
                        handleSound();
                        setSelectedAnswer(idx);
                      }}
                      className={`py-3 rounded border text-sm font-mono font-bold transition-all cursor-pointer ${
                        picked
                          ? isCorrect
                            ? 'border-accent-emerald bg-accent-emerald/15 text-accent-emerald'
                            : 'border-accent-crimson bg-accent-crimson/15 text-accent-crimson'
                          : 'border-line-strong bg-elevated hover:border-accent-gold text-ink'
                      }`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>

              {selectedAnswer !== null && (
                <div className="text-xs font-medium text-accent-emerald bg-accent-emerald/10 border border-accent-emerald/30 rounded px-3.5 py-2.5">
                  {t('home.workbench.iqRule')}
                </div>
              )}

              <div className="pt-2">
                <Link
                  href="/exam/iq"
                  onClick={handleSound}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded bg-accent-goldBg text-accent-goldInk font-bold uppercase tracking-wider text-xs hover:brightness-105 transition-all"
                >
                  <span>{t('home.ctaFreeTest')}</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>
          </motion.div>

          {/* Showcase B: Next-Level Interactive PPDT & Psychology Lab Left, Aviation Command Right */}
          <motion.div
            {...revealUp}
            className="grid grid-cols-1 lg:grid-cols-12 rounded-xl overflow-hidden border border-line-strong bg-surface shadow-xl"
          >
            <div className="lg:col-span-7 p-5 sm:p-8 lg:p-9 flex flex-col justify-between space-y-5 bg-surface order-2 lg:order-1">
              {/* Studio Telemetry Header + Tab Switcher */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-line pb-4">
                <div>
                  <span className="text-[10px] font-mono uppercase tracking-[0.22em] text-accent-gold font-bold">
                    {t('home.workbench.studioKicker')}
                  </span>
                  <div className="text-xs font-mono text-ink-muted mt-0.5">
                    {studioTab === 'ppdt'
                      ? `${lang === 'bn' ? 'স্লাইড' : 'SLIDE'} #0${ppdtPreviewIdx + 1} / 40 · 30S`
                      : studioTab === 'wat'
                        ? t('home.workbench.watTag')
                        : t('home.workbench.psychDeckTitle')}
                  </div>
                </div>

                <div className="inline-flex p-1 rounded-lg bg-elevated border border-line self-start sm:self-auto">
                  {(
                    [
                      { id: 'ppdt', label: t('home.workbench.tabs.ppdt'), icon: Eye },
                      { id: 'wat', label: t('home.workbench.tabs.wat'), icon: Zap },
                      { id: 'psych', label: t('home.workbench.tabs.psych'), icon: Layers },
                    ] as const
                  ).map((item) => {
                    const Icon = item.icon;
                    const active = studioTab === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          handleSound();
                          setStudioTab(item.id);
                        }}
                        className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-md text-[11px] font-mono font-bold transition-all cursor-pointer ${
                          active
                            ? 'bg-forest text-white shadow-sm'
                            : 'text-ink-muted hover:text-ink'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5" />
                        <span>{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Interactive Tab Stage */}
              <AnimatePresence mode="wait">
                {studioTab === 'ppdt' && (
                  <motion.div
                    key="studio-ppdt"
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.18 }}
                    className="space-y-4"
                  >
                    <div className="relative h-52 sm:h-60 rounded-lg overflow-hidden border border-line-strong bg-[#090B0D]">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={`/images/ppdt/ppdt-0${ppdtPreviewIdx + 1}.jpg`}
                        alt={`ISSB PPDT Projection Slide #0${ppdtPreviewIdx + 1}`}
                        className="w-full h-full object-cover transition-all duration-300 scale-[1.03]"
                        style={{ filter: `blur(${ppdtBlur}px)` }}
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/35 pointer-events-none" />

                      {/* Top Projection Telemetry */}
                      <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2 text-[10px] font-mono uppercase tracking-wider text-white">
                        <span className="px-2 py-1 rounded bg-black/65 backdrop-blur-sm border border-white/15 text-[#F2BA1D] font-bold">
                          SLIDE #0{ppdtPreviewIdx + 1} / 40
                        </span>
                        <span className="px-2 py-1 rounded bg-black/65 backdrop-blur-sm border border-white/15 text-gray-200 font-bold">
                          BLUR {ppdtBlur}PX
                        </span>
                      </div>

                      {/* Bottom Protagonist Box & Sample Switcher */}
                      <div className="absolute bottom-3 left-3 right-3 flex flex-wrap items-center justify-between gap-2">
                        <span className="px-2.5 py-1 rounded bg-black/75 backdrop-blur-sm border border-[#F2BA1D]/40 text-[11px] font-mono text-white">
                          {t('home.workbench.protagonistLabel')}
                        </span>
                        <div className="flex items-center gap-1.5">
                          {[0, 1, 2].map((sIdx) => (
                            <button
                              key={sIdx}
                              type="button"
                              onClick={() => {
                                handleSound();
                                setPpdtPreviewIdx(sIdx);
                              }}
                              className={`px-2 py-1 rounded text-[10px] font-mono font-bold border transition cursor-pointer ${
                                ppdtPreviewIdx === sIdx
                                  ? 'bg-[#F2BA1D] text-[#090B0D] border-[#F2BA1D]'
                                  : 'bg-black/65 text-gray-200 border-white/20 hover:border-white/50'
                              }`}
                            >
                              0{sIdx + 1}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>

                    <div className="p-3.5 rounded-lg bg-elevated/70 border border-line flex flex-col sm:flex-row sm:items-center gap-3">
                      <div className="flex items-center justify-between sm:justify-start gap-2 min-w-fit">
                        <label className="text-xs font-semibold text-ink">
                          {t('home.workbench.ppdtHazeLabel')}
                        </label>
                        <span className="text-[11px] font-mono font-bold text-accent-gold px-2 py-0.5 rounded bg-surface border border-line">
                          {ppdtBlur}px
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={9}
                        value={ppdtBlur}
                        onChange={(e) => setPpdtBlur(Number(e.target.value))}
                        className="w-full accent-gold-500 cursor-pointer"
                      />
                    </div>
                  </motion.div>
                )}

                {studioTab === 'wat' && (
                  <motion.div
                    key="studio-wat"
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.18 }}
                    className="space-y-4"
                  >
                    <div className="p-6 sm:p-8 rounded-lg bg-[#0B0D0F] border border-line-strong text-white flex flex-col items-center justify-center text-center min-h-[208px] space-y-3">
                      <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-[10px] font-mono uppercase tracking-[0.2em] text-[#F2BA1D] font-bold">
                        <Clock className="w-3 h-3" />
                        <span>10S AUTO FLASH · SET 01 / 10</span>
                      </div>
                      <div className="font-military text-4xl sm:text-5xl font-black tracking-[0.12em] text-white">
                        {watPreviewWords[watIdx].word}
                      </div>
                      <p className="text-xs text-gray-300 max-w-md">
                        <strong className="text-[#F2BA1D]">{t('home.workbench.watSamplePrefix')} </strong>
                        {watPreviewWords[watIdx].hint}
                      </p>
                    </div>
                    <div className="flex items-center justify-between gap-3 p-3.5 rounded-lg bg-elevated/70 border border-line">
                      <span className="text-xs text-ink-secondary font-medium">
                        {t('home.workbench.watTag')}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          handleSound();
                          setWatIdx((prev) => (prev + 1) % watPreviewWords.length);
                        }}
                        className="px-3 py-1.5 rounded bg-forest text-white text-xs font-bold hover:opacity-90 transition cursor-pointer shrink-0"
                      >
                        {t('home.workbench.watNext')}
                      </button>
                    </div>
                  </motion.div>
                )}

                {studioTab === 'psych' && (
                  <motion.div
                    key="studio-psych"
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.18 }}
                    className="space-y-3"
                  >
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div className="p-4 rounded-lg bg-elevated border border-line space-y-1.5">
                        <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-accent-gold">
                          TAT
                        </span>
                        <div className="font-military text-lg font-bold text-ink">20 Plates</div>
                        <p className="text-xs text-ink-muted">
                          {lang === 'bn'
                            ? '২০টি টিএটি প্লেট, ম্যানুয়াল নেভিগেশন ও ৪ মিনিটের স্টোরি টাইমার।'
                            : '20 archival thematic plates with manual navigation & 4m timer.'}
                        </p>
                      </div>
                      <div className="p-4 rounded-lg bg-elevated border border-line space-y-1.5">
                        <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-accent-emerald">
                          SRT
                        </span>
                        <div className="font-military text-lg font-bold text-ink">60 Mixed</div>
                        <p className="text-xs text-ink-muted">
                          {lang === 'bn'
                            ? '৩০টি বাংলা ও ৩০টি ইংরেজি আইএসএসবি মানদণ্ডের বাস্তব পরিস্থিতি।'
                            : '30 Bangla + 30 English real-life command dilemmas with countdown.'}
                        </p>
                      </div>
                      <div className="p-4 rounded-lg bg-elevated border border-line space-y-1.5">
                        <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-accent-gold">
                          SCT
                        </span>
                        <div className="font-military text-lg font-bold text-ink">10 × 25</div>
                        <p className="text-xs text-ink-muted">
                          {lang === 'bn'
                            ? '৫ সেট বাংলা ও ৫ সেট ইংরেজি (প্রতি সেটে ২৫টি অসম্পূর্ণ বাক্য)।'
                            : '5 Bangla + 5 English sets with 25 stems per set & elapsed clock.'}
                        </p>
                      </div>
                    </div>
                    <div className="p-3.5 rounded-lg bg-forest-soft border border-accent-emerald/30 text-xs text-accent-emerald font-medium">
                      {t('home.workbench.psychDeckSub')}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Quick Preview Strip + Direct Studio Links */}
              <div className="pt-3 border-t border-line flex flex-wrap items-center justify-between gap-3">
                <Link
                  href="/practice/ppdt"
                  onClick={handleSound}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-accent-goldBg text-accent-goldInk text-xs font-bold uppercase tracking-wider hover:brightness-105 transition"
                >
                  <span>{t('home.workbench.openPpdtBtn')}</span>
                </Link>
                <Link
                  href="/practice/psychology"
                  onClick={handleSound}
                  className="text-xs font-mono font-bold text-accent-gold hover:underline uppercase tracking-wider"
                >
                  {t('home.workbench.openPsychBtn')}
                </Link>
              </div>
            </div>

            <div className="lg:col-span-5 relative min-h-[280px] lg:min-h-[420px] bg-[#0B0D0F] order-1 lg:order-2">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/world/plates/air-force-sky.jpg"
                alt="Air Force High-Altitude Aviation"
                className="absolute inset-0 w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#090B0D] via-[#090B0D]/70 to-[#090B0D]/25" />
              <div className="relative z-10 h-full p-6 sm:p-8 flex flex-col justify-end text-white space-y-3">
                <span className="inline-block w-fit px-2.5 py-0.5 rounded bg-[#F2BA1D] text-[#090B0D] text-[10px] font-mono font-bold uppercase tracking-wider">
                  {t('home.workbench.studioKicker')}
                </span>
                <h3 className="font-military text-3xl sm:text-4xl font-bold uppercase leading-[1.05]">
                  {t('home.workbench.studioTitle')}
                </h3>
                <p className="text-xs sm:text-sm text-gray-200 leading-relaxed">
                  {t('home.workbench.studioSubtitle')}
                </p>
                <div className="pt-2 space-y-1.5 text-[11px] font-mono text-gray-200 border-t border-white/15">
                  <div className="flex items-center gap-2">
                    <Check className="w-3.5 h-3.5 text-[#2FB673] shrink-0" />
                    <span>{dict.home.featuresSection.items[1].title}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Check className="w-3.5 h-3.5 text-[#2FB673] shrink-0" />
                    <span>{dict.home.featuresSection.items[2].title}</span>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* ========================================================================
          5. COURSE EDITION PORTRAIT GRID (matches 00:08-00:09 "GET THE GAME" row)
          ======================================================================== */}
      <section id="courses" className="py-12 sm:py-16 lg:py-20 bg-surface border-y border-line">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-line pb-5">
            <div>
              <span className="text-[11px] font-mono uppercase tracking-[0.2em] text-accent-gold font-bold">
                {t('home.coursesSection.kicker')}
              </span>
              <h2 className="font-military text-3xl sm:text-4xl lg:text-5xl font-bold uppercase tracking-tight text-ink mt-1">
                {t('home.coursesSection.title')}
              </h2>
            </div>
            <Link
              href="/courses"
              onClick={handleSound}
              className="text-xs font-bold uppercase tracking-wider text-accent-gold hover:underline shrink-0"
            >
              {t('home.coursesSection.viewAll')}
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {coursesToDisplay.map((course: any, idx: number) => {
              const featList: string[] = Array.isArray(course.features)
                ? course.features
                : typeof course.features === 'string'
                  ? JSON.parse(course.features || '[]')
                  : [];
              const coverImg =
                course.cover || FORCE_COVERS[course.targetForce] || FORCE_COVERS.ALL;
              return (
                <motion.article
                  key={course.id}
                  {...revealUp}
                  transition={{ duration: 0.4, delay: idx * 0.05 }}
                  className="rounded border border-line-strong bg-canvas overflow-hidden flex flex-col justify-between shadow-lg hover:border-accent-gold transition-colors"
                >
                  <div>
                    <div className="relative aspect-[16/10] bg-[#0B0D0F] overflow-hidden">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={coverImg}
                        alt={course.title}
                        className="w-full h-full object-cover hover:scale-105 transition-transform duration-500"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-[#090B0D]/85 via-transparent to-transparent" />
                      <div className="absolute bottom-3 left-4 right-4 flex items-center justify-between text-[10px] font-mono uppercase tracking-wider text-white font-bold">
                        <span className="px-2 py-0.5 bg-[#F2BA1D] text-[#090B0D]">
                          {course.targetForce || 'ALL'}
                        </span>
                        <span>
                          {course.validityDays || 90} {t('common.days')}
                        </span>
                      </div>
                    </div>

                    <div className="p-5 sm:p-6 space-y-3">
                      <h3 className="font-military text-2xl font-bold uppercase text-ink leading-tight">
                        {course.title}
                      </h3>
                      <p className="text-xs sm:text-sm text-ink-secondary leading-relaxed line-clamp-2">
                        {course.description}
                      </p>
                      <div className="pt-2 space-y-1.5 border-t border-line">
                        {featList.slice(0, 3).map((feat: string) => (
                          <div
                            key={feat}
                            className="flex items-center gap-2 text-xs text-ink-secondary"
                          >
                            <Check className="w-3.5 h-3.5 text-accent-gold shrink-0" />
                            <span>{feat}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="px-5 sm:px-6 pb-5 sm:pb-6 pt-3 border-t border-line flex flex-wrap items-center justify-between gap-3">
                    <div className="shrink-0">
                      {course.regularPrice > (course.discountPrice ?? course.regularPrice) && (
                        <div className="text-[11px] text-ink-muted line-through whitespace-nowrap">
                          {course.regularPrice} {t('common.bdt')}
                        </div>
                      )}
                      <div className="font-military text-2xl font-bold text-ink whitespace-nowrap">
                        {course.discountPrice ?? course.regularPrice}{' '}
                        <span className="text-xs font-mono text-accent-gold">
                          {t('common.bdt')}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <Link
                        href={`/courses/${course.slug || course.id}`}
                        onClick={handleSound}
                        className="px-3 py-2 rounded border border-line-strong bg-surface hover:border-accent-gold text-[11px] font-bold uppercase tracking-wider text-ink transition-colors whitespace-nowrap"
                      >
                        {t('home.coursesSection.curriculumBtn')}
                      </Link>
                      <Link
                        href={`/checkout?courseId=${course.id}`}
                        onClick={handleSound}
                        className="px-4 py-2 rounded bg-accent-goldBg text-accent-goldInk font-bold uppercase tracking-wider text-[11px] hover:brightness-105 transition-all whitespace-nowrap"
                      >
                        {t('home.coursesSection.enrollBtn')}
                      </Link>
                    </div>
                  </div>
                </motion.article>
              );
            })}
          </div>
        </div>
      </section>

      {/* ========================================================================
          5.5 FOUNDER & MAIN INSTRUCTOR EDITORIAL SECTION
          ======================================================================== */}
      <section id="founder" className="py-12 sm:py-16 lg:py-20 bg-canvas border-b border-line">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div
            {...revealUp}
            className="grid grid-cols-1 lg:grid-cols-12 rounded-xl overflow-hidden border border-line-strong bg-surface shadow-xl"
          >
            {/* Left Portrait */}
            <div className="lg:col-span-5 relative aspect-square lg:aspect-auto lg:min-h-[460px] bg-[#0B0D0F] overflow-hidden">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={cms.founderPhoto || '/images/founder-tarekul.jpg'}
                alt={cms.founderName || 'Tarekul Islam Rakib'}
                className="w-full h-full object-cover object-[50%_18%]"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#090B0D] via-[#090B0D]/20 to-transparent" />
              <div className="absolute bottom-4 left-4 right-4 p-4 rounded-lg bg-black/75 backdrop-blur-sm border border-white/15 text-white">
                <div className="text-[10px] font-mono uppercase tracking-[0.22em] text-[#F2BA1D] font-bold">
                  {cms.founderTitle || t('home.founderSection.badge')}
                </div>
                <div className="font-military text-xl font-bold uppercase tracking-wide mt-0.5">
                  {cms.founderName || 'Tarekul Islam Rakib'}
                </div>
              </div>
            </div>

            {/* Right Editorial Bio */}
            <div className="lg:col-span-7 p-6 sm:p-10 lg:p-12 flex flex-col justify-between space-y-6 bg-surface">
              <div className="space-y-4">
                <span className="inline-block text-[11px] font-mono uppercase tracking-[0.22em] text-accent-gold font-bold">
                  {t('home.founderSection.kicker')}
                </span>
                <div>
                  <h2 className="font-military text-3xl sm:text-4xl lg:text-5xl font-bold uppercase tracking-tight text-ink leading-none">
                    {cms.founderName || 'Tarekul Islam Rakib'}
                  </h2>
                  <p className="text-sm font-mono font-semibold text-accent-emerald mt-2 uppercase tracking-wider">
                    {t('home.founderSection.badge')} · {t('home.founderSection.roleLabel')}
                  </p>
                </div>

                <p className="text-sm sm:text-base text-ink-secondary leading-relaxed">
                  {lang === 'en'
                    ? cms.founderBio || t('home.founderSection.bioFallback')
                    : t('home.founderSection.bioFallback')}
                </p>

                <div className="pt-2 space-y-2.5 border-t border-line">
                  {dict.home.founderSection.highlights.map((item: string) => (
                    <div key={item} className="flex items-start gap-2.5 text-sm text-ink">
                      <Check className="w-4 h-4 text-accent-gold shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-line">
                <Link
                  href="/courses"
                  onClick={handleSound}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-forest hover:opacity-95 text-white font-bold text-xs uppercase tracking-wider transition"
                >
                  <span>{t('home.founderSection.ctaPrimary')}</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <a
                  href="https://wa.me/8801979486096"
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={handleSound}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-elevated border border-line-strong hover:border-accent-gold text-ink font-bold text-xs uppercase tracking-wider transition"
                >
                  <Phone className="w-4 h-4 text-accent-emerald" />
                  <span>{t('home.founderSection.ctaSecondary')}</span>
                </a>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* ========================================================================
          6. ALUMNI RESULTS & SPLIT CADET ENLISTMENT + FAQ (matches 00:14-00:16)
          ======================================================================== */}
      <section id="testimonials" className="py-12 sm:py-16 lg:py-20 bg-canvas">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          {/* Alumni Row */}
          <div className="space-y-6">
            <div>
              <span className="text-[11px] font-mono uppercase tracking-[0.2em] text-accent-gold font-bold">
                {t('home.resultsSection.kicker')}
              </span>
              <h2 className="font-military text-3xl sm:text-4xl font-bold uppercase text-ink mt-1">
                {t('home.resultsSection.title')}
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {testimonialsToDisplay.map((item: any) => (
                <article
                  key={item.id}
                  className="p-6 rounded bg-surface border border-line-strong flex flex-col justify-between gap-4 shadow-sm"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1 text-accent-gold">
                        {Array.from({ length: item.rating || 5 }).map((_, s) => (
                          <Star key={s} className="w-3.5 h-3.5 fill-current" />
                        ))}
                      </div>
                      <Award className="w-4 h-4 text-accent-gold" />
                    </div>
                    <p className="text-sm text-ink-secondary leading-relaxed">“{item.reviewText}”</p>
                  </div>
                  <div className="pt-3 border-t border-line">
                    <div className="font-bold text-sm text-ink">{item.candidateName}</div>
                    <div className="text-xs text-ink-muted mt-0.5">
                      {item.cadetCourse} ·{' '}
                      <span className="text-accent-gold font-semibold">{item.forceSelected}</span>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </div>

          {/* Split-Screen FAQ + Cadet Enlistment Panel (matches 00:14 split layout) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 rounded overflow-hidden border border-line-strong bg-surface shadow-xl">
            <div className="lg:col-span-5 relative min-h-[260px] lg:min-h-[420px] bg-[#0B0D0F] p-6 sm:p-8 flex flex-col justify-end text-white">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/world/plates/tri-service-horizon.jpg"
                alt="Tri-Service Commission Horizon"
                className="absolute inset-0 w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#090B0D] via-[#090B0D]/65 to-transparent" />
              <div className="relative z-10 space-y-4">
                <span className="text-[10px] font-mono uppercase tracking-[0.2em] text-[#F2BA1D] font-bold block">
                  {t('common.brandName')} · {t('common.motto')}
                </span>
                <h2 className="font-military text-3xl sm:text-4xl font-bold uppercase leading-none text-white">
                  {t('home.faqSection.ctaTitle')}
                </h2>
                <p className="text-xs sm:text-sm text-gray-200 leading-relaxed">
                  {t('home.faqSection.ctaText')}
                </p>
                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <Link
                    href="/register"
                    onClick={handleSound}
                    className="inline-flex items-center gap-2 px-5 py-3 rounded bg-accent-goldBg text-accent-goldInk font-bold uppercase tracking-wider text-xs hover:brightness-105 transition-all"
                  >
                    <span>{t('home.faqSection.ctaRegister')}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                  <Link
                    href="/login"
                    onClick={handleSound}
                    className="inline-flex items-center gap-2 px-5 py-3 rounded bg-black/70 border border-white/25 hover:border-[#F2BA1D] text-white font-bold uppercase tracking-wider text-xs transition-colors"
                  >
                    {t('home.faqSection.ctaLogin')}
                  </Link>
                </div>
              </div>
            </div>

            <div className="lg:col-span-7 p-6 sm:p-8 lg:p-10 space-y-4 bg-surface">
              <div>
                <span className="text-[11px] font-mono uppercase tracking-[0.2em] text-accent-gold font-bold">
                  {t('home.faqSection.kicker')}
                </span>
                <h3 className="font-military text-2xl sm:text-3xl font-bold uppercase text-ink mt-1">
                  {t('home.faqSection.title')}
                </h3>
              </div>

              <div className="divide-y divide-line">
                {faqsToDisplay.map((faq: any, idx: number) => {
                  const open = activeFaq === idx;
                  return (
                    <div key={faq.id} className="py-3.5">
                      <button
                        type="button"
                        onClick={() => {
                          handleSound();
                          setActiveFaq(open ? null : idx);
                        }}
                        className="w-full flex items-center justify-between gap-4 text-left text-sm font-bold text-ink hover:text-accent-gold transition-colors cursor-pointer"
                      >
                        <span>{faq.question}</span>
                        <ChevronDown
                          className={`w-4 h-4 text-accent-gold shrink-0 transition-transform ${
                            open ? 'rotate-180' : ''
                          }`}
                        />
                      </button>
                      <AnimatePresence>
                        {open && (
                          <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: 'auto', opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            transition={{ duration: 0.22 }}
                            className="overflow-hidden"
                          >
                            <p className="pt-2.5 text-sm text-ink-secondary leading-relaxed">
                              {faq.answer}
                            </p>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================================
          7. ACADEMY MAIN OFFICE LOCATION — FARMGATE, DHAKA
          ======================================================================== */}
      <section id="location" className="py-12 sm:py-16 lg:py-20 bg-surface border-t border-line">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-line pb-5">
            <div>
              <span className="text-[11px] font-mono uppercase tracking-[0.2em] text-accent-gold font-bold">
                {t('home.locationSection.kicker')}
              </span>
              <h2 className="font-military text-3xl sm:text-4xl font-bold uppercase tracking-tight text-ink mt-1">
                {t('home.locationSection.title')}
              </h2>
              <p className="text-sm text-ink-secondary mt-2 max-w-2xl">
                {t('home.locationSection.subtitle')}
              </p>
            </div>
            <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded bg-elevated border border-line-strong text-[11px] font-mono font-bold text-accent-gold shrink-0 self-start sm:self-auto">
              <MapPin className="w-3.5 h-3.5" />
              <span>{t('home.locationSection.campusBadge')}</span>
            </span>
          </div>

          <motion.div
            {...revealUp}
            className="grid grid-cols-1 lg:grid-cols-12 rounded-xl overflow-hidden border border-line-strong bg-canvas shadow-xl"
          >
            {/* Address & Campus Details */}
            <div className="lg:col-span-6 p-6 sm:p-8 lg:p-10 flex flex-col justify-between space-y-6">
              <div className="space-y-5">
                <div className="p-4 rounded-xl bg-surface border border-line flex items-start gap-3.5">
                  <div className="w-10 h-10 rounded-lg bg-forest-soft border border-accent-emerald/30 flex items-center justify-center text-accent-emerald shrink-0">
                    <MapPin className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-[11px] font-mono uppercase tracking-wider text-accent-gold font-bold">
                      {t('home.locationSection.addressLabel')}
                    </div>
                    <p className="text-sm sm:text-base font-semibold text-ink mt-1 leading-relaxed">
                      {t('home.locationSection.addressFull')}
                    </p>
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-surface border border-line flex items-start gap-3.5">
                  <div className="w-10 h-10 rounded-lg bg-elevated border border-line-strong flex items-center justify-center text-accent-gold shrink-0">
                    <Navigation className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-[11px] font-mono uppercase tracking-wider text-accent-gold font-bold">
                      {t('home.locationSection.landmarkLabel')}
                    </div>
                    <p className="text-xs sm:text-sm text-ink-secondary mt-1 leading-relaxed">
                      {t('home.locationSection.landmarkValue')}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="p-4 rounded-xl bg-surface border border-line space-y-1">
                    <div className="text-[10px] font-mono uppercase tracking-wider text-ink-muted font-bold flex items-center gap-1.5">
                      <Phone className="w-3.5 h-3.5 text-accent-emerald" />
                      <span>{t('home.locationSection.phoneLabel')}</span>
                    </div>
                    <a
                      href="tel:+8801979486096"
                      className="block text-sm font-mono font-bold text-ink hover:text-accent-gold transition-colors"
                    >
                      +880 1979-486096
                    </a>
                  </div>

                  <div className="p-4 rounded-xl bg-surface border border-line space-y-1">
                    <div className="text-[10px] font-mono uppercase tracking-wider text-ink-muted font-bold flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-accent-gold" />
                      <span>{t('home.locationSection.hoursLabel')}</span>
                    </div>
                    <p className="text-xs font-semibold text-ink-secondary leading-snug">
                      {t('home.locationSection.hoursValue')}
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-line">
                <a
                  href="https://www.google.com/maps/search/?api=1&query=85+Green+Road+Beside+Ananda+Cinema+Hall+Farmgate+Dhaka+1230"
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={handleSound}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-accent-goldBg text-accent-goldInk font-bold uppercase tracking-wider text-xs hover:brightness-105 transition"
                >
                  <Navigation className="w-4 h-4" />
                  <span>{t('home.locationSection.directionsBtn')}</span>
                </a>
                <a
                  href="https://wa.me/8801979486096"
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={handleSound}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-forest hover:opacity-95 text-white font-bold uppercase tracking-wider text-xs transition"
                >
                  <Phone className="w-4 h-4" />
                  <span>{t('home.locationSection.whatsappBtn')}</span>
                </a>
              </div>
            </div>

            {/* Map Embed */}
            <div className="lg:col-span-6 relative min-h-[340px] lg:min-h-[420px] bg-[#0B0D0F] border-t lg:border-t-0 lg:border-l border-line">
              <div className="absolute top-3 left-3 right-3 z-10 pointer-events-none flex items-center justify-between gap-2">
                <span className="px-3 py-1 rounded bg-black/80 backdrop-blur-sm border border-white/15 text-[10px] font-mono font-bold text-[#F2BA1D]">
                  BRAVO ACADEMY · 85 GREEN ROAD, FARMGATE
                </span>
                <span className="px-2.5 py-1 rounded bg-black/80 backdrop-blur-sm border border-white/15 text-[10px] font-mono text-gray-200">
                  23.7561° N · 90.3872° E
                </span>
              </div>
              <iframe
                title="Bravo Academy Farmgate Dhaka Main Office Location"
                src="https://www.google.com/maps?q=85+Green+Road,+Farmgate,+Dhaka+1230,+Bangladesh&output=embed"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                className="w-full h-full min-h-[340px] lg:min-h-[420px] border-0"
              />
            </div>
          </motion.div>
        </div>
      </section>
    </div>
  );
}
