'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import {
  Award,
  MessageSquare,
  Send,
  GraduationCap,
  Shield,
  ArrowRight,
  Trash2,
} from 'lucide-react';
import { useI18n } from '@/lib/i18n';

interface StoryComment {
  id: string;
  message: string;
  createdAt: string;
  user: {
    id: string;
    name: string;
    avatarUrl?: string | null;
    role: string;
  };
}

interface SuccessStory {
  id: string;
  title: string;
  description: string;
  forceBranch?: string | null;
  courseBatch?: string | null;
  mediaType: 'IMAGE' | 'VIDEO' | 'NONE' | string;
  mediaUrl?: string | null;
  createdAt: string;
  author: {
    id: string;
    name: string;
    avatarUrl?: string | null;
    targetForce?: string | null;
    role: string;
    collegeOrUniversity?: string | null;
  };
  reactionCounts: Record<string, number>;
  totalReactions: number;
  myReaction?: string | null;
  comments: StoryComment[];
}

export default function SuccessStoriesPage() {
  const { t } = useI18n();
  const [stories, setStories] = useState<SuccessStory[]>([]);
  const [loading, setLoading] = useState(true);
  const [wingFilter, setWingFilter] = useState('ALL');
  const [currentUser, setCurrentUser] = useState<any | null>(null);
  const [commentInputs, setCommentInputs] = useState<Record<string, string>>({});
  const [submittingComment, setSubmittingComment] = useState<string | null>(null);

  const loadStories = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/stories?force=${encodeURIComponent(wingFilter)}`, {
        credentials: 'include',
      });
      const data = await res.json();
      if (data.success) setStories(data.stories || []);
    } catch {}
    setLoading(false);
  }, [wingFilter]);

  useEffect(() => {
    loadStories();
  }, [loadStories]);

  useEffect(() => {
    fetch('/api/auth/me', { credentials: 'include' })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.success && d.user) setCurrentUser(d.user);
      })
      .catch(() => {});
  }, []);

  const handleReact = async (storyId: string, reactionType: string) => {
    if (!currentUser) {
      window.location.href = '/login?redirect=/success-stories';
      return;
    }
    try {
      const res = await fetch(`/api/stories/${storyId}/react`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reactionType }),
      });
      const data = await res.json();
      if (data.success) {
        setStories((prev) =>
          prev.map((s) =>
            s.id === storyId
              ? {
                  ...s,
                  myReaction: data.myReaction,
                  reactionCounts: data.reactionCounts,
                  totalReactions: data.totalReactions,
                }
              : s
          )
        );
      }
    } catch {}
  };

  const handlePostComment = async (e: React.FormEvent, storyId: string) => {
    e.preventDefault();
    if (!currentUser) {
      window.location.href = '/login?redirect=/success-stories';
      return;
    }
    const text = (commentInputs[storyId] || '').trim();
    if (!text) return;

    setSubmittingComment(storyId);
    try {
      const res = await fetch(`/api/stories/${storyId}/comments`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: text }),
      });
      const data = await res.json();
      if (data.success && data.comment) {
        setStories((prev) =>
          prev.map((s) =>
            s.id === storyId ? { ...s, comments: [...s.comments, data.comment] } : s
          )
        );
        setCommentInputs((prev) => ({ ...prev, [storyId]: '' }));
      }
    } catch {}
    setSubmittingComment(null);
  };

  const handleDeleteComment = async (storyId: string, commentId: string) => {
    try {
      const res = await fetch(`/api/stories/${storyId}/comments/${commentId}`, {
        method: 'DELETE',
        credentials: 'include',
      });
      const data = await res.json();
      if (data.success) {
        setStories((prev) =>
          prev.map((s) =>
            s.id === storyId
              ? { ...s, comments: s.comments.filter((c) => c.id !== commentId) }
              : s
          )
        );
      }
    } catch {}
  };

  const reactionButtons = [
    { key: 'SALUTE', emoji: '🫡', label: t('storiesPage.salute') },
    { key: 'CLAP', emoji: '👏', label: t('storiesPage.clap') },
    { key: 'FIRE', emoji: '🔥', label: t('storiesPage.fire') },
    { key: 'HEART', emoji: '❤️', label: t('storiesPage.heart') },
  ];

  const wings = [
    { id: 'ALL', label: t('storiesPage.allWings') },
    { id: 'ARMY', label: t('auth.branchArmy') },
    { id: 'NAVY', label: t('auth.branchNavy') },
    { id: 'AIR_FORCE', label: t('auth.branchAirForce') },
  ];

  return (
    <div className="min-h-screen bg-canvas text-ink pt-24 pb-20 px-4 sm:px-6 lg:px-8">
      <div className="max-w-5xl mx-auto space-y-8">
        {/* Header */}
        <div className="border-b border-line pb-6 flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 text-[11px] font-mono uppercase tracking-[0.22em] text-accent-gold font-bold">
              <Award className="w-3.5 h-3.5" />
              <span>{t('storiesPage.kicker')}</span>
            </div>
            <h1 className="font-military text-3xl sm:text-5xl font-black uppercase tracking-tight text-ink">
              {t('storiesPage.title')}
            </h1>
            <p className="text-sm text-ink-secondary max-w-2xl">{t('storiesPage.subtitle')}</p>
          </div>

          <Link
            href={currentUser ? '/dashboard' : '/login?redirect=/dashboard'}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-forest hover:opacity-95 text-white text-xs font-bold uppercase tracking-wider shrink-0 self-start md:self-auto transition"
          >
            <span>{t('storiesPage.shareFromDash')}</span>
          </Link>
        </div>

        {/* Wing Filters */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            {wings.map((w) => {
              const active = wingFilter === w.id;
              return (
                <button
                  key={w.id}
                  type="button"
                  onClick={() => setWingFilter(w.id)}
                  className={`px-3.5 py-2 rounded-lg text-xs font-mono font-bold uppercase tracking-wider border transition ${
                    active
                      ? 'bg-forest text-white border-forest'
                      : 'bg-surface border-line text-ink-muted hover:text-ink hover:border-line-strong'
                  }`}
                >
                  {w.label}
                </button>
              );
            })}
          </div>
          {!currentUser && (
            <Link
              href="/login?redirect=/success-stories"
              className="text-xs font-semibold text-accent-gold hover:underline inline-flex items-center gap-1"
            >
              <span>{t('storiesPage.loginToInteract')}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          )}
        </div>

        {/* Stories Feed */}
        {loading ? (
          <div className="py-16 flex justify-center">
            <div className="w-8 h-8 border-2 border-accent-gold border-t-transparent rounded-full animate-spin" />
          </div>
        ) : stories.length === 0 ? (
          <div className="bg-surface border border-line rounded-xl p-12 text-center space-y-3">
            <Award className="w-10 h-10 text-ink-muted mx-auto" />
            <p className="text-sm text-ink-secondary">{t('storiesPage.empty')}</p>
          </div>
        ) : (
          <div className="space-y-6">
            {stories.map((st) => (
              <article
                key={st.id}
                className="rounded-xl bg-surface border border-line-strong overflow-hidden shadow-sm"
              >
                {/* Author Header */}
                <div className="p-5 sm:p-6 pb-4 flex flex-wrap items-center justify-between gap-3 border-b border-line/70">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-11 h-11 rounded-full bg-forest text-white flex items-center justify-center font-bold text-sm shrink-0 overflow-hidden border border-accent-gold/40">
                      {st.author.avatarUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={st.author.avatarUrl}
                          alt={st.author.name}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        st.author.name.charAt(0).toUpperCase()
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-bold text-ink text-sm sm:text-base">{st.author.name}</h3>
                        {st.forceBranch && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-forest-soft text-accent-emerald text-[10px] font-mono font-bold uppercase">
                            <Shield className="w-3 h-3" />
                            {st.forceBranch.replace('_', ' ')}
                          </span>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-x-3 text-xs text-ink-muted mt-0.5">
                        {st.author.collegeOrUniversity && (
                          <span className="inline-flex items-center gap-1 text-accent-gold">
                            <GraduationCap className="w-3.5 h-3.5" />
                            {st.author.collegeOrUniversity}
                          </span>
                        )}
                        {st.courseBatch && <span>{st.courseBatch}</span>}
                        <span>
                          {new Date(st.createdAt).toLocaleDateString('en-US', {
                            month: 'short',
                            day: 'numeric',
                            year: 'numeric',
                          })}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Story Content + Media */}
                <div className="p-5 sm:p-6 space-y-4">
                  <h2 className="font-military text-xl sm:text-2xl font-bold text-ink">{st.title}</h2>
                  <p className="text-sm text-ink-secondary leading-relaxed whitespace-pre-wrap">
                    {st.description}
                  </p>

                  {st.mediaUrl && st.mediaType === 'IMAGE' && (
                    <div className="rounded-xl overflow-hidden border border-line bg-[#090B0D]">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={st.mediaUrl}
                        alt={st.title}
                        className="w-full max-h-[460px] object-contain mx-auto"
                      />
                    </div>
                  )}

                  {st.mediaUrl && st.mediaType === 'VIDEO' && (
                    <div className="rounded-xl overflow-hidden border border-line bg-black">
                      <video
                        src={st.mediaUrl}
                        controls
                        preload="metadata"
                        className="w-full max-h-[460px] mx-auto"
                      />
                    </div>
                  )}

                  {/* Reactions Bar */}
                  <div className="pt-3 border-t border-line flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2">
                      {reactionButtons.map((rb) => {
                        const active = st.myReaction === rb.key;
                        const count = st.reactionCounts?.[rb.key] || 0;
                        return (
                          <button
                            key={rb.key}
                            type="button"
                            onClick={() => handleReact(st.id, rb.key)}
                            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border transition cursor-pointer ${
                              active
                                ? 'bg-forest text-white border-forest shadow-sm'
                                : 'bg-elevated border-line text-ink-secondary hover:border-line-strong hover:text-ink'
                            }`}
                          >
                            <span>{rb.emoji}</span>
                            <span>{rb.label}</span>
                            {count > 0 && (
                              <span
                                className={`ml-0.5 px-1.5 py-0.2 rounded-full text-[10px] font-mono ${
                                  active ? 'bg-white/20 text-white' : 'bg-surface text-ink'
                                }`}
                              >
                                {count}
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>

                    <div className="text-xs font-mono text-ink-muted flex items-center gap-1.5">
                      <MessageSquare className="w-3.5 h-3.5" />
                      <span>
                        {st.comments.length} {t('storiesPage.commentsLabel')}
                      </span>
                    </div>
                  </div>

                  {/* Direct Comment Box & Thread */}
                  <div className="pt-3 border-t border-line space-y-3">
                    {st.comments.length > 0 && (
                      <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
                        {st.comments.map((cm) => (
                          <div
                            key={cm.id}
                            className="p-3 rounded-lg bg-elevated/70 border border-line flex items-start justify-between gap-2"
                          >
                            <div className="flex items-start gap-2.5 min-w-0">
                              <div className="w-7 h-7 rounded-full bg-forest text-white flex items-center justify-center text-xs font-bold shrink-0 overflow-hidden mt-0.5">
                                {cm.user.avatarUrl ? (
                                  // eslint-disable-next-line @next/next/no-img-element
                                  <img
                                    src={cm.user.avatarUrl}
                                    alt={cm.user.name}
                                    className="w-full h-full object-cover"
                                  />
                                ) : (
                                  cm.user.name.charAt(0).toUpperCase()
                                )}
                              </div>
                              <div className="min-w-0">
                                <div className="flex items-center gap-2">
                                  <span className="text-xs font-bold text-ink">{cm.user.name}</span>
                                  {cm.user.role === 'ADMIN' && (
                                    <span className="px-1.5 py-0.2 rounded bg-accent-goldBg text-accent-goldInk text-[9px] font-mono font-bold">
                                      ADMIN
                                    </span>
                                  )}
                                  <span className="text-[10px] text-ink-muted">
                                    {new Date(cm.createdAt).toLocaleTimeString('en-US', {
                                      hour: '2-digit',
                                      minute: '2-digit',
                                    })}
                                  </span>
                                </div>
                                <p className="text-xs sm:text-sm text-ink-secondary mt-0.5 break-words">
                                  {cm.message}
                                </p>
                              </div>
                            </div>

                            {currentUser &&
                              (currentUser.id === cm.user.id || currentUser.role === 'ADMIN') && (
                                <button
                                  type="button"
                                  onClick={() => handleDeleteComment(st.id, cm.id)}
                                  className="text-ink-muted hover:text-accent-crimson p-1 shrink-0"
                                  title="Delete comment"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                          </div>
                        ))}
                      </div>
                    )}

                    <form
                      onSubmit={(e) => handlePostComment(e, st.id)}
                      className="flex items-center gap-2"
                    >
                      <input
                        type="text"
                        value={commentInputs[st.id] || ''}
                        onChange={(e) =>
                          setCommentInputs((prev) => ({ ...prev, [st.id]: e.target.value }))
                        }
                        placeholder={
                          currentUser
                            ? t('storiesPage.writeCommentPlaceholder')
                            : t('storiesPage.loginToInteract')
                        }
                        className="flex-1 px-3.5 py-2 rounded-lg bg-canvas border border-line-strong text-xs sm:text-sm text-ink placeholder-ink-muted/60 focus:outline-none focus:border-accent-gold"
                      />
                      <button
                        type="submit"
                        disabled={submittingComment === st.id || !(commentInputs[st.id] || '').trim()}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-forest hover:opacity-95 text-white text-xs font-bold uppercase tracking-wider disabled:opacity-50 shrink-0 transition"
                      >
                        <Send className="w-3.5 h-3.5" />
                        <span>{t('storiesPage.postCommentBtn')}</span>
                      </button>
                    </form>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
