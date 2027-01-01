'use client';

import React from 'react';
import { usePathname } from 'next/navigation';
import { MotionConfig } from 'framer-motion';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { WhatsAppButton } from '@/components/WhatsAppButton';

export const AppLayoutShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const pathname = usePathname();

  const isStandaloneShell =
    pathname.startsWith('/dashboard') ||
    pathname.startsWith('/admin') ||
    pathname === '/login' ||
    pathname === '/register';

  if (isStandaloneShell) {
    return (
      <MotionConfig reducedMotion="user">
        <div className="min-h-screen bg-canvas text-ink flex flex-col antialiased selection:bg-accent-goldBg selection:text-accent-goldInk">
          <main className="flex-grow">{children}</main>
        </div>
      </MotionConfig>
    );
  }

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen bg-canvas text-ink flex flex-col antialiased selection:bg-accent-goldBg selection:text-accent-goldInk">
        <Navbar />
        <main className="flex-grow">{children}</main>
        <Footer />
        <WhatsAppButton />
      </div>
    </MotionConfig>
  );
};
