'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { FileText, ExternalLink, ArrowLeft, Calendar } from 'lucide-react';
import { useI18n } from '@/lib/i18n';

export default function BranchPastPapersPage({ params }: { params: { slug: string } }) {
  const { slug } = params;
  const { t } = useI18n();
  const [branch, setBranch] = useState<any | null>(null);
  const [papers, setPapers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetch(`/api/home/branches/${encodeURIComponent(slug)}`, { credentials: 'include' })
      .then((r) => r.json())
      .then((d) => {
        if (d.success) {
          setBranch(d.branch);
          setPapers(d.papers || []);
        } else {
          setError(d.error || 'Branch not found.');
        }
      })
      .catch(() => setError('Failed to load past papers.'))
      .finally(() => setLoading(false));
  }, [slug]);

  if (loading) {
    return (
      <div className="min-h-screen bg-canvas text-ink flex items-center justify-center pt-20">
        <p className="text-sm text-ink-muted">{t('common.loading')}</p>
      </div>
    );
  }

  if (error || !branch) {
    return (
      <div className="min-h-screen bg-canvas text-ink flex items-center justify-center p-4 pt-20">
        <div className="max-w-md w-full bg-surface border border-line rounded-xl p-6 text-center space-y-4">
          <p className="text-base font-bold text-ink">{error || 'Branch not found'}</p>
          <Link
            href="/papers"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-forest text-white text-xs font-semibold"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>{t('papers.title')}</span>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-canvas bg-military-grid text-ink pt-24 pb-16 px-4 sm:px-6 lg:px-8">
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 bg-surface border border-line-strong rounded-xl p-5">
          <div>
            <Link href="/papers" className="inline-flex items-center gap-1 text-xs font-semibold text-accent-gold hover:underline">
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>{t('papers.title')}</span>
            </Link>
            <h1 className="text-2xl font-black text-ink font-military mt-1">
              {branch.name} {branch.nameBn ? `(${branch.nameBn})` : ''}
            </h1>
            <p className="text-xs text-ink-muted mt-0.5">{papers.length} PDF</p>
          </div>
          <Link
            href="/exam/iq"
            className="px-4 py-2 rounded-lg bg-forest hover:opacity-95 text-white text-xs font-semibold shrink-0"
          >
            {t('nav.iqPractice')}
          </Link>
        </div>

        {papers.length === 0 ? (
          <div className="bg-surface border border-line rounded-xl p-8 text-center text-sm text-ink-muted">
            {t('papers.empty')}
          </div>
        ) : (
          <div className="space-y-3">
            {papers.map((p) => (
              <div
                key={p.id}
                className="bg-surface border border-line rounded-xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
              >
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-lg bg-elevated border border-line flex items-center justify-center text-accent-gold shrink-0">
                    <FileText className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="text-sm sm:text-base font-bold text-ink">{p.title}</h2>
                    <p className="text-xs text-ink-muted flex items-center gap-1 mt-0.5">
                      <Calendar className="w-3.5 h-3.5" />
                      <span>{p.year}</span>
                    </p>
                  </div>
                </div>

                <a
                  href={p.pdfUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-forest hover:opacity-95 text-white text-xs font-semibold shrink-0"
                >
                  <span>{t('papers.downloadPdf')}</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
