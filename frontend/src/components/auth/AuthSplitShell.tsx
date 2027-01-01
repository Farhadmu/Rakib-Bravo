'use client';

import React from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { ArrowLeft, AlertCircle, CheckCircle2, Eye, EyeOff, Loader2 } from 'lucide-react';
import { BravoLogo } from '@/components/BravoLogo';
import { ThemeLangControls } from '@/components/ThemeLangControls';
import { useI18n } from '@/lib/i18n';

interface AuthSplitShellProps {
  imageSrc: string;
  imageAlt: string;
  headline: string;
  tagline: string;
  pageTitle: string;
  pageSubtitle: string;
  children: React.ReactNode;
}

export const AuthSplitShell: React.FC<AuthSplitShellProps> = ({
  imageSrc,
  imageAlt,
  headline,
  tagline,
  pageTitle,
  pageSubtitle,
  children,
}) => {
  const { t } = useI18n();

  return (
    <div className="min-h-screen w-full bg-canvas text-ink grid grid-cols-1 lg:grid-cols-10">
      {/* ================================================================
          LEFT PANEL — 60% DESKTOP WIDTH (lg:col-span-6), EDGE-TO-EDGE
          Mobile keeps a compact brand/artwork banner cleanly above the form.
          ================================================================ */}
      <div className="relative lg:col-span-6 h-44 sm:h-56 lg:h-screen lg:sticky lg:top-0 overflow-hidden bg-[#090B0D] select-none">
        {/* Photorealistic Military Artwork */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={imageSrc}
          alt={imageAlt}
          className="absolute inset-0 w-full h-full object-cover object-top scale-[1.01]"
        />

        {/* Multi-Stop Cinematic Scrim (Olive & Charcoal Depth + Top Legibility Vignette) */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-b from-[#090B0D]/80 via-transparent to-transparent"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#090B0D] via-[#090B0D]/45 to-[#090B0D]/30"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#143A26]/45 via-transparent to-[#090B0D]/70"
        />

        {/* Top Left Emblem & Corner Tactical Hairlines (Desktop) */}
        <div className="relative z-10 h-full flex flex-col justify-between p-5 sm:p-8 lg:p-12 text-white">
          <div className="flex items-center justify-between gap-4">
            <Link href="/" className="inline-flex items-center gap-3 group">
              <div className="w-9 h-9 sm:w-11 sm:h-11 rounded-lg bg-black/45 backdrop-blur-md border border-white/15 p-1.5 flex items-center justify-center shrink-0">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/images/bravo-emblem-transparent.png"
                  alt="Bravo Academy Crest"
                  className="w-full h-full object-contain"
                />
              </div>
              <div>
                <div className="font-military font-bold uppercase tracking-widest text-sm sm:text-base leading-none">
                  <span className="text-white">BRAVO </span>
                  <span className="text-[#F2BA1D]">ACADEMY</span>
                </div>
                <div className="text-[10px] font-mono uppercase tracking-[0.22em] text-gray-300 mt-1">
                  ARMY · NAVY · AIR FORCE
                </div>
              </div>
            </Link>

            <span className="hidden sm:inline-flex items-center gap-2 px-3 py-1 rounded bg-black/55 backdrop-blur-md border border-white/15 text-[10px] font-mono uppercase tracking-[0.22em] text-[#F2BA1D] font-bold">
              <span className="w-1.5 h-1.5 rounded-full bg-[#2FB673]" />
              {t('auth.portalBadge')}
            </span>
          </div>

          {/* Bottom Editorial Messaging Overlay */}
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            className="max-w-xl space-y-2 sm:space-y-3"
          >
            <div className="hidden sm:flex items-center gap-2.5 text-[11px] font-mono uppercase tracking-[0.26em] text-[#F2BA1D] font-bold">
              <span className="w-6 h-[2px] bg-[#F2BA1D]" />
              <span>{t('common.brandName')}</span>
            </div>
            <h2 className="font-military text-2xl sm:text-4xl lg:text-5xl font-bold uppercase tracking-tight leading-[1.02] text-white drop-shadow-md">
              {headline}
            </h2>
            <p className="text-[11px] sm:text-xs font-mono uppercase tracking-[0.24em] text-gray-200 font-semibold">
              {tagline}
            </p>
          </motion.div>
        </div>
      </div>

      {/* ================================================================
          RIGHT PANEL — 40% DESKTOP WIDTH (lg:col-span-4), AUTH INTERFACE
          Supports Daylight (warm ivory / clean white) & Dark (charcoal / forest)
          ================================================================ */}
      <div className="lg:col-span-4 bg-canvas flex flex-col justify-between min-h-[calc(100vh-11rem)] lg:min-h-screen border-t lg:border-t-0 lg:border-l border-line">
        {/* Top Control Bar: Home Link + Theme/Language Switcher */}
        <div className="px-5 sm:px-8 pt-4 sm:pt-6 flex items-center justify-between gap-2">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink-muted hover:text-ink transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>{t('auth.backToHome')}</span>
          </Link>
          <ThemeLangControls compact />
        </div>

        {/* Centered Auth Form Container */}
        <div className="flex-1 flex items-center justify-center px-5 sm:px-8 lg:px-10 py-6 sm:py-8">
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.32 }}
            className="w-full max-w-md space-y-5"
          >
            <div className="space-y-2">
              <div className="hidden lg:block pb-1">
                <BravoLogo size="sm" showSubtitle={false} />
              </div>
              <h1 className="font-military text-2xl sm:text-3xl font-bold uppercase tracking-tight text-ink">
                {pageTitle}
              </h1>
              <p className="text-xs sm:text-sm text-ink-muted leading-relaxed">{pageSubtitle}</p>
            </div>

            {children}
          </motion.div>
        </div>

        {/* Subtle Institutional Footer Strip */}
        <div className="px-5 sm:px-8 pb-5 pt-2 flex items-center justify-between text-[11px] text-ink-muted border-t border-line/60">
          <span>{t('common.brandName')}</span>
          <span className="font-mono uppercase tracking-wider text-accent-gold font-semibold">
            {t('common.motto')}
          </span>
        </div>
      </div>
    </div>
  );
};

/* ========================================================
   SHARED AUTH FORM PRIMITIVES (Consistent Typography & Inputs)
   ======================================================== */

interface AuthFieldProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label: string;
  icon: React.ReactNode;
}

export const AuthField: React.FC<AuthFieldProps> = ({ label, icon, className = '', ...rest }) => (
  <div>
    <label className="block text-[11px] font-mono font-bold uppercase tracking-wider text-ink-secondary mb-1.5">
      {label}
    </label>
    <div className="relative">
      <span className="text-ink-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none">
        {icon}
      </span>
      <input
        {...rest}
        className={`w-full pl-10 pr-3.5 py-2.5 bg-surface border border-line-strong rounded-lg text-ink text-sm placeholder-ink-muted/60 focus:outline-none focus:border-accent-gold focus:ring-1 focus:ring-accent-gold/30 transition-colors ${className}`}
      />
    </div>
  </div>
);

interface AuthPasswordFieldProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label: string;
  icon: React.ReactNode;
  showPassword: boolean;
  onTogglePassword: () => void;
  rightLabelNode?: React.ReactNode;
}

export const AuthPasswordField: React.FC<AuthPasswordFieldProps> = ({
  label,
  icon,
  showPassword,
  onTogglePassword,
  rightLabelNode,
  className = '',
  ...rest
}) => {
  const { t } = useI18n();
  return (
    <div>
      <div className="flex items-center justify-between gap-2 mb-1.5">
        <label className="block text-[11px] font-mono font-bold uppercase tracking-wider text-ink-secondary">
          {label}
        </label>
        {rightLabelNode}
      </div>
      <div className="relative">
        <span className="text-ink-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none">
          {icon}
        </span>
        <input
          {...rest}
          type={showPassword ? 'text' : 'password'}
          className={`w-full pl-10 pr-10 py-2.5 bg-surface border border-line-strong rounded-lg text-ink text-sm placeholder-ink-muted/60 focus:outline-none focus:border-accent-gold focus:ring-1 focus:ring-accent-gold/30 transition-colors ${className}`}
        />
        <button
          type="button"
          onClick={onTogglePassword}
          className="absolute inset-y-0 right-0 pr-3 flex items-center text-ink-muted hover:text-ink transition-colors"
          aria-label={showPassword ? t('auth.hidePasswordLabel') : t('auth.showPasswordLabel')}
        >
          {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
        </button>
      </div>
    </div>
  );
};

export const AuthAlert: React.FC<{ variant: 'error' | 'success'; title?: string; message: string }> = ({
  variant,
  title,
  message,
}) => (
  <div
    role="alert"
    className={`p-3.5 rounded-lg border text-xs flex items-start gap-2.5 ${
      variant === 'error'
        ? 'bg-accent-crimson/10 border-accent-crimson/40 text-accent-crimson'
        : 'bg-forest-soft border-accent-emerald/40 text-accent-emerald'
    }`}
  >
    {variant === 'error' ? (
      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
    ) : (
      <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
    )}
    <div className="space-y-0.5">
      {title && <div className="font-bold">{title}</div>}
      <div>{message}</div>
    </div>
  </div>
);

export const AuthSubmitButton: React.FC<{
  loading: boolean;
  label: string;
  loadingLabel: string;
  icon: React.ReactNode;
}> = ({ loading, label, loadingLabel, icon }) => (
  <button
    type="submit"
    disabled={loading}
    className="w-full py-3 px-4 rounded-lg bg-forest hover:opacity-95 active:scale-[0.99] text-white font-bold text-xs uppercase tracking-[0.18em] transition-all flex items-center justify-center gap-2 shadow-sm disabled:opacity-50"
  >
    {loading ? (
      <>
        <Loader2 className="w-4 h-4 animate-spin" />
        <span>{loadingLabel}</span>
      </>
    ) : (
      <>
        <span>{label}</span>
        {icon}
      </>
    )}
  </button>
);
