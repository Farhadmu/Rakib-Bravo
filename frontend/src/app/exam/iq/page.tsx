'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, ShieldCheck } from 'lucide-react';
import { PracticeCenter } from '@/components/PracticeCenter';
import { useI18n } from '@/lib/i18n';

export default function IQPracticePortalPage() {
  const [user, setUser] = useState<any | null>(null);
  const { t } = useI18n();

  useEffect(() => {
    fetch('/api/auth/me', { credentials: 'include' })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.success && d?.user) setUser(d.user);
      })
      .catch(() => {});
  }, []);

  return (
    <div className="min-h-screen bg-canvas bg-military-grid text-ink pt-24 pb-16 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 bg-surface border border-line-strong rounded-xl p-5 shadow-sm">
          <div>
            <div className="flex items-center gap-2 text-xs font-mono font-bold text-accent-gold uppercase tracking-wider">
              <ShieldCheck className="w-4 h-4 text-accent-emerald" />
              <span>{t('iq.portalKicker')}</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-ink font-military mt-1">
              {t('iq.portalTitle')}
            </h1>
            <p className="text-xs sm:text-sm text-ink-muted mt-0.5">
              {user
                ? t('iq.signedInSubtitle', { name: user.name || user.email })
                : t('iq.guestSubtitle')}
            </p>
          </div>
          <Link
            href={user ? '/dashboard' : '/login'}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-elevated hover:border-line-strong text-ink text-xs font-semibold border border-line transition shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>{user ? t('common.backDashboard') : t('common.signIn')}</span>
          </Link>
        </div>

        <PracticeCenter user={user} trackFilter="NON_VERBAL" />
      </div>
    </div>
  );
}
