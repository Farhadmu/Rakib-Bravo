'use client';

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Camera, X, Sparkles, Shield } from 'lucide-react';
import { useI18n } from '@/lib/i18n';

interface GalleryItem {
  id: string;
  title: string;
  caption?: string | null;
  category: string;
  imageUrl: string;
}

export default function GalleryPage() {
  const { t } = useI18n();
  const [items, setItems] = useState<GalleryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<string>('ALL');
  const [lightbox, setLightbox] = useState<GalleryItem | null>(null);

  useEffect(() => {
    setLoading(true);
    fetch(`/api/public/gallery?category=${encodeURIComponent(filter)}`)
      .then((r) => r.json())
      .then((data) => {
        if (data.success) setItems(data.items || []);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [filter]);

  useEffect(() => {
    if (!lightbox) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightbox(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lightbox]);

  const categories = [
    { id: 'ALL', label: t('galleryPage.all') },
    { id: 'ARMY', label: t('galleryPage.army') },
    { id: 'NAVY', label: t('galleryPage.navy') },
    { id: 'AIR_FORCE', label: t('galleryPage.airForce') },
    { id: 'ACADEMY', label: t('galleryPage.academy') },
    { id: 'CADET_STORIES', label: t('galleryPage.cadetStories') },
  ];

  return (
    <div className="min-h-screen bg-canvas text-ink pt-24 pb-20 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-8">
        {/* Header */}
        <div className="border-b border-line pb-6 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 text-[11px] font-mono uppercase tracking-[0.22em] text-accent-gold font-bold">
              <Shield className="w-3.5 h-3.5" />
              <span>{t('galleryPage.kicker')}</span>
            </div>
            <h1 className="font-military text-3xl sm:text-5xl font-black uppercase tracking-tight text-ink">
              {t('galleryPage.title')}
            </h1>
            <p className="text-sm text-ink-secondary max-w-2xl">{t('galleryPage.subtitle')}</p>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {categories.map((c) => {
              const active = filter === c.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setFilter(c.id)}
                  className={`px-3.5 py-2 rounded-lg text-xs font-mono font-bold uppercase tracking-wider border transition ${
                    active
                      ? 'bg-forest text-white border-forest shadow-sm'
                      : 'bg-surface border-line text-ink-muted hover:text-ink hover:border-line-strong'
                  }`}
                >
                  {c.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Grid */}
        {loading ? (
          <div className="py-20 flex justify-center">
            <div className="w-8 h-8 border-2 border-accent-gold border-t-transparent rounded-full animate-spin" />
          </div>
        ) : items.length === 0 ? (
          <div className="bg-surface border border-line rounded-xl p-12 text-center space-y-2">
            <Camera className="w-10 h-10 text-ink-muted mx-auto" />
            <p className="text-sm font-medium text-ink-secondary">{t('galleryPage.empty')}</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {items.map((item) => (
              <motion.button
                key={item.id}
                type="button"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                onClick={() => setLightbox(item)}
                className="group text-left bg-surface border border-line hover:border-line-strong rounded-xl overflow-hidden shadow-sm transition-all flex flex-col"
              >
                <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#090B0D]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={item.imageUrl}
                    alt={item.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <span className="absolute top-3 left-3 px-2.5 py-1 rounded bg-black/70 backdrop-blur-sm border border-white/15 text-[10px] font-mono uppercase tracking-wider text-[#F2BA1D] font-bold">
                    {item.category.replace('_', ' ')}
                  </span>
                </div>
                <div className="p-4 space-y-1">
                  <h2 className="font-bold text-ink text-sm sm:text-base group-hover:text-accent-gold transition-colors">
                    {item.title}
                  </h2>
                  {item.caption && (
                    <p className="text-xs text-ink-muted line-clamp-2">{item.caption}</p>
                  )}
                </div>
              </motion.button>
            ))}
          </div>
        )}
      </div>

      {/* Lightbox */}
      <AnimatePresence>
        {lightbox && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setLightbox(null)}
            className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="max-w-4xl w-full bg-surface border border-line-strong rounded-xl overflow-hidden shadow-2xl"
            >
              <div className="relative bg-black max-h-[75vh] flex items-center justify-center">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={lightbox.imageUrl}
                  alt={lightbox.title}
                  className="max-h-[75vh] w-auto object-contain"
                />
                <button
                  type="button"
                  onClick={() => setLightbox(null)}
                  className="absolute top-3 right-3 p-2 rounded-full bg-black/70 text-white hover:bg-black"
                  aria-label="Close"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="p-4 sm:p-5 flex items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2 text-[10px] font-mono uppercase tracking-wider text-accent-gold font-bold">
                    <Sparkles className="w-3 h-3" />
                    <span>{lightbox.category.replace('_', ' ')}</span>
                  </div>
                  <h3 className="text-base sm:text-lg font-bold text-ink mt-0.5">{lightbox.title}</h3>
                  {lightbox.caption && <p className="text-xs sm:text-sm text-ink-muted">{lightbox.caption}</p>}
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
