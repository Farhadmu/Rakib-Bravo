'use client';

import React, { useState, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Lock, Mail, User, Phone, ArrowRight, ShieldCheck } from 'lucide-react';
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

function RegisterContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { t } = useI18n();

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    phone: '',
    targetForce: 'ARMY',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const redirectTarget = searchParams.get('redirect');
  const safeRedirect = redirectTarget && redirectTarget.startsWith('/') ? redirectTarget : null;

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess(false);

    if (!formData.name.trim()) {
      setError(t('auth.nameRequiredError'));
      return;
    }

    if (!formData.phone.trim() || formData.phone.trim().replace(/\D/g, '').length < 8) {
      setError(t('auth.phoneRequiredError'));
      return;
    }

    if (formData.password.length < 6) {
      setError(t('auth.passwordMinError'));
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      setError(t('auth.passwordMismatchError'));
      return;
    }

    setLoading(true);
    tacticalAudio.playInterfaceClick();
    const { deviceId, deviceName } = getClientDeviceInfo();

    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          name: formData.name.trim(),
          email: formData.email.trim(),
          password: formData.password,
          phone: formData.phone.trim(),
          targetForce: formData.targetForce,
          deviceId,
          deviceName,
        }),
      });

      const data = await res.json();

      if (data.success) {
        tacticalAudio.playRadarPing();
        localStorage.setItem('bravo_user', JSON.stringify(data.user));
        setSuccess(true);
        setTimeout(() => {
          router.push(safeRedirect || '/dashboard');
          router.refresh();
        }, 650);
      } else {
        setError(data.error || t('auth.authFailed'));
      }
    } catch {
      setError(t('auth.connError'));
    } finally {
      setLoading(false);
    }
  };

  const branches = [
    { id: 'ARMY', label: t('auth.branchArmy') },
    { id: 'NAVY', label: t('auth.branchNavy') },
    { id: 'AIR_FORCE', label: t('auth.branchAirForce') },
  ];

  const loginHref = safeRedirect
    ? `/login?redirect=${encodeURIComponent(safeRedirect)}`
    : '/login';

  return (
    <AuthSplitShell
      imageSrc="/images/auth/register-hero.jpg"
      imageAlt="Bangladesh Defence Force Pilots and Cadets"
      headline={t('auth.registerArtTitle')}
      tagline={t('auth.registerArtSub')}
      pageTitle={t('auth.registerTitle')}
      pageSubtitle={t('auth.registerSubtitle')}
    >
      <div className="space-y-4">
        <form onSubmit={handleRegister} className="space-y-3.5">
          {error && <AuthAlert variant="error" message={error} />}
          {success && (
            <AuthAlert
              variant="success"
              title={t('auth.registerSuccessTitle')}
              message={t('auth.registerSuccessSub')}
            />
          )}

          <AuthField
            label={t('auth.fullNameLabel')}
            icon={<User className="w-4 h-4" />}
            type="text"
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            placeholder={t('auth.fullNamePlaceholder')}
            autoComplete="name"
            required
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 2xl:grid-cols-2 gap-3.5">
            <AuthField
              label={t('auth.emailLabel')}
              icon={<Mail className="w-4 h-4" />}
              type="email"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              placeholder={t('auth.emailPlaceholder')}
              autoComplete="email"
              required
            />

            <AuthField
              label={t('auth.phoneLabel')}
              icon={<Phone className="w-4 h-4" />}
              type="tel"
              value={formData.phone}
              onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
              placeholder={t('auth.phonePlaceholder')}
              autoComplete="tel"
              required
              minLength={8}
            />
          </div>

          {/* Target Force Branch Selector */}
          <div>
            <label className="text-[11px] font-mono font-bold uppercase tracking-wider text-ink-secondary mb-1.5 flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-accent-gold" />
              <span>{t('auth.targetBranchLabel')}</span>
            </label>
            <div className="grid grid-cols-3 gap-2">
              {branches.map((b) => {
                const active = formData.targetForce === b.id;
                return (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => {
                      tacticalAudio.playInterfaceClick();
                      setFormData({ ...formData, targetForce: b.id });
                    }}
                    className={`py-2.5 px-2 rounded-lg text-[11px] font-mono font-bold uppercase tracking-wider border transition-all ${
                      active
                        ? 'bg-forest text-white border-forest shadow-sm'
                        : 'bg-surface border-line-strong text-ink-muted hover:text-ink hover:border-line-strong'
                    }`}
                  >
                    {b.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 2xl:grid-cols-2 gap-3.5">
            <AuthPasswordField
              label={t('auth.passwordLabel')}
              icon={<Lock className="w-4 h-4" />}
              showPassword={showPassword}
              onTogglePassword={() => setShowPassword((prev) => !prev)}
              value={formData.password}
              onChange={(e) => setFormData({ ...formData, password: e.target.value })}
              placeholder={t('auth.passwordMinHint')}
              autoComplete="new-password"
              required
              minLength={6}
            />

            <AuthPasswordField
              label={t('auth.confirmPasswordLabel')}
              icon={<Lock className="w-4 h-4" />}
              showPassword={showConfirmPassword}
              onTogglePassword={() => setShowConfirmPassword((prev) => !prev)}
              value={formData.confirmPassword}
              onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
              placeholder={t('auth.confirmPasswordPlaceholder')}
              autoComplete="new-password"
              required
              minLength={6}
            />
          </div>

          <div className="pt-1">
            <AuthSubmitButton
              loading={loading || success}
              label={t('auth.completeRegBtn')}
              loadingLabel={t('auth.creatingAccount')}
              icon={<ArrowRight className="w-4 h-4" />}
            />
          </div>
        </form>

        {/* Switch to Login */}
        <div className="pt-4 border-t border-line flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="text-ink-muted">{t('auth.alreadyEnlisted')}</span>
          <Link
            href={loginHref}
            onClick={() => tacticalAudio.playInterfaceClick()}
            className="font-mono font-bold text-accent-gold hover:underline uppercase tracking-wider"
          >
            {t('auth.signInLink')}
          </Link>
        </div>
      </div>
    </AuthSplitShell>
  );
}

export default function RegisterPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-canvas flex items-center justify-center font-mono text-xs text-accent-gold">
          PREPARING CANDIDATE ENLISTMENT...
        </div>
      }
    >
      <RegisterContent />
    </Suspense>
  );
}
