'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { BravoLogo } from './BravoLogo';
import { Shield, Phone, Mail, MapPin, Facebook } from 'lucide-react';
import { useI18n } from '@/lib/i18n';

export const Footer: React.FC = () => {
  const { t } = useI18n();
  const pathname = usePathname();
  const isHome = pathname === '/';
  const year = new Date().getFullYear();

  return (
    <footer
      className={`border-t border-line-strong text-ink-muted relative z-10 pt-14 bg-surface transition-colors duration-300 ${
        isHome ? 'pb-20' : 'pb-10'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10 mb-12">
          {/* Brand */}
          <div className="space-y-4">
            <BravoLogo size="md" />
            <p className="text-sm text-ink-muted leading-relaxed">{t('footer.description')}</p>
            <div className="inline-flex items-center gap-2 text-xs font-mono text-accent-gold font-semibold">
              <Shield className="w-3.5 h-3.5 text-accent-crimson" />
              <span>{t('common.motto')}</span>
            </div>
          </div>

          {/* Wings */}
          <div>
            <h4 className="text-xs font-mono font-bold tracking-widest text-ink uppercase mb-4 flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-forest" />
              {t('footer.wingsTitle')}
            </h4>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link href="/courses?force=ARMY" className="hover:text-accent-gold transition-colors">
                  {t('footer.armyWing')}
                </Link>
              </li>
              <li>
                <Link href="/courses?force=NAVY" className="hover:text-accent-gold transition-colors">
                  {t('footer.navyWing')}
                </Link>
              </li>
              <li>
                <Link href="/courses?force=AIR_FORCE" className="hover:text-accent-gold transition-colors">
                  {t('footer.airForceWing')}
                </Link>
              </li>
              <li>
                <Link href="/courses" className="hover:text-accent-gold transition-colors">
                  {t('footer.allCourses')}
                </Link>
              </li>
              <li>
                <Link href="/papers" className="hover:text-accent-gold transition-colors">
                  {t('footer.pastPapers')}
                </Link>
              </li>
            </ul>
          </div>

          {/* Training Modules */}
          <div>
            <h4 className="text-xs font-mono font-bold tracking-widest text-ink uppercase mb-4 flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-accent-gold" />
              {t('footer.modulesTitle')}
            </h4>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link href="/dashboard" className="hover:text-accent-gold transition-colors">
                  {t('footer.candidateDashboard')}
                </Link>
              </li>
              <li>
                <Link href="/exam/iq" className="hover:text-accent-gold transition-colors">
                  {t('footer.iqEngine')}
                </Link>
              </li>
              <li>
                <Link href="/practice/ppdt" className="hover:text-accent-gold transition-colors">
                  {t('footer.ppdtStudio')}
                </Link>
              </li>
              <li>
                <Link href="/practice/psychology" className="hover:text-accent-gold transition-colors">
                  {t('footer.psychSuite')}
                </Link>
              </li>
              <li>
                <Link href="/gallery" className="hover:text-accent-gold transition-colors">
                  {t('nav.gallery')}
                </Link>
              </li>
              <li>
                <Link href="/notices" className="hover:text-accent-gold transition-colors">
                  {t('nav.notices')}
                </Link>
              </li>
              <li>
                <Link href="/success-stories" className="hover:text-accent-gold transition-colors">
                  {t('nav.successStories')}
                </Link>
              </li>
              <li>
                <Link href="/engineers" className="hover:text-accent-gold transition-colors font-semibold">
                  {t('footer.engineersLink')}
                </Link>
              </li>
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h4 className="text-xs font-mono font-bold tracking-widest text-ink uppercase mb-4 flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-accent-crimson" />
              {t('footer.officeTitle')}
            </h4>
            <ul className="space-y-3 text-sm">
              <li className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-accent-gold mt-0.5 shrink-0" />
                <span>{t('footer.location')}</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className="w-4 h-4 text-accent-gold shrink-0" />
                <a
                  href="https://wa.me/8801979486096"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-accent-gold transition-colors"
                >
                  +880 1979-486096 (WhatsApp)
                </a>
              </li>
              <li className="flex items-center gap-2.5">
                <Facebook className="w-4 h-4 text-accent-gold shrink-0" />
                <a
                  href="https://www.facebook.com/share/1bsgnmdu2m/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-accent-gold transition-colors"
                >
                  Bravo Academy Facebook Page
                </a>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="w-4 h-4 text-accent-gold shrink-0" />
                <span>admissions@bravoacademy.com</span>
              </li>
              <li className="pt-1">
                <Link href="/admin" className="text-xs text-ink-muted hover:text-accent-gold font-mono transition-colors">
                  {t('footer.adminConsole')}
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-6 border-t border-line flex flex-col md:flex-row items-center justify-between gap-4 text-xs text-ink-muted">
          <p>{t('footer.copyright', { year })}</p>
          <p className="text-center md:text-right">{t('footer.disclaimer')}</p>
        </div>
      </div>
    </footer>
  );
};
