'use client';

import React, { useState, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { BravoLogo } from '@/components/BravoLogo';
import { Shield, User, Mail, Lock, Phone, ArrowRight, AlertCircle, Compass, Crosshair, Eye, EyeOff } from 'lucide-react';
import { tacticalAudio } from '@/lib/audio';
import { useI18n } from '@/lib/i18n';

function RegisterContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { t } = useI18n();

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    phone: '',
    targetForce: 'ARMY',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const redirectTarget = searchParams.get('redirect');
  const safeRedirect = redirectTarget && redirectTarget.startsWith('/') ? redirectTarget : null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (formData.password.length < 6) {
      setError(t('auth.passwordMinError'));
      return;
    }

    setLoading(true);
    tacticalAudio.playInterfaceClick();

    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          ...formData,
          name: formData.name.trim(),
          email: formData.email.trim(),
          phone: formData.phone.trim(),
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        setError(data.error || t('auth.authFailed'));
        setLoading(false);
        return;
      }

      try {
        localStorage.setItem('bravo_user', JSON.stringify(data.user));
      } catch {}
      tacticalAudio.playRadarPing();
      router.push(safeRedirect || '/dashboard');
    } catch {
      setError(t('auth.connError'));
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-canvas bg-military-grid pt-24 pb-16 px-4 sm:px-6 lg:px-8 flex items-center">
      <div className="max-w-5xl w-full mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        {/* Left Editorial Column */}
        <div className="lg:col-span-5 space-y-5 hidden lg:block">
          <BravoLogo size="lg" />
          <div className="inline-flex items-center gap-2 text-xs font-mono font-bold uppercase tracking-widest text-accent-gold pt-2">
            <span className="w-4 h-[2px] bg-accent-crimson" />
            <span>{t('auth.doctrineBadge')}</span>
          </div>
          <h2 className="text-3xl font-black uppercase text-ink font-military leading-tight">
            {t('auth.doctrineHeading')}
          </h2>
          <p className="text-sm text-ink-secondary leading-relaxed">{t('auth.doctrineText')}</p>
        </div>

        {/* Right Register Form */}
        <div className="lg:col-span-7 max-w-lg w-full mx-auto space-y-4">
          <div className="text-center lg:text-left space-y-2">
            <div className="flex justify-center lg:hidden pb-2">
              <BravoLogo size="md" />
            </div>
            <h1 className="text-2xl sm:text-3xl font-black uppercase text-ink font-military">
              {t('auth.registerTitle')}
            </h1>
            <p className="text-xs sm:text-sm text-ink-muted">{t('auth.registerSubtitle')}</p>
          </div>

          <div className="rounded-xl p-6 sm:p-8 bg-surface border border-line shadow-sm space-y-5">
            {error && (
              <div className="p-3 rounded-lg bg-accent-crimson/10 border border-accent-crimson/40 text-accent-crimson text-xs flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <form className="space-y-4" onSubmit={handleSubmit}>
              <div>
                <label className="block text-xs font-mono font-bold uppercase tracking-wider text-ink-secondary mb-1.5">
                  {t('auth.fullNameLabel')}
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder={t('auth.fullNamePlaceholder')}
                    className="w-full pl-10 pr-3 py-2.5 bg-canvas border border-line rounded-lg text-ink text-sm placeholder-ink-muted/60 focus:outline-none focus:border-line-strong"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-mono font-bold uppercase tracking-wider text-ink-secondary mb-1.5">
                  {t('auth.emailLabel')}
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    autoComplete="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    placeholder={t('auth.emailPlaceholder')}
                    className="w-full pl-10 pr-3 py-2.5 bg-canvas border border-line rounded-lg text-ink text-sm placeholder-ink-muted/60 focus:outline-none focus:border-line-strong"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-mono font-bold uppercase tracking-wider text-ink-secondary mb-1.5">
                    {t('auth.phoneLabel')}
                  </label>
                  <div className="relative">
                    <Phone className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="tel"
                      value={formData.phone}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                      placeholder={t('auth.phonePlaceholder')}
                      className="w-full pl-10 pr-3 py-2.5 bg-canvas border border-line rounded-lg text-ink text-sm placeholder-ink-muted/60 focus:outline-none focus:border-line-strong"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-mono font-bold uppercase tracking-wider text-ink-secondary mb-1.5">
                    {t('auth.passwordLabel')}
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={6}
                      autoComplete="new-password"
                      value={formData.password}
                      onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                      placeholder={t('auth.passwordMinHint')}
                      className="w-full pl-10 pr-10 py-2.5 bg-canvas border border-line rounded-lg text-ink text-sm placeholder-ink-muted/60 focus:outline-none focus:border-line-strong"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      className="absolute inset-y-0 right-0 pr-3 flex items-center text-ink-muted hover:text-ink"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-mono font-bold uppercase tracking-wider text-ink-secondary mb-2">
                  {t('auth.targetBranchLabel')}
                </label>
                <div className="grid grid-cols-3 gap-2.5">
                  {[
                    { id: 'ARMY', label: t('auth.branchArmy'), icon: Shield },
                    { id: 'NAVY', label: t('auth.branchNavy'), icon: Compass },
                    { id: 'AIR_FORCE', label: t('auth.branchAirForce'), icon: Crosshair },
                  ].map((f) => {
                    const active = formData.targetForce === f.id;
                    return (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => {
                          tacticalAudio.playInterfaceClick();
                          setFormData({ ...formData, targetForce: f.id });
                        }}
                        className={`p-3 rounded-lg border text-center flex flex-col items-center gap-1.5 transition ${
                          active
                            ? 'bg-forest text-white border-forest font-bold shadow-sm'
                            : 'bg-canvas border-line text-ink-muted hover:text-ink hover:border-line-strong'
                        }`}
                      >
                        <f.icon className={`w-4 h-4 ${active ? 'text-gold-400' : ''}`} />
                        <span className="text-[11px] font-semibold">{f.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 px-4 rounded-lg bg-forest hover:opacity-95 text-white font-bold text-xs uppercase tracking-widest transition flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {loading ? (
                  <span>{t('auth.creatingAccount')}</span>
                ) : (
                  <>
                    <span>{t('auth.completeRegBtn')}</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>

            <div className="pt-4 border-t border-line text-center text-xs text-ink-muted">
              <span>{t('auth.alreadyEnlisted')}</span>
              <Link
                href={safeRedirect ? `/login?redirect=${encodeURIComponent(safeRedirect)}` : '/login'}
                className="text-accent-gold hover:underline font-bold ml-1.5"
              >
                {t('auth.signInLink')}
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function RegisterPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-canvas flex items-center justify-center text-ink-muted text-sm">Loading...</div>}>
      <RegisterContent />
    </Suspense>
  );
}
