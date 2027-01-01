'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { FileText, ArrowRight, Shield, ArrowLeft } from 'lucide-react';
import { useI18n } from '@/lib/i18n';

export default function PastPapersBranchesPage() {
  const { t } = useI18n();
  const [branches, setBranches] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/home/branches', { credentials: 'include' })
      .then((r) => r.json())
      .then((d) => {
        if (d.success) setBranches(d.branches || []);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="min-h-screen bg-canvas bg-military-grid text-ink pt-24 pb-16 px-4 sm:px-6 lg:px-8">
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 bg-surface border border-line-strong rounded-xl p-5 shadow-sm">
          <div>
            <p className="text-xs font-mono font-bold text-accent-gold uppercase tracking-wide flex items-center gap-1.5">
              <Shield className="w-4 h-4 text-accent-emerald" />
              <span>{t('papers.kicker')}</span>
            </p>
            <h1 className="text-2xl font-black uppercase font-military text-ink mt-1">
              {t('papers.title')}
            </h1>
            <p className="text-xs sm:text-sm text-ink-muted mt-0.5">{t('papers.subtitle')}</p>
          </div>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-elevated hover:border-line-strong text-ink text-xs font-semibold border border-line shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>{t('common.backHome')}</span>
          </Link>
        </div>

        {loading ? (
          <div className="bg-surface border border-line rounded-xl p-8 text-center text-sm text-ink-muted">
            {t('common.loading')}
          </div>
        ) : branches.length === 0 ? (
          <div className="bg-surface border border-line rounded-xl p-8 text-center space-y-2">
            <FileText className="w-8 h-8 text-ink-muted mx-auto" />
            <p className="text-sm font-semibold text-ink">{t('papers.empty')}</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {branches.map((b) => (
              <Link
                key={b.id}
                href={`/papers/${b.slug}`}
                className="bg-surface hover:border-line-strong border border-line rounded-xl p-5 flex flex-col justify-between gap-4 transition"
              >
                <div className="space-y-1.5">
                  <span className="inline-block px-2.5 py-0.5 rounded bg-forest-soft text-accent-emerald text-xs font-semibold">
                    {b._count?.papers ?? b.papers?.length ?? 0} PDF
                  </span>
                  <h2 className="text-lg font-bold text-ink">{b.name}</h2>
                  {b.nameBn && <p className="text-xs text-ink-muted">{b.nameBn}</p>}
                </div>
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-accent-gold">
                  <span>{t('papers.openArchive')}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
