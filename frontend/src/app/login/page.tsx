'use client';

import React, { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Lock,
  Mail,
  ArrowRight,
  KeyRound,
  CheckCircle2,
  Shield,
  MessageSquare,
  Phone,
  X,
} from 'lucide-react';
import { tacticalAudio } from '@/lib/audio';
import { getClientDeviceInfo } from '@/lib/device';
import { useI18n } from '@/lib/i18n';
import {
  AuthSplitShell,
  AuthField,
  AuthPasswordField,
  AuthAlert,
  AuthSubmitButton,
} from '@/components/auth/AuthSplitShell';

function LoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { t } = useI18n();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [deviceBlockedList, setDeviceBlockedList] = useState<any[] | null>(null);
  const [existingUser, setExistingUser] = useState<{ name: string; role: string } | null>(null);
  const [forgotOpen, setForgotOpen] = useState(false);

  const redirectTarget = searchParams.get('redirect');
  const safeRedirect = redirectTarget && redirectTarget.startsWith('/') ? redirectTarget : null;

  useEffect(() => {
    if (typeof window === 'undefined' || !localStorage.getItem('bravo_user')) return;
    fetch('/api/auth/me', { credentials: 'include' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.success && data.user) {
          setExistingUser(data.user);
        } else {
          localStorage.removeItem('bravo_user');
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!forgotOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setForgotOpen(false);
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [forgotOpen]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setDeviceBlockedList(null);
    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      setError(t('auth.missingFields'));
      return;
    }

    setLoading(true);
    tacticalAudio.playInterfaceClick();
    const { deviceId, deviceName } = getClientDeviceInfo();

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ email: trimmedEmail, password, deviceId, deviceName }),
      });

      const data = await res.json();

      if (data.success) {
        tacticalAudio.playRadarPing();
        localStorage.setItem('bravo_user', JSON.stringify(data.user));
        const destination = safeRedirect || (data.user.role === 'ADMIN' ? '/admin' : '/dashboard');
        router.push(destination);
        router.refresh();
      } else {
        if (data.code === 'DEVICE_LIMIT_REACHED' && Array.isArray(data.activeSessions)) {
          setDeviceBlockedList(data.activeSessions);
        }
        setError(data.error || t('auth.authFailed'));
      }
    } catch {
      setError(t('auth.connError'));
    } finally {
      setLoading(false);
    }
  };

  const quickFill = (demoEmail: string, demoPass: string) => {
    tacticalAudio.playInterfaceClick();
    setEmail(demoEmail);
    setPassword(demoPass);
    setError('');
  };

  const whatsappNumber = process.env.NEXT_PUBLIC_WHATSAPP || '8801979486096';
  const recoveryEmailParam = email.trim() ? ` (${email.trim()})` : '';
  const recoveryWhatsappUrl = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(
    `Assalamu Alaikum Bravo Academy Command Desk, I need password recovery assistance for my candidate account${recoveryEmailParam}.`
  )}`;

  const registerHref = safeRedirect
    ? `/register?redirect=${encodeURIComponent(safeRedirect)}`
    : '/register';

  return (
    <>
      <AuthSplitShell
        imageSrc="/images/auth/login-hero.jpg"
        imageAlt="Bangladesh Armed Forces Officer Portrait"
        headline={t('auth.loginArtTitle')}
        tagline={t('auth.loginArtSub')}
        pageTitle={t('auth.loginTitle')}
        pageSubtitle={t('auth.loginSubtitle')}
      >
        <div className="space-y-5">
          {/* Active Session Notice */}
          {existingUser && (
            <div className="p-3.5 rounded-lg bg-forest-soft border border-accent-emerald/35 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <CheckCircle2 className="w-4 h-4 text-accent-emerald shrink-0" />
                <span className="text-xs font-mono text-ink truncate">
                  {t('auth.alreadySignedIn')}: <strong>{existingUser.name}</strong>
                </span>
              </div>
              <button
                type="button"
                onClick={() =>
                  router.push(
                    safeRedirect || (existingUser.role === 'ADMIN' ? '/admin' : '/dashboard')
                  )
                }
                className="px-3 py-1.5 rounded bg-forest text-white text-[11px] font-bold uppercase tracking-wider hover:opacity-90 transition-opacity shrink-0"
              >
                {existingUser.role === 'ADMIN' ? 'Admin' : t('nav.dashboard')} →
              </button>
            </div>
          )}

          {/* Quick Demo Credentials */}
          <div className="p-3.5 rounded-lg bg-surface border border-line-strong">
            <div className="text-[10px] font-mono uppercase tracking-[0.2em] text-accent-gold font-bold mb-2.5 flex items-center gap-1.5">
              <KeyRound className="w-3.5 h-3.5" /> {t('auth.quickDemoTitle')}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs font-mono">
              <button
                type="button"
                onClick={() => quickFill('cadet@bravoacademy.com', 'Cadet@Bravo2026!')}
                className="text-left p-2.5 rounded-md bg-elevated hover:border-accent-emerald/60 border border-line transition-colors"
              >
                <div className="text-accent-emerald font-bold flex items-center gap-1 text-[11px]">
                  <Shield className="w-3 h-3" /> {t('auth.demoCadet')}
                </div>
                <div className="text-[11px] text-ink-muted truncate mt-0.5">
                  cadet@bravoacademy.com
                </div>
              </button>
              <button
                type="button"
                onClick={() => quickFill('admin@bravoacademy.com', 'Admin@Bravo2026!')}
                className="text-left p-2.5 rounded-md bg-elevated hover:border-accent-gold/60 border border-line transition-colors"
              >
                <div className="text-accent-gold font-bold text-[11px]">
                  ★ {t('auth.demoAdmin')}
                </div>
                <div className="text-[11px] text-ink-muted truncate mt-0.5">
                  admin@bravoacademy.com
                </div>
              </button>
            </div>
          </div>

          {/* Login Form */}
          <form onSubmit={handleLogin} className="space-y-4">
            {deviceBlockedList ? (
              <div
                role="alert"
                className="p-4 rounded-lg bg-accent-crimson/10 border border-accent-crimson/40 space-y-2.5 text-xs"
              >
                <div className="font-bold text-accent-crimson">{t('auth.deviceLimitTitle')}</div>
                <p className="text-ink-secondary leading-relaxed">{t('auth.deviceLimitSub')}</p>
                <div className="pt-1 space-y-1.5">
                  <div className="text-[10px] font-mono uppercase tracking-wider text-accent-gold font-bold">
                    {t('auth.deviceActiveListLabel')} ({deviceBlockedList.length}/2):
                  </div>
                  {deviceBlockedList.map((s) => (
                    <div
                      key={s.id}
                      className="p-2 rounded bg-surface border border-line flex items-center justify-between gap-2 text-[11px] text-ink"
                    >
                      <span className="font-semibold truncate">{s.deviceName}</span>
                      <span className="font-mono text-ink-muted shrink-0">
                        {new Date(s.lastSeenAt).toLocaleDateString()}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              error && <AuthAlert variant="error" message={error} />
            )}

            <AuthField
              label={t('auth.emailLabel')}
              icon={<Mail className="w-4 h-4" />}
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={t('auth.emailPlaceholder')}
              autoComplete="email"
              required
            />

            <AuthPasswordField
              label={t('auth.passwordLabel')}
              icon={<Lock className="w-4 h-4" />}
              showPassword={showPassword}
              onTogglePassword={() => setShowPassword((prev) => !prev)}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={t('auth.passwordPlaceholder')}
              autoComplete="current-password"
              required
              rightLabelNode={
                <button
                  type="button"
                  onClick={() => {
                    tacticalAudio.playInterfaceClick();
                    setForgotOpen(true);
                  }}
                  className="text-[11px] font-mono font-semibold text-accent-gold hover:underline transition-colors"
                >
                  {t('auth.forgotPasswordLink')}
                </button>
              }
            />

            <div className="pt-1">
              <AuthSubmitButton
                loading={loading}
                label={t('auth.signInBtn')}
                loadingLabel={t('auth.signingIn')}
                icon={<ArrowRight className="w-4 h-4" />}
              />
            </div>
          </form>

          {/* Switch to Registration */}
          <div className="pt-4 border-t border-line flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="text-ink-muted">{t('auth.newAspirant')}</span>
            <Link
              href={registerHref}
              onClick={() => tacticalAudio.playInterfaceClick()}
              className="font-mono font-bold text-accent-gold hover:underline uppercase tracking-wider"
            >
              {t('auth.createAccountLink')}
            </Link>
          </div>
        </div>
      </AuthSplitShell>

      {/* Forgot Password — Command Desk Recovery Modal */}
      <AnimatePresence>
        {forgotOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={() => setForgotOpen(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 10 }}
              transition={{ duration: 0.2 }}
              onClick={(e) => e.stopPropagation()}
              role="dialog"
              aria-modal="true"
              aria-labelledby="forgot-dialog-title"
              className="w-full max-w-md bg-elevated border border-line-strong rounded-xl p-6 shadow-2xl space-y-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="text-[10px] font-mono uppercase tracking-[0.2em] text-accent-gold font-bold">
                    BRAVO ACADEMY
                  </span>
                  <h3
                    id="forgot-dialog-title"
                    className="font-military text-lg font-bold uppercase tracking-tight text-ink mt-1"
                  >
                    {t('auth.forgotTitle')}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setForgotOpen(false)}
                  aria-label="Close"
                  className="p-1.5 rounded-lg border border-line text-ink-muted hover:text-ink transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <p className="text-sm text-ink-secondary leading-relaxed">{t('auth.forgotDesc')}</p>

              {email.trim() && (
                <div className="p-3 rounded-lg bg-surface border border-line font-mono text-xs text-ink">
                  <span className="text-ink-muted">{t('auth.forgotEmailNote')} </span>
                  <strong className="text-accent-gold">{email.trim()}</strong>
                </div>
              )}

              <div className="p-3 rounded-lg bg-surface border border-line flex items-center gap-2.5 text-xs font-mono text-ink-secondary">
                <Phone className="w-4 h-4 text-accent-emerald shrink-0" />
                <span>WhatsApp Help: +880 1979-486096</span>
              </div>

              <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
                <a
                  href={recoveryWhatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 py-2.5 px-4 rounded-lg bg-forest hover:opacity-95 text-white font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-opacity"
                >
                  <MessageSquare className="w-4 h-4" />
                  <span>{t('auth.forgotActionDesk')}</span>
                </a>
                <button
                  type="button"
                  onClick={() => setForgotOpen(false)}
                  className="py-2.5 px-4 rounded-lg bg-surface border border-line-strong text-ink font-semibold text-xs uppercase tracking-wider hover:bg-canvas transition-colors"
                >
                  {t('auth.forgotActionClose')}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-canvas flex items-center justify-center font-mono text-xs text-accent-gold">
          INITIALIZING COMMAND ACCESS...
        </div>
      }
    >
      <LoginContent />
    </Suspense>
  );
}
