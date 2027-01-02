'use client';

import React from 'react';
import { MessageCircle } from 'lucide-react';
import { tacticalAudio } from '@/lib/audio';
import { useI18n } from '@/lib/i18n';

export const WhatsAppButton: React.FC = () => {
  const { lang } = useI18n();
  const whatsappNumber = process.env.NEXT_PUBLIC_WHATSAPP || '8801979486096';
  const message = encodeURIComponent('Assalamu Alaikum, I want to inquire about Bravo Academy ISSB preparation courses.');

  const handleClick = () => {
    tacticalAudio.playInterfaceClick();
    window.open(`https://wa.me/${whatsappNumber}?text=${message}`, '_blank', 'noopener,noreferrer');
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      title="WhatsApp: +880 1979-486096"
      aria-label="Contact Bravo Academy on WhatsApp (+880 1979-486096)"
      className="fixed bottom-5 right-5 z-40 flex items-center gap-2 px-3.5 py-2.5 bg-[#128C7E] hover:bg-[#0E7266] text-white border border-[#25D366]/50 rounded-full shadow-xl transition-transform hover:scale-105 active:scale-95 text-xs font-bold whitespace-nowrap"
    >
      <svg
        viewBox="0 0 24 24"
        fill="currentColor"
        className="w-4 h-4 text-[#25D366] shrink-0"
        aria-hidden="true"
      >
        <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91C21.95 6.45 17.5 2 12.04 2zm5.8 14.08c-.24.68-1.41 1.3-1.95 1.38-.52.08-1.18.11-1.91-.12-.44-.14-1-.33-1.72-.64-3.03-1.31-5-4.38-5.15-4.58-.15-.2-1.23-1.64-1.23-3.13 0-1.49.78-2.22 1.06-2.52.28-.3.61-.38.81-.38.2 0 .4 0 .58.01.19.01.44-.07.69.53.24.6.83 2.09.91 2.24.08.15.13.33.03.53-.1.2-.15.33-.3.5-.15.18-.32.4-.45.53-.15.15-.3.32-.13.62.18.3.78 1.29 1.68 2.09 1.15 1.03 2.12 1.35 2.42 1.5.3.15.48.13.66-.08.18-.2.75-.88.95-1.18.2-.3.4-.25.68-.15.28.1 1.77.83 2.07.98.3.15.5.23.58.35.08.13.08.73-.16 1.41z" />
      </svg>
      <span className="hidden sm:inline">{lang === 'bn' ? 'হোয়াটসঅ্যাপ' : 'WhatsApp'}</span>
    </button>
  );
};
