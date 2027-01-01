'use client';

import React from 'react';
import Link from 'next/link';
import { useI18n } from '@/lib/i18n';

interface BravoLogoProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  showSubtitle?: boolean;
}

export const BravoLogo: React.FC<BravoLogoProps> = ({ size = 'md', showSubtitle = true }) => {
  const { t } = useI18n();

  const iconDimensions = {
    sm: { w: 28, h: 28, cls: 'w-7 h-7' },
    md: { w: 40, h: 40, cls: 'w-8 h-8 sm:w-10 sm:h-10' },
    lg: { w: 54, h: 54, cls: 'w-11 h-11 sm:w-14 sm:h-14' },
    xl: { w: 68, h: 68, cls: 'w-14 h-14 sm:w-16 sm:h-16' },
  }[size];

  const titleSizes = {
    sm: 'text-xs sm:text-sm tracking-wider',
    md: 'text-sm sm:text-lg tracking-wider',
    lg: 'text-xl sm:text-2xl tracking-widest',
    xl: 'text-2xl sm:text-3xl tracking-widest',
  }[size];

  return (
    <Link href="/" className="inline-flex items-center gap-2 sm:gap-2.5 group select-none shrink-0">
      <div className={`relative flex items-center justify-center shrink-0 overflow-hidden ${iconDimensions.cls}`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/images/bravo-emblem-transparent.png"
          alt="Bravo Academy Crest"
          width={iconDimensions.w}
          height={iconDimensions.h}
          className="relative w-full h-full object-contain transition-transform duration-200 group-hover:scale-105"
        />
      </div>

      <div className="h-6 w-[1px] bg-line-strong mx-0.5 hidden sm:block" />

      <div className="flex flex-col">
        <div className="flex items-center gap-1.5 leading-none">
          <span className={`font-bold uppercase text-ink font-military ${titleSizes} group-hover:text-accent-gold transition-colors`}>
            BRAVO
          </span>
          <span className={`font-bold uppercase text-accent-gold font-military ${titleSizes}`}>
            ACADEMY
          </span>
        </div>
        {showSubtitle && (
          <span className="hidden sm:block text-[10px] font-semibold tracking-[0.18em] text-ink-muted uppercase font-sans mt-0.5 whitespace-nowrap">
            {t('common.brandTagline')}
          </span>
        )}
      </div>
    </Link>
  );
};
