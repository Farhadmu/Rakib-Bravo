'use client';

import React, { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { BravoLogo } from '@/components/BravoLogo';
import { Lock, Mail, ArrowRight, AlertCircle, KeyRound, Eye, EyeOff, CheckCircle2, Shield } from 'lucide-react';
import { tacticalAudio } from '@/lib/audio';
import { useI18n } from '@/lib/i18n';

function LoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { t } = useI18n();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [existingUser, setExistingUser] = useState<{ name: string; role: string } | null>(null);

  const redirectTarget = searchParams.get('redirect');
  const safeRedirect = redirectTarget && redirectTarget.startsWith('/') ? redirectTarget : null;

  useEffect(() => {
    fetch('/api/auth/me', { credentials: 'include' })
      .then((res) => res.json())
      .then((data) => {
        if (data.success && data.user) {
          setExistingUser(data.user);
        }
      })
      .catch(() => {});
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      setError(t('auth.missingFields'));
      return;
    }

    setLoading(true);
    tacticalAudio.playInterfaceClick();

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ email: trimmedEmail, password }),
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

      if (safeRedirect) {
        router.push(safeRedirect);
      } else if (data.user?.role === 'ADMIN') {
        router.push('/admin');
      } else {
        router.push('/dashboard');
      }
    } catch {
      setError(t('auth.connError'));
      setLoading(false);
    }
  };

  const fillCredentials = (userEmail: string, userPass: string) => {
    setError('');
    setEmail(userEmail);
    setPassword(userPass);
    tacticalAudio.playInterfaceClick();
  };

  return (
    <div className="min-h-screen bg-canvas bg-military-grid pt-24 pb-16 px-4 sm:px-6 lg:px-8 flex items-center">
      <div className="max-w-5xl w-full mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        {/* Left Editorial Doctrine Column */}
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
          <div className="p-4 rounded-xl bg-surface border border-line flex items-center gap-3 text-xs text-ink-muted">
            <Shield className="w-5 h-5 text-accent-gold shrink-0" />
            <span>{t('common.motto')}</span>
          </div>
        </div>

        {/* Right Login Form Column */}
        <div className="lg:col-span-7 max-w-md w-full mx-auto space-y-4">
          <div className="text-center lg:text-left space-y-2">
            <div className="flex justify-center lg:hidden pb-2">
              <BravoLogo size="md" />
            </div>
            <h1 className="text-2xl sm:text-3xl font-black uppercase text-ink font-military">
              {t('auth.loginTitle')}
            </h1>
            <p className="text-xs sm:text-sm text-ink-muted">{t('auth.loginSubtitle')}</p>
          </div>

          {existingUser && (
            <div className="rounded-xl p-3.5 bg-surface border border-line-strong flex items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2 min-w-0">
                <CheckCircle2 className="w-4 h-4 text-accent-emerald shrink-0" />
                <span className="text-ink truncate">
                  {t('auth.alreadySignedIn')} <strong>{existingUser.name}</strong>
                </span>
              </div>
              <Link
                href={existingUser.role === 'ADMIN' ? '/admin' : '/dashboard'}
                className="px-3 py-1.5 rounded-lg bg-forest text-white font-semibold shrink-0"
              >
                {t('common.openPortal')} →
              </Link>
            </div>
          )}

          {/* Quick Demo Credentials */}
          <div className="rounded-xl p-3.5 bg-surface border border-line text-xs space-y-2">
            <div className="flex items-center gap-1.5 text-accent-gold font-mono font-bold uppercase text-[11px]">
              <KeyRound className="w-3.5 h-3.5" />
              <span>{t('auth.quickDemoTitle')}</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => fillCredentials('cadet@bravoacademy.com', 'Cadet@Bravo2026!')}
                className="py-2 px-3 rounded-lg bg-elevated/70 border border-line hover:border-line-strong text-left transition"
              >
                <div className="font-bold text-accent-emerald text-[11px]">{t('auth.demoCadet')}</div>
                <div className="truncate text-[11px] text-ink-muted font-mono">cadet@bravoacademy.com</div>
              </button>
              <button
                type="button"
                onClick={() => fillCredentials('admin@bravoacademy.com', 'Admin@Bravo2026!')}
                className="py-2 px-3 rounded-lg bg-elevated/70 border border-line hover:border-line-strong text-left transition"
              >
                <div className="font-bold text-accent-gold text-[11px]">{t('auth.demoAdmin')}</div>
                <div className="truncate text-[11px] text-ink-muted font-mono">admin@bravoacademy.com</div>
              </button>
            </div>
          </div>

          <div className="rounded-xl p-6 sm:p-8 bg-surface border border-line shadow-sm space-y-5">
            {error && (
              <div className="p-3 rounded-lg bg-accent-crimson/10 border border-accent-crimson/40 text-accent-crimson text-xs flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <form className="space-y-4" onSubmit={handleLogin}>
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
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder={t('auth.emailPlaceholder')}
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
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={t('auth.passwordPlaceholder')}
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

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 px-4 rounded-lg bg-forest hover:opacity-95 text-white font-bold text-xs uppercase tracking-widest transition flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {loading ? (
                  <span>{t('auth.signingIn')}</span>
                ) : (
                  <>
                    <span>{t('auth.signInBtn')}</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>

            <div className="pt-4 border-t border-line text-center text-xs text-ink-muted">
              <span>{t('auth.newAspirant')}</span>
              <Link
                href={safeRedirect ? `/register?redirect=${encodeURIComponent(safeRedirect)}` : '/register'}
                className="text-accent-gold hover:underline font-bold ml-1.5"
              >
                {t('auth.createAccountLink')}
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-canvas flex items-center justify-center text-ink-muted text-sm">Loading...</div>}>
      <LoginContent />
    </Suspense>
  );
}
