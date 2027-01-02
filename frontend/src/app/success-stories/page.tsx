'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import Link from 'next/link';
import {
  Award,
  MessageSquare,
  Send,
  GraduationCap,
  Shield,
  ArrowRight,
  Trash2,
  Share2,
  Check,
  ImagePlus,
  Video as VideoIcon,
  X,
  ThumbsUp,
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

function formatRelativeTime(iso: string) {
  const diffMs = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(iso).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export default function SuccessStoriesPage() {
  const { t, lang } = useI18n();
  const [stories, setStories] = useState<SuccessStory[]>([]);
  const [loading, setLoading] = useState(true);
  const [wingFilter, setWingFilter] = useState('ALL');
  const [currentUser, setCurrentUser] = useState<any | null>(null);
  const [commentInputs, setCommentInputs] = useState<Record<string, string>>({});
  const [submittingComment, setSubmittingComment] = useState<string | null>(null);
  const [expandedPosts, setExpandedPosts] = useState<Record<string, boolean>>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [lightboxImg, setLightboxImg] = useState<{ url: string; title: string } | null>(null);
  const [pickerStoryId, setPickerStoryId] = useState<string | null>(null);
  const commentRefs = useRef<Record<string, HTMLInputElement | null>>({});

  // Facebook-style quick post composer directly on feed
  const [composerOpen, setComposerOpen] = useState(false);
  const [postForm, setPostForm] = useState({
    title: '',
    description: '',
    forceBranch: 'ARMY',
    courseBatch: '',
    mediaType: 'NONE' as 'NONE' | 'IMAGE' | 'VIDEO',
    mediaUrl: '',
  });
  const [uploadingMedia, setUploadingMedia] = useState(false);
  const [publishingPost, setPublishingPost] = useState(false);
  const [postError, setPostError] = useState('');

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
        if (d?.success && d.user) {
          setCurrentUser(d.user);
          setPostForm((prev) => ({
            ...prev,
            forceBranch: d.user.targetForce || prev.forceBranch,
          }));
        }
      })
      .catch(() => {});
  }, []);

  const handleUploadMedia = async (file: File) => {
    setUploadingMedia(true);
    setPostError('');
    try {
      const res = await fetch('/api/stories/upload', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': file.type || 'image/jpeg' },
        body: file,
      });
      const data = await res.json();
      if (data.success && data.mediaUrl) {
        setPostForm((prev) => ({
          ...prev,
          mediaType: data.mediaType,
          mediaUrl: data.mediaUrl,
        }));
      } else {
        setPostError(data.error || 'Media upload failed.');
      }
    } catch {
      setPostError('Network error uploading media.');
    } finally {
      setUploadingMedia(false);
    }
  };

  const handlePublishStory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) {
      window.location.href = '/login?redirect=/success-stories';
      return;
    }
    setPublishingPost(true);
    setPostError('');
    try {
      const res = await fetch('/api/stories', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(postForm),
      });
      const data = await res.json();
      if (data.success) {
        setPostForm({
          title: '',
          description: '',
          forceBranch: currentUser.targetForce || 'ARMY',
          courseBatch: '',
          mediaType: 'NONE',
          mediaUrl: '',
        });
        setComposerOpen(false);
        loadStories();
      } else {
        setPostError(data.error || 'Could not publish story.');
      }
    } catch {
      setPostError('Network error publishing story.');
    } finally {
      setPublishingPost(false);
    }
  };

  const handleReact = async (storyId: string, reactionType: string) => {
    if (!currentUser) {
      window.location.href = '/login?redirect=/success-stories';
      return;
    }
    setPickerStoryId(null);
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

  const handleShare = (storyId: string) => {
    const url = `${window.location.origin}/success-stories#${storyId}`;
    navigator.clipboard?.writeText(url).catch(() => {});
    setCopiedId(storyId);
    setTimeout(() => setCopiedId(null), 2200);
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
    <div className="min-h-screen bg-canvas text-ink pt-24 pb-20 px-3 sm:px-6 lg:px-8">
      <div className="max-w-3xl mx-auto space-y-6">
        {/* Header */}
        <div className="border-b border-line pb-5 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 text-[11px] font-mono uppercase tracking-[0.22em] text-accent-gold font-bold">
              <Award className="w-3.5 h-3.5" />
              <span>{t('storiesPage.kicker')}</span>
            </div>
            <h1 className="font-military text-3xl sm:text-4xl font-black uppercase tracking-tight text-ink">
              {t('storiesPage.title')}
            </h1>
            <p className="text-xs sm:text-sm text-ink-secondary">{t('storiesPage.subtitle')}</p>
          </div>
        </div>

        {/* Facebook-Style Create Post Card */}
        <div className="rounded-2xl bg-surface border border-line-strong p-4 shadow-sm space-y-3">
          {!currentUser ? (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-forest text-white flex items-center justify-center font-bold text-sm shrink-0">
                  B
                </div>
                <span className="text-sm text-ink-secondary">
                  {lang === 'bn'
                    ? 'আপনার আইএসএসবি সাফল্যের গল্প বা অভিজ্ঞতা শেয়ার করতে সাইন ইন করুন।'
                    : 'Sign in to post your ISSB success story, photo, or video to the feed.'}
                </span>
              </div>
              <Link
                href="/login?redirect=/success-stories"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-forest text-white text-xs font-bold uppercase tracking-wider shrink-0"
              >
                <span>{t('common.signIn')}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          ) : !composerOpen ? (
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-forest text-white flex items-center justify-center font-bold text-sm shrink-0 overflow-hidden border border-accent-gold/40">
                  {currentUser.avatarUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={currentUser.avatarUrl} alt={currentUser.name} className="w-full h-full object-cover" />
                  ) : (
                    currentUser.name?.charAt(0).toUpperCase()
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setComposerOpen(true)}
                  className="flex-1 text-left px-4 py-2.5 rounded-full bg-elevated hover:bg-canvas border border-line text-sm text-ink-muted transition"
                >
                  {lang === 'bn'
                    ? `${currentUser.name}, আপনার আইএসএসবি অভিজ্ঞতা বা গ্রিন কার্ডের গল্প লিখুন...`
                    : `Share your ISSB journey or Green Card moment, ${currentUser.name}...`}
                </button>
              </div>
              <div className="pt-2 border-t border-line grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setComposerOpen(true)}
                  className="flex items-center justify-center gap-2 py-2 rounded-xl hover:bg-elevated text-xs font-semibold text-ink-secondary transition"
                >
                  <ImagePlus className="w-4 h-4 text-accent-emerald" />
                  <span>{lang === 'bn' ? 'ছবি আপলোড' : 'Photo'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setComposerOpen(true)}
                  className="flex items-center justify-center gap-2 py-2 rounded-xl hover:bg-elevated text-xs font-semibold text-ink-secondary transition"
                >
                  <VideoIcon className="w-4 h-4 text-accent-gold" />
                  <span>{lang === 'bn' ? 'ভিডিও আপলোড' : 'Video'}</span>
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handlePublishStory} className="space-y-3">
              <div className="flex items-center justify-between border-b border-line pb-2.5">
                <span className="text-sm font-bold text-ink">
                  {lang === 'bn' ? 'নতুন সাফল্যের পোস্ট তৈরি করুন' : 'Create Success Story Post'}
                </span>
                <button
                  type="button"
                  onClick={() => setComposerOpen(false)}
                  className="p-1 rounded-full hover:bg-elevated text-ink-muted"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {postError && (
                <div className="p-2.5 rounded-lg bg-accent-crimson/10 border border-accent-crimson text-accent-crimson text-xs">
                  {postError}
                </div>
              )}

              <input
                required
                value={postForm.title}
                onChange={(e) => setPostForm({ ...postForm, title: e.target.value })}
                placeholder={t('dashboard.storiesSection.storyTitlePlaceholder')}
                className="w-full px-3.5 py-2 rounded-xl bg-canvas border border-line text-sm font-semibold text-ink focus:outline-none focus:border-accent-gold"
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <select
                  value={postForm.forceBranch}
                  onChange={(e) => setPostForm({ ...postForm, forceBranch: e.target.value })}
                  className="px-3 py-2 rounded-xl bg-canvas border border-line text-xs text-ink focus:outline-none"
                >
                  <option value="ARMY">{t('auth.branchArmy')}</option>
                  <option value="NAVY">{t('auth.branchNavy')}</option>
                  <option value="AIR_FORCE">{t('auth.branchAirForce')}</option>
                </select>
                <input
                  value={postForm.courseBatch}
                  onChange={(e) => setPostForm({ ...postForm, courseBatch: e.target.value })}
                  placeholder={lang === 'bn' ? 'ব্যাচ / কোর্স (যেমন: ৯৩ বিএমএ)' : 'Batch (e.g. 93 BMA Long Course)'}
                  className="px-3 py-2 rounded-xl bg-canvas border border-line text-xs text-ink focus:outline-none"
                />
              </div>

              <textarea
                required
                rows={4}
                value={postForm.description}
                onChange={(e) => setPostForm({ ...postForm, description: e.target.value })}
                placeholder={t('dashboard.storiesSection.storyDescPlaceholder')}
                className="w-full px-3.5 py-2.5 rounded-xl bg-canvas border border-line text-sm text-ink focus:outline-none focus:border-accent-gold"
              />

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <div className="flex items-center gap-2">
                  <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-elevated hover:bg-canvas border border-line text-xs font-semibold text-ink cursor-pointer">
                    <ImagePlus className="w-4 h-4 text-accent-emerald" />
                    <span>{uploadingMedia ? '...' : lang === 'bn' ? 'ছবি/ভিডিও যোগ করুন' : 'Add Photo / Video'}</span>
                    <input
                      type="file"
                      accept="image/*,video/*"
                      className="hidden"
                      disabled={uploadingMedia}
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) handleUploadMedia(file);
                      }}
                    />
                  </label>
                  {postForm.mediaUrl && (
                    <button
                      type="button"
                      onClick={() => setPostForm({ ...postForm, mediaType: 'NONE', mediaUrl: '' })}
                      className="text-[11px] text-accent-crimson hover:underline"
                    >
                      Remove attachment
                    </button>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={publishingPost || uploadingMedia}
                  className="px-5 py-2 rounded-xl bg-forest hover:opacity-95 text-white text-xs font-bold uppercase tracking-wider disabled:opacity-50"
                >
                  {publishingPost ? 'Posting...' : lang === 'bn' ? 'পোস্ট করুন' : 'Post Story'}
                </button>
              </div>
            </form>
          )}
        </div>

        {/* Wing Filters */}
        <div className="flex flex-wrap items-center gap-2">
          {wings.map((w) => {
            const active = wingFilter === w.id;
            return (
              <button
                key={w.id}
                type="button"
                onClick={() => setWingFilter(w.id)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition ${
                  active
                    ? 'bg-forest text-white border-forest shadow-sm'
                    : 'bg-surface border-line text-ink-muted hover:text-ink hover:border-line-strong'
                }`}
              >
                {w.label}
              </button>
            );
          })}
        </div>

        {/* Facebook-Style Feed Cards */}
        {loading ? (
          <div className="py-16 flex justify-center">
            <div className="w-8 h-8 border-2 border-accent-gold border-t-transparent rounded-full animate-spin" />
          </div>
        ) : stories.length === 0 ? (
          <div className="bg-surface border border-line rounded-2xl p-12 text-center space-y-3">
            <Award className="w-10 h-10 text-ink-muted mx-auto" />
            <p className="text-sm text-ink-secondary">{t('storiesPage.empty')}</p>
          </div>
        ) : (
          <div className="space-y-5">
            {stories.map((st) => {
              const isLong = st.description.length > 280;
              const expanded = Boolean(expandedPosts[st.id]);
              const displayDesc =
                isLong && !expanded ? `${st.description.slice(0, 280)}...` : st.description;

              const activeEmojiObj = reactionButtons.find((r) => r.key === st.myReaction);
              const topReactions = reactionButtons.filter((r) => (st.reactionCounts?.[r.key] || 0) > 0);

              return (
                <article
                  key={st.id}
                  id={st.id}
                  className="rounded-2xl bg-surface border border-line-strong shadow-sm overflow-hidden transition-shadow hover:shadow-md"
                >
                  {/* 1. FB Post Author Header */}
                  <div className="px-4 sm:px-5 pt-4 pb-3 flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-11 h-11 rounded-full bg-forest text-white flex items-center justify-center font-bold text-sm shrink-0 overflow-hidden ring-2 ring-accent-gold/30">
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
                        <div className="flex flex-wrap items-center gap-1.5">
                          <h3 className="font-bold text-ink text-sm sm:text-[15px] leading-tight">
                            {st.author.name}
                          </h3>
                          {st.forceBranch && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-forest-soft text-accent-emerald text-[10px] font-mono font-bold uppercase">
                              <Shield className="w-2.5 h-2.5" />
                              {st.forceBranch.replace('_', ' ')}
                            </span>
                          )}
                        </div>
                        <div className="flex flex-wrap items-center gap-x-2 text-[11px] text-ink-muted mt-0.5">
                          <span>{formatRelativeTime(st.createdAt)}</span>
                          {st.courseBatch && (
                            <>
                              <span>·</span>
                              <span className="text-accent-gold font-medium">{st.courseBatch}</span>
                            </>
                          )}
                          {st.author.collegeOrUniversity && (
                            <>
                              <span>·</span>
                              <span className="inline-flex items-center gap-1">
                                <GraduationCap className="w-3 h-3" />
                                {st.author.collegeOrUniversity}
                              </span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleShare(st.id)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-medium text-ink-muted hover:text-ink hover:bg-elevated transition shrink-0"
                    >
                      {copiedId === st.id ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-accent-emerald" />
                          <span className="text-accent-emerald">Copied</span>
                        </>
                      ) : (
                        <>
                          <Share2 className="w-3.5 h-3.5" />
                          <span className="hidden sm:inline">Share</span>
                        </>
                      )}
                    </button>
                  </div>

                  {/* 2. Post Headline + Expandable Text */}
                  <div className="px-4 sm:px-5 pb-3 space-y-1.5">
                    <h2 className="font-bold text-ink text-base sm:text-lg leading-snug">
                      {st.title}
                    </h2>
                    <p className="text-sm text-ink-secondary leading-relaxed whitespace-pre-wrap">
                      {displayDesc}
                    </p>
                    {isLong && (
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedPosts((prev) => ({ ...prev, [st.id]: !prev[st.id] }))
                        }
                        className="text-xs font-bold text-accent-gold hover:underline"
                      >
                        {expanded ? 'See less' : 'See more'}
                      </button>
                    )}
                  </div>

                  {/* 3. Full-Bleed FB Media Frame */}
                  {st.mediaUrl && st.mediaType === 'IMAGE' && (
                    <button
                      type="button"
                      onClick={() => setLightboxImg({ url: st.mediaUrl!, title: st.title })}
                      className="block w-full bg-[#090B0D] border-y border-line overflow-hidden cursor-zoom-in"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={st.mediaUrl}
                        alt={st.title}
                        className="w-full max-h-[500px] object-contain mx-auto hover:scale-[1.01] transition-transform duration-300"
                      />
                    </button>
                  )}

                  {st.mediaUrl && st.mediaType === 'VIDEO' && (
                    <div className="bg-black border-y border-line">
                      <video
                        src={st.mediaUrl}
                        controls
                        preload="metadata"
                        className="w-full max-h-[500px] mx-auto"
                      />
                    </div>
                  )}

                  {/* 4. Engagement Count Summary Bar */}
                  <div className="px-4 sm:px-5 py-2.5 flex items-center justify-between text-xs text-ink-muted border-b border-line">
                    <div className="flex items-center gap-1.5">
                      {topReactions.length > 0 ? (
                        <span className="inline-flex items-center -space-x-1">
                          {topReactions.map((r) => (
                            <span
                              key={r.key}
                              className="w-5 h-5 rounded-full bg-elevated border border-surface flex items-center justify-center text-[11px]"
                            >
                              {r.emoji}
                            </span>
                          ))}
                        </span>
                      ) : (
                        <span className="text-[11px]">🫡</span>
                      )}
                      <span className="font-medium">
                        {st.totalReactions > 0 ? st.totalReactions : 0}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => commentRefs.current[st.id]?.focus()}
                      className="hover:underline font-medium"
                    >
                      {st.comments.length} {t('storiesPage.commentsLabel')}
                    </button>
                  </div>

                  {/* 5. Facebook-Style 3-Column Interactive Action Bar */}
                  <div className="px-2 sm:px-4 py-1.5 grid grid-cols-3 gap-1 border-b border-line relative">
                    <div
                      className="relative"
                      onMouseEnter={() => setPickerStoryId(st.id)}
                      onMouseLeave={() => setPickerStoryId(null)}
                    >
                      {pickerStoryId === st.id && (
                        <div className="absolute bottom-full left-0 mb-1 z-20 flex items-center gap-1 px-2 py-1.5 rounded-full bg-surface border border-line-strong shadow-xl">
                          {reactionButtons.map((rb) => (
                            <button
                              key={rb.key}
                              type="button"
                              onClick={() => handleReact(st.id, rb.key)}
                              title={rb.label}
                              className="w-8 h-8 rounded-full hover:bg-elevated hover:scale-125 transition-transform flex items-center justify-center text-base"
                            >
                              {rb.emoji}
                            </button>
                          ))}
                        </div>
                      )}
                      <button
                        type="button"
                        onClick={() => handleReact(st.id, st.myReaction || 'SALUTE')}
                        className={`w-full py-2 rounded-xl flex items-center justify-center gap-2 text-xs font-semibold transition ${
                          st.myReaction
                            ? 'text-accent-gold bg-accent-gold/10'
                            : 'text-ink-secondary hover:bg-elevated hover:text-ink'
                        }`}
                      >
                        {activeEmojiObj ? (
                          <span className="text-sm">{activeEmojiObj.emoji}</span>
                        ) : (
                          <ThumbsUp className="w-4 h-4" />
                        )}
                        <span>{activeEmojiObj ? activeEmojiObj.label : t('storiesPage.salute')}</span>
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => commentRefs.current[st.id]?.focus()}
                      className="w-full py-2 rounded-xl flex items-center justify-center gap-2 text-xs font-semibold text-ink-secondary hover:bg-elevated hover:text-ink transition"
                    >
                      <MessageSquare className="w-4 h-4" />
                      <span>{t('storiesPage.commentsLabel')}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleShare(st.id)}
                      className="w-full py-2 rounded-xl flex items-center justify-center gap-2 text-xs font-semibold text-ink-secondary hover:bg-elevated hover:text-ink transition"
                    >
                      {copiedId === st.id ? (
                        <Check className="w-4 h-4 text-accent-emerald" />
                      ) : (
                        <Share2 className="w-4 h-4" />
                      )}
                      <span>{copiedId === st.id ? 'Copied!' : 'Share'}</span>
                    </button>
                  </div>

                  {/* 6. Comments Section */}
                  <div className="px-4 sm:px-5 py-3.5 space-y-3 bg-canvas/40">
                    {st.comments.length > 0 && (
                      <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                        {st.comments.map((cm) => (
                          <div key={cm.id} className="flex items-start gap-2.5 group">
                            <div className="w-8 h-8 rounded-full bg-forest text-white flex items-center justify-center text-xs font-bold shrink-0 overflow-hidden mt-0.5">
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

                            <div className="flex-1 min-w-0">
                              <div className="inline-block max-w-full rounded-2xl bg-elevated px-3.5 py-2 border border-line/70">
                                <div className="flex items-center gap-1.5">
                                  <span className="text-xs font-bold text-ink">{cm.user.name}</span>
                                  {cm.user.role === 'ADMIN' && (
                                    <span className="px-1.5 py-0.2 rounded bg-accent-goldBg text-accent-goldInk text-[9px] font-mono font-bold">
                                      ADMIN
                                    </span>
                                  )}
                                </div>
                                <p className="text-xs sm:text-sm text-ink-secondary mt-0.5 break-words">
                                  {cm.message}
                                </p>
                              </div>
                              <div className="flex items-center gap-3 px-2 mt-0.5 text-[10px] text-ink-muted">
                                <span>{formatRelativeTime(cm.createdAt)}</span>
                                {currentUser &&
                                  (currentUser.id === cm.user.id || currentUser.role === 'ADMIN') && (
                                    <button
                                      type="button"
                                      onClick={() => handleDeleteComment(st.id, cm.id)}
                                      className="text-ink-muted hover:text-accent-crimson inline-flex items-center gap-0.5"
                                    >
                                      <Trash2 className="w-3 h-3" />
                                      <span>Delete</span>
                                    </button>
                                  )}
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    <form
                      onSubmit={(e) => handlePostComment(e, st.id)}
                      className="flex items-center gap-2"
                    >
                      <div className="w-8 h-8 rounded-full bg-forest text-white flex items-center justify-center text-xs font-bold shrink-0 overflow-hidden">
                        {currentUser?.avatarUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={currentUser.avatarUrl}
                            alt={currentUser.name || 'User'}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          (currentUser?.name || 'C').charAt(0).toUpperCase()
                        )}
                      </div>
                      <div className="flex-1 flex items-center rounded-full bg-canvas border border-line-strong focus-within:border-accent-gold pr-1.5">
                        <input
                          ref={(el) => {
                            commentRefs.current[st.id] = el;
                          }}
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
                          className="flex-1 px-4 py-2 bg-transparent text-xs sm:text-sm text-ink placeholder-ink-muted/60 focus:outline-none"
                        />
                        <button
                          type="submit"
                          disabled={
                            submittingComment === st.id || !(commentInputs[st.id] || '').trim()
                          }
                          className="p-1.5 rounded-full bg-forest hover:opacity-95 text-white disabled:opacity-40 transition"
                          aria-label={t('storiesPage.postCommentBtn')}
                        >
                          <Send className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </form>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* Image Lightbox */}
      {lightboxImg && (
        <div
          onClick={() => setLightboxImg(null)}
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-w-4xl w-full bg-black rounded-xl overflow-hidden border border-white/15"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={lightboxImg.url}
              alt={lightboxImg.title}
              className="max-h-[85vh] w-auto mx-auto object-contain"
            />
            <button
              type="button"
              onClick={() => setLightboxImg(null)}
              className="absolute top-3 right-3 p-2 rounded-full bg-black/70 text-white hover:bg-black"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
