import type { Metadata } from 'next';
import './globals.css';
import { AppLayoutShell } from '@/components/AppLayoutShell';
import { ThemeProvider } from '@/lib/theme';
import { I18nProvider } from '@/lib/i18n';

export const metadata: Metadata = {
  title: 'BRAVO ACADEMY | Army · Navy · Air Force ISSB Preparation Platform',
  description:
    'Independent defense officer selection preparation academy for Bangladesh Army (BMA), Navy (BNA), and Air Force (BAFA) ISSB candidates. Timed IQ Question Bank, PPDT, Psychology, GTO & Simulation.',
  keywords: [
    'ISSB Bangladesh',
    'Bravo Academy',
    'BMA Long Course',
    'BAFA ISSB',
    'BNA Cadet',
    'ISSB IQ Test',
    'PPDT Story Writing',
    'Psychology Test ISSB',
  ],
  icons: {
    icon: '/images/bravo-emblem-transparent.png',
  },
};

const themeInitScript = `
(function() {
  try {
    var t = localStorage.getItem('bravo_theme') || 'dark';
    var resolved = t === 'system'
      ? (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')
      : t;
    var root = document.documentElement;
    if (resolved === 'dark') root.classList.add('dark');
    else root.classList.remove('dark');
    root.dataset.theme = resolved;
    var l = localStorage.getItem('bravo_lang');
    if (l === 'bn' || l === 'en') root.lang = l;
  } catch (e) {}
})();
`;

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="min-h-screen bg-canvas text-ink antialiased">
        <ThemeProvider>
          <I18nProvider>
            <AppLayoutShell>{children}</AppLayoutShell>
          </I18nProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
