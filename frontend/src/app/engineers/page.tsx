'use client';

import React from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  Code2,
  Building2,
  Linkedin,
  Facebook,
  ArrowLeft,
  Shield,
  Sparkles,
  ExternalLink,
} from 'lucide-react';
import { useI18n } from '@/lib/i18n';

export default function EngineersPage() {
  const { t, lang } = useI18n();

  const engineers = [
    {
      name: 'MD. Farhadul Islam',
      role: lang === 'bn' ? 'সফটওয়্যার ইঞ্জিনিয়ার' : 'Software Engineer',
      photo: '/images/team/farhadul.jpg',
      bio:
        lang === 'bn'
          ? 'ব্রাভো একাডেমির মূল সিস্টেম আর্কিটেকচার, আইকিউ ও সাইকোলজি পরীক্ষা ইঞ্জিন, পোর্টাল নিরাপত্তা এবং দ্রুতগতির ফ্রন্টএন্ড-ব্যাকএন্ড ইন্টিগ্রেশন নির্মাতা।'
          : 'Architected Bravo Academy’s digital examination core, timed IQ & ISSB psychology workflow, security controls, and full-stack platform infrastructure.',
      linkedin: 'https://www.linkedin.com/in/farhadmu46/',
      facebook: 'https://www.facebook.com/share/1JtW6QVauR/',
    },
    {
      name: 'Md. Irfanur Islam Rahat',
      role: lang === 'bn' ? 'ফুল স্ট্যাক ইঞ্জিনিয়ার' : 'Full Stack Engineer',
      photo: '/images/team/rahat.jpg',
      bio:
        lang === 'bn'
          ? 'ইউজার এক্সপেরিয়েন্স, রেসপন্সিভ ইন্টারফেস, ড্যাশবোর্ড মডিউল এবং ফুল-স্ট্যাক API পারফরম্যান্স উন্নয়নে গুরুত্বপূর্ণ অবদানকারী।'
          : 'Engineered responsive full-stack experiences, candidate workflows, interactive UI systems, and backend data integrations across the platform.',
      linkedin: 'https://www.linkedin.com/in/irfanur/',
      facebook: 'https://www.facebook.com/share/1ANAJYDcyq/',
    },
  ];

  return (
    <div className="min-h-screen bg-canvas pt-24 pb-20">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
        {/* Header */}
        <div className="space-y-4 border-b border-line pb-8">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-mono font-bold uppercase tracking-wider text-accent-gold hover:underline"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>{t('common.backHome')}</span>
          </Link>

          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 text-xs font-mono font-bold uppercase tracking-[0.22em] text-accent-gold">
                <Code2 className="w-4 h-4 text-accent-emerald" />
                <span>{t('engineersPage.kicker')}</span>
              </div>
              <h1 className="font-military text-3xl sm:text-5xl font-black uppercase tracking-tight text-ink">
                {t('engineersPage.title')}
              </h1>
              <p className="text-sm sm:text-base text-ink-secondary max-w-2xl">
                {t('engineersPage.subtitle')}
              </p>
            </div>

            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-surface border border-line-strong text-xs font-mono text-ink-secondary shrink-0">
              <Shield className="w-4 h-4 text-accent-gold" />
              <span>BRAVO ACADEMY TECH</span>
            </div>
          </div>
        </div>

        {/* Engineers Grid */}
        <section className="space-y-5">
          <div className="flex items-center gap-2 text-xs font-mono font-bold uppercase tracking-widest text-accent-gold">
            <Sparkles className="w-4 h-4" />
            <span>{t('engineersPage.teamHeading')}</span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {engineers.map((eng, idx) => (
              <motion.article
                key={eng.name}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, delay: idx * 0.06 }}
                className="rounded-xl bg-surface border border-line-strong overflow-hidden shadow-md hover:border-accent-gold transition-colors flex flex-col sm:flex-row"
              >
                {/* Left: Compact Portrait */}
                <div className="w-full sm:w-44 md:w-48 h-56 sm:h-auto shrink-0 bg-[#0B0D0F] relative overflow-hidden">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={eng.photo}
                    alt={eng.name}
                    className="w-full h-full object-cover object-top"
                  />
                </div>

                {/* Right: Details Next to Image */}
                <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between gap-3">
                  <div className="space-y-1.5">
                    <span className="inline-block px-2 py-0.5 rounded bg-[#F2BA1D] text-[#090B0D] text-[10px] font-mono font-bold uppercase tracking-wider">
                      {eng.role}
                    </span>
                    <h2 className="font-military text-lg sm:text-xl font-bold uppercase text-ink leading-tight">
                      {eng.name}
                    </h2>
                    <p className="text-xs sm:text-[13px] text-ink-secondary leading-relaxed">
                      {eng.bio}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-2.5 border-t border-line">
                    <a
                      href={eng.linkedin}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0A66C2] hover:brightness-110 text-white text-[11px] font-bold transition"
                    >
                      <Linkedin className="w-3.5 h-3.5" />
                      <span>LinkedIn</span>
                      <ExternalLink className="w-2.5 h-2.5 opacity-80" />
                    </a>
                    <a
                      href={eng.facebook}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1877F2] hover:brightness-110 text-white text-[11px] font-bold transition"
                    >
                      <Facebook className="w-3.5 h-3.5" />
                      <span>Facebook</span>
                      <ExternalLink className="w-2.5 h-2.5 opacity-80" />
                    </a>
                  </div>
                </div>
              </motion.article>
            ))}
          </div>
        </section>

        {/* Collaborator Software Company: ItFlor */}
        <section className="space-y-4">
          <div className="flex items-center gap-2 text-xs font-mono font-bold uppercase tracking-widest text-accent-emerald">
            <Building2 className="w-4 h-4" />
            <span>{t('engineersPage.companyHeading')}</span>
          </div>

          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, delay: 0.1 }}
            className="rounded-xl bg-surface border border-line-strong overflow-hidden shadow-md flex flex-col sm:flex-row"
          >
            <div className="w-full sm:w-44 md:w-48 bg-white p-5 flex items-center justify-center shrink-0 border-b sm:border-b-0 sm:border-r border-line">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/team/itflor.jpg"
                alt="ItFlor Software Company"
                className="w-28 h-28 object-contain"
              />
            </div>

            <div className="p-4 sm:p-6 flex-1 flex flex-col justify-between gap-3">
              <div className="space-y-1.5">
                <span className="inline-block px-2 py-0.5 rounded bg-forest-soft border border-accent-emerald/40 text-accent-emerald text-[10px] font-mono font-bold uppercase tracking-wider">
                  {t('engineersPage.partnerBadge')}
                </span>
                <h2 className="font-military text-2xl sm:text-3xl font-black uppercase text-ink leading-tight">
                  ItFlor
                </h2>
                <p className="text-xs sm:text-sm text-ink-secondary leading-relaxed">
                  {t('engineersPage.itflorDesc')}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 pt-2.5 border-t border-line">
                <a
                  href="https://www.facebook.com/share/1HymM3bUMo/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1877F2] hover:brightness-110 text-white text-xs font-bold uppercase tracking-wider transition"
                >
                  <Facebook className="w-3.5 h-3.5" />
                  <span>{t('engineersPage.visitItflorFb')}</span>
                  <ExternalLink className="w-3 h-3 opacity-80" />
                </a>
              </div>
            </div>
          </motion.div>
        </section>
      </div>
    </div>
  );
}
