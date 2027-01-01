'use client';

import React from 'react';
import { MessageCircle } from 'lucide-react';
import { tacticalAudio } from '@/lib/audio';
import { useI18n } from '@/lib/i18n';

export const WhatsAppButton: React.FC = () => {
  const { lang } = useI18n();
  const whatsappNumber = process.env.NEXT_PUBLIC_WHATSAPP || '8801711223344';
  const message = encodeURIComponent('Salam, I want to inquire about Bravo Academy ISSB preparation courses.');

  const handleClick = () => {
    tacticalAudio.playInterfaceClick();
    window.open(`https://wa.me/${whatsappNumber}?text=${message}`, '_blank');
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-label="Contact Bravo Academy on WhatsApp"
      className="fixed bottom-5 right-5 z-40 flex items-center gap-2 px-3.5 py-2.5 bg-forest hover:opacity-95 text-white border border-line-strong rounded-full shadow-lg transition-transform hover:scale-105 active:scale-95 text-xs font-semibold"
    >
      <MessageCircle className="w-4 h-4 text-gold-400" />
      <span className="hidden sm:inline">{lang === 'bn' ? 'একাডেমি ডেস্ক' : 'Academy Desk'}</span>
    </button>
  );
};
