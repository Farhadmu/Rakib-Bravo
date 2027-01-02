'use client';

import React from 'react';
import { Sun, Moon, Monitor, Globe } from 'lucide-react';
import { useTheme, ThemePreference } from '@/lib/theme';
import { useI18n } from '@/lib/i18n';

interface ThemeLangControlsProps {
  compact?: boolean;
  fullWidth?: boolean;
}

export const ThemeLangControls: React.FC<ThemeLangControlsProps> = ({
  compact = false,
  fullWidth = false,
}) => {
  const { theme, setTheme } = useTheme();
  const { lang, setLang, t } = useI18n();

  const themeOptions: { key: ThemePreference; label: string; icon: React.ReactNode }[] = [
    { key: 'light', label: t('common.theme.light'), icon: <Sun className="w-3.5 h-3.5" /> },
    { key: 'dark', label: t('common.theme.dark'), icon: <Moon className="w-3.5 h-3.5" /> },
    { key: 'system', label: t('common.theme.system'), icon: <Monitor className="w-3.5 h-3.5" /> },
  ];

  const cycleTheme = () => {
    const order: ThemePreference[] = ['light', 'dark', 'system'];
    const idx = order.indexOf(theme);
    setTheme(order[(idx + 1) % order.length]);
  };

  return (
    <div className={`flex items-center gap-2 ${fullWidth ? 'w-full justify-between' : ''}`}>
      {/* EN / বাংলা Switcher */}
      <div
        role="group"
        aria-label="Language switcher"
        className="inline-flex items-center rounded-lg bg-elevated border border-line p-0.5"
      >
        <button
          type="button"
          onClick={() => setLang('en')}
          className={`px-2 py-1 rounded-md text-[11px] font-semibold transition ${
            lang === 'en'
              ? 'bg-forest text-white shadow-sm'
              : 'text-ink-muted hover:text-ink'
          }`}
        >
          EN
        </button>
        <button
          type="button"
          onClick={() => setLang('bn')}
          className={`px-2 py-1 rounded-md text-[11px] font-semibold transition ${
            lang === 'bn'
              ? 'bg-forest text-white shadow-sm'
              : 'text-ink-muted hover:text-ink'
          }`}
        >
          বাংলা
        </button>
      </div>

      {/* Theme Switcher */}
      {compact ? (
        <button
          type="button"
          onClick={cycleTheme}
          title={`${t('common.theme.label')}: ${t(`common.theme.${theme}`)}`}
          aria-label={`${t('common.theme.label')}: ${t(`common.theme.${theme}`)}`}
          className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-elevated border border-line hover:border-line-strong text-ink transition shrink-0"
        >
          {theme === 'light' ? (
            <Sun className="w-4 h-4 text-accent-gold" />
          ) : theme === 'dark' ? (
            <Moon className="w-4 h-4 text-accent-gold" />
          ) : (
            <Monitor className="w-4 h-4 text-accent-gold" />
          )}
        </button>
      ) : (
        <div
          role="group"
          aria-label="Theme switcher"
          className="inline-flex items-center rounded-lg bg-elevated border border-line p-0.5"
        >
          {themeOptions.map((opt) => (
            <button
              key={opt.key}
              type="button"
              onClick={() => setTheme(opt.key)}
              title={opt.label}
              aria-label={opt.label}
              className={`px-2 py-1 rounded-md text-[11px] font-medium flex items-center gap-1 transition ${
                theme === opt.key
                  ? 'bg-surface text-ink border border-line shadow-sm'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              {opt.icon}
              {!fullWidth && <span className="hidden sm:inline">{opt.label}</span>}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
