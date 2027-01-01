'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { IssbCourseHub, IssbCourseView } from '@/components/IssbCourseHub';
import { useI18n } from '@/lib/i18n';

export default function PsychologyPracticePage() {
  const { t } = useI18n();
  const [view, setView] = useState<IssbCourseView>('psych-hub');
  const [user, setUser] = useState<any | null>(null);

  useEffect(() => {
    fetch('/api/auth/me', { credentials: 'include' })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.success && d?.user) setUser(d.user);
      })
      .catch(() => {});
  }, []);

  return (
    <div className="min-h-screen bg-canvas bg-military-grid text-ink pt-24 pb-20 px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs font-mono font-bold uppercase tracking-wider text-accent-gold">
            {t('psych.kicker')}
          </p>
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-surface border border-line hover:border-line-strong text-ink text-xs font-semibold transition"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>{t('common.backDashboard')}</span>
          </Link>
        </div>

        <IssbCourseHub activeView={view} onSelectView={setView} user={user} />
      </div>
    </div>
  );
}
