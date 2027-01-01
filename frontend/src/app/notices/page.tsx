'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { Bell, Pin, Calendar, AlertTriangle, BookOpen, ShieldCheck, ArrowRight } from 'lucide-react';
import { useI18n } from '@/lib/i18n';

interface NoticeItem {
  id: string;
  title: string;
  content: string;
  category: 'URGENT' | 'EXAM' | 'ADMISSION' | 'GENERAL' | string;
  isPinned: boolean;
  createdBy?: string | null;
  createdAt: string;
}

export default function NoticeBoardPage() {
  const { t } = useI18n();
  const [notices, setNotices] = useState<NoticeItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('ALL');

  useEffect(() => {
    setLoading(true);
    fetch(`/api/public/notices?category=${encodeURIComponent(filter)}`)
      .then((r) => r.json())
      .then((data) => {
        if (data.success) setNotices(data.notices || []);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [filter]);

  const categories = [
    { id: 'ALL', label: t('noticesPage.all') },
    { id: 'URGENT', label: t('noticesPage.urgent') },
    { id: 'EXAM', label: t('noticesPage.exam') },
    { id: 'ADMISSION', label: t('noticesPage.admission') },
    { id: 'GENERAL', label: t('noticesPage.general') },
  ];

  const badgeStyles: Record<string, string> = {
    URGENT: 'bg-accent-crimson/15 border-accent-crimson/40 text-accent-crimson',
    EXAM: 'bg-forest-soft border-accent-emerald/40 text-accent-emerald',
    ADMISSION: 'bg-amber-500/15 border-amber-500/40 text-accent-gold',
    GENERAL: 'bg-elevated border-line-strong text-ink-secondary',
  };

  return (
    <div className="min-h-screen bg-canvas text-ink pt-24 pb-20 px-4 sm:px-6 lg:px-8">
      <div className="max-w-5xl mx-auto space-y-8">
        {/* Header */}
        <div className="border-b border-line pb-6 flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 text-[11px] font-mono uppercase tracking-[0.22em] text-accent-gold font-bold">
              <Bell className="w-3.5 h-3.5" />
              <span>{t('noticesPage.kicker')}</span>
            </div>
            <h1 className="font-military text-3xl sm:text-5xl font-black uppercase tracking-tight text-ink">
              {t('noticesPage.title')}
            </h1>
            <p className="text-sm text-ink-secondary max-w-2xl">{t('noticesPage.subtitle')}</p>
          </div>
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-forest hover:opacity-95 text-white text-xs font-bold uppercase tracking-wider shrink-0 self-start md:self-auto transition"
          >
            <span>{t('nav.dashboard')}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {/* Category Filters */}
        <div className="flex flex-wrap gap-2">
          {categories.map((c) => {
            const active = filter === c.id;
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => setFilter(c.id)}
                className={`px-3.5 py-2 rounded-lg text-xs font-mono font-bold uppercase tracking-wider border transition ${
                  active
                    ? 'bg-forest text-white border-forest'
                    : 'bg-surface border-line text-ink-muted hover:text-ink hover:border-line-strong'
                }`}
              >
                {c.label}
              </button>
            );
          })}
        </div>

        {/* Notice List */}
        {loading ? (
          <div className="py-16 flex justify-center">
            <div className="w-8 h-8 border-2 border-accent-gold border-t-transparent rounded-full animate-spin" />
          </div>
        ) : notices.length === 0 ? (
          <div className="bg-surface border border-line rounded-xl p-12 text-center space-y-2">
            <Bell className="w-10 h-10 text-ink-muted mx-auto" />
            <p className="text-sm text-ink-secondary">{t('noticesPage.empty')}</p>
          </div>
        ) : (
          <div className="space-y-4">
            {notices.map((n) => (
              <article
                key={n.id}
                className={`rounded-xl border p-5 sm:p-6 transition shadow-sm ${
                  n.isPinned
                    ? 'bg-surface border-accent-gold/50 ring-1 ring-accent-gold/20'
                    : 'bg-surface border-line-strong'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                  <div className="flex flex-wrap items-center gap-2">
                    {n.isPinned && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-accent-goldBg text-accent-goldInk text-[10px] font-mono font-bold uppercase">
                        <Pin className="w-3 h-3" />
                        <span>{t('noticesPage.pinned')}</span>
                      </span>
                    )}
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border text-[10px] font-mono font-bold uppercase ${
                        badgeStyles[n.category] || badgeStyles.GENERAL
                      }`}
                    >
                      {n.category === 'URGENT' && <AlertTriangle className="w-3 h-3" />}
                      {n.category === 'EXAM' && <BookOpen className="w-3 h-3" />}
                      {n.category === 'ADMISSION' && <ShieldCheck className="w-3 h-3" />}
                      <span>{n.category}</span>
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 text-xs font-mono text-ink-muted">
                    <Calendar className="w-3.5 h-3.5" />
                    <span>
                      {new Date(n.createdAt).toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                      })}
                    </span>
                  </div>
                </div>

                <h2 className="font-military text-lg sm:text-xl font-bold text-ink">{n.title}</h2>
                <p className="text-sm text-ink-secondary leading-relaxed mt-2 whitespace-pre-wrap">
                  {n.content}
                </p>

                {n.createdBy && (
                  <p className="text-[11px] font-mono text-ink-muted mt-4 pt-3 border-t border-line">
                    Issued by: {n.createdBy}
                  </p>
                )}
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
