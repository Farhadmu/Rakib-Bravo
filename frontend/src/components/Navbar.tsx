'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { BravoLogo } from './BravoLogo';
import { ThemeLangControls } from './ThemeLangControls';
import { Menu, X, ArrowRight, LayoutDashboard, LogOut } from 'lucide-react';
import { tacticalAudio } from '@/lib/audio';
import { useI18n } from '@/lib/i18n';

export const Navbar: React.FC = () => {
  const pathname = usePathname();
  const { t } = useI18n();
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [user, setUser] = useState<{
    name: string;
    role: string;
    email?: string;
    avatarUrl?: string | null;
  } | null>(null);
  const userMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 12);
    window.addEventListener('scroll', handleScroll);

    const handleClickOutside = (e: MouseEvent) => {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node)) {
        setUserMenuOpen(false);
      }
    };
    const syncLocalUser = () => {
      try {
        const stored = localStorage.getItem('bravo_user');
        if (stored) setUser(JSON.parse(stored));
      } catch {}
    };
    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('bravo-user-updated', syncLocalUser);

    return () => {
      window.removeEventListener('scroll', handleScroll);
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('bravo-user-updated', syncLocalUser);
    };
  }, []);

  useEffect(() => {
    let active = true;
    try {
      const stored = localStorage.getItem('bravo_user');
      if (stored) setUser(JSON.parse(stored));
    } catch {}

    fetch('/api/auth/me', { credentials: 'include' })
      .then((res) => res.json())
      .then((data) => {
        if (!active) return;
        if (data.success && data.user) {
          setUser(data.user);
          try {
            localStorage.setItem('bravo_user', JSON.stringify(data.user));
          } catch {}
        } else {
          setUser(null);
          try {
            localStorage.removeItem('bravo_user');
          } catch {}
        }
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [pathname]);

  const handleNavClick = () => {
    tacticalAudio.playInterfaceClick();
    setMobileMenuOpen(false);
  };

  const handleLogout = async () => {
    tacticalAudio.playInterfaceClick();
    try {
      await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' });
    } catch {}
    try {
      localStorage.removeItem('bravo_user');
      localStorage.removeItem('bravo_token');
    } catch {}
    setUser(null);
    setUserMenuOpen(false);
    window.location.href = '/login';
  };

  const navLinks = [
    { href: '/forces', label: t('nav.forces') },
    { href: '/courses', label: t('nav.courses') },
    { href: '/exam/iq', label: t('nav.iqPractice'), dot: true },
    { href: '/gallery', label: t('nav.gallery') },
    { href: '/notices', label: t('nav.notices') },
    { href: '/success-stories', label: t('nav.successStories') },
    { href: '/papers', label: t('nav.papers') },
  ];

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-200 ${
        isScrolled
          ? 'bg-canvas/95 backdrop-blur-md border-b border-line shadow-sm py-2'
          : 'bg-canvas/85 backdrop-blur-sm border-b border-line py-2.5'
      }`}
    >
      <div className="max-w-7xl mx-auto px-3 sm:px-5 lg:px-6 xl:px-8">
        <div className="flex items-center justify-between gap-2 sm:gap-3 h-12">
          <div className="shrink-0">
            <BravoLogo size="md" />
          </div>

          {/* Desktop Navigation */}
          <nav className="hidden lg:flex items-center gap-3 xl:gap-5 shrink-0" aria-label="Main navigation">
            {navLinks.map((item) => {
              const isActive = pathname === item.href || (item.href !== '/' && pathname.startsWith(item.href));
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={handleNavClick}
                  className={`relative py-1 text-xs xl:text-[13px] font-medium whitespace-nowrap transition-colors flex items-center gap-1.5 ${
                    isActive ? 'text-accent-gold font-semibold' : 'text-ink-secondary hover:text-ink'
                  }`}
                >
                  {item.dot && <span className="w-1.5 h-1.5 rounded-full bg-accent-crimson shrink-0" />}
                  <span>{item.label}</span>
                  {isActive && (
                    <span className="absolute -bottom-0.5 inset-x-0 h-[2px] rounded-full bg-accent-goldBg" />
                  )}
                </Link>
              );
            })}
          </nav>

          {/* Right Controls */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <div className="hidden sm:flex items-center shrink-0">
              <ThemeLangControls compact />
            </div>

            {user ? (
              <div className="flex items-center gap-2" ref={userMenuRef}>
                <Link
                  href={user.role === 'ADMIN' ? '/admin' : '/dashboard'}
                  onClick={handleNavClick}
                  className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-forest text-white hover:opacity-95 text-xs font-semibold transition"
                >
                  <LayoutDashboard className="w-3.5 h-3.5 text-gold-400" />
                  <span>{user.role === 'ADMIN' ? t('nav.adminHq') : t('nav.dashboard')}</span>
                </Link>

                <div className="relative">
                  <button
                    type="button"
                    onClick={() => {
                      tacticalAudio.playInterfaceClick();
                      setUserMenuOpen(!userMenuOpen);
                    }}
                    className="relative flex items-center justify-center w-9 h-9 rounded-full bg-accent-goldBg text-accent-goldInk font-bold text-xs uppercase border border-line-strong hover:opacity-95 transition overflow-hidden"
                    aria-label="User profile menu"
                  >
                    {user.avatarUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={user.avatarUrl} alt={user.name || 'Candidate'} className="w-full h-full object-cover" />
                    ) : user.name ? (
                      user.name.charAt(0).toUpperCase()
                    ) : (
                      'U'
                    )}
                    <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-accent-emerald border-2 border-canvas" />
                  </button>

                  {userMenuOpen && (
                    <div className="absolute right-0 mt-2 w-60 rounded-xl bg-surface border border-line-strong shadow-xl py-2 z-50">
                      <div className="px-4 py-2.5 border-b border-line">
                        <div className="text-[10px] font-mono font-bold text-accent-gold uppercase tracking-wider">
                          {user.role === 'ADMIN' ? t('auth.demoAdmin') : t('auth.demoCadet')}
                        </div>
                        <div className="text-xs font-bold text-ink truncate mt-1">{user.name}</div>
                        <div className="text-[11px] text-ink-muted truncate">{user.email}</div>
                      </div>

                      <div className="py-1">
                        <Link
                          href={user.role === 'ADMIN' ? '/admin' : '/dashboard'}
                          onClick={() => {
                            tacticalAudio.playInterfaceClick();
                            setUserMenuOpen(false);
                          }}
                          className="flex items-center gap-2.5 px-4 py-2 text-xs font-semibold text-ink hover:bg-elevated transition"
                        >
                          <LayoutDashboard className="w-3.5 h-3.5 text-accent-gold" />
                          <span>{user.role === 'ADMIN' ? t('nav.adminHq') : t('nav.dashboard')}</span>
                        </Link>

                        <button
                          type="button"
                          onClick={handleLogout}
                          className="w-full flex items-center gap-2.5 px-4 py-2 text-xs font-semibold text-accent-crimson hover:bg-elevated transition text-left"
                        >
                          <LogOut className="w-3.5 h-3.5" />
                          <span>{t('common.signOut')}</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                <Link
                  href="/login"
                  onClick={handleNavClick}
                  className="hidden sm:inline-flex px-3.5 py-1.5 rounded text-[11px] font-bold uppercase tracking-wider text-ink-secondary hover:text-ink border border-line hover:border-line-strong bg-surface transition whitespace-nowrap"
                >
                  {t('common.signIn')}
                </Link>
                <Link
                  href="/register"
                  onClick={handleNavClick}
                  className="inline-flex items-center gap-1 px-2.5 sm:px-4 py-1.5 rounded bg-accent-goldBg hover:opacity-95 text-accent-goldInk font-bold uppercase tracking-wider text-[10px] sm:text-[11px] transition whitespace-nowrap shadow-sm"
                >
                  <span>{t('nav.enlist')}</span>
                  <ArrowRight className="w-3 sm:w-3.5 h-3 sm:h-3.5" />
                </Link>
              </div>
            )}

            <button
              type="button"
              onClick={() => {
                tacticalAudio.playInterfaceClick();
                setMobileMenuOpen(!mobileMenuOpen);
              }}
              className="lg:hidden p-2 rounded-lg text-ink bg-surface border border-line"
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden mt-2 pt-3 pb-4 border-t border-line bg-surface rounded-xl p-3 space-y-2 shadow-lg">
            {navLinks.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={handleNavClick}
                className="block px-3 py-2 rounded-lg text-sm font-medium text-ink hover:bg-elevated transition"
              >
                {item.label}
              </Link>
            ))}
            {!user && (
              <div className="pt-2 border-t border-line grid grid-cols-2 gap-2 sm:hidden">
                <Link
                  href="/login"
                  onClick={handleNavClick}
                  className="text-center px-3 py-2 rounded-lg text-xs font-bold uppercase tracking-wider border border-line-strong bg-elevated text-ink"
                >
                  {t('common.signIn')}
                </Link>
                <Link
                  href="/register"
                  onClick={handleNavClick}
                  className="text-center px-3 py-2 rounded-lg text-xs font-bold uppercase tracking-wider bg-accent-goldBg text-accent-goldInk"
                >
                  {t('nav.enlist')}
                </Link>
              </div>
            )}
            <div className="pt-2 border-t border-line sm:hidden">
              <ThemeLangControls fullWidth />
            </div>
          </div>
        )}
      </div>
    </header>
  );
};
