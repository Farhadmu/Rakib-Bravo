'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useI18n } from '@/lib/i18n';
import {
  ArrowLeft,
  Lock,
  ShieldAlert,
  PlayCircle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  MonitorSmartphone
} from 'lucide-react';

function getOrCreateDeviceId(): string {
  if (typeof window === 'undefined') return 'server-render';
  const key = 'bravo_device_id';
  let id = localStorage.getItem(key);
  if (!id) {
    id =
      typeof crypto !== 'undefined' && crypto.randomUUID
        ? crypto.randomUUID()
        : `dev-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
    localStorage.setItem(key, id);
  }
  return id;
}

function getEmbedInfo(lesson: any): { kind: 'iframe' | 'video' | 'none'; src: string } {
  const bunnyId = (lesson?.bunnyVideoId || '').trim();
  const url = (lesson?.videoUrl || '').trim();

  if (bunnyId && url.includes('mediadelivery.net')) {
    return { kind: 'iframe', src: url };
  }
  if (url) {
    // Detect YouTube URLs
    const ytMatch = url.match(
      /(?:youtube\.com\/(?:watch\?v=|embed\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/
    );
    if (ytMatch) {
      return { kind: 'iframe', src: `https://www.youtube.com/embed/${ytMatch[1]}?rel=0` };
    }
    // Detect Vimeo URLs
    const vimeoMatch = url.match(/vimeo\.com\/(\d+)/);
    if (vimeoMatch) {
      return { kind: 'iframe', src: `https://player.vimeo.com/video/${vimeoMatch[1]}` };
    }
    if (url.includes('iframe') || url.includes('embed') || url.includes('mediadelivery.net')) {
      return { kind: 'iframe', src: url };
    }
    return { kind: 'video', src: url };
  }
  if (bunnyId) {
    return { kind: 'iframe', src: `https://iframe.mediadelivery.net/embed/library/${bunnyId}` };
  }
  return { kind: 'none', src: '' };
}

export default function CourseLearnPage({
  params
}: {
  params: { slug: string };
}) {
  const { t } = useI18n();
  const { slug } = params;

  const [loading, setLoading] = useState(true);
  const [authRequired, setAuthRequired] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [data, setData] = useState<any | null>(null);
  const [user, setUser] = useState<any | null>(null);
  const [activeLessonId, setActiveLessonId] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const deviceId = getOrCreateDeviceId();
        const [meRes, learnRes] = await Promise.all([
          fetch('/api/auth/me', { credentials: 'include' }),
          fetch(`/api/student/learn/${encodeURIComponent(slug)}`, {
            credentials: 'include',
            headers: {
              'x-device-id': deviceId
            }
          })
        ]);

        if (meRes.ok) {
          const meData = await meRes.json();
          if (meData?.success) setUser(meData.user);
        }

        if (learnRes.status === 401 || learnRes.status === 403) {
          setAuthRequired(true);
          setLoading(false);
          return;
        }

        const learnData = await learnRes.json();
        if (!learnData.success) {
          setErrorMsg(learnData.message || 'Course could not be loaded.');
        } else {
          setData(learnData);
          if (learnData.lessons && learnData.lessons.length > 0) {
            setActiveLessonId(learnData.lessons[0].id);
          }
        }
      } catch (err) {
        console.error(err);
        setErrorMsg('Failed to connect to learning server.');
      } finally {
        setLoading(false);
      }
    };

    load();
  }, [slug]);

  if (loading) {
    return (
      <div className="min-h-screen bg-canvas text-ink flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-2 border-accent-gold border-t-transparent rounded-full animate-spin" />
          <p className="text-sm text-ink-muted">{t('common.loading')}</p>
        </div>
      </div>
    );
  }

  if (authRequired) {
    return (
      <div className="min-h-screen bg-canvas text-ink flex items-center justify-center p-4 pt-24">
        <div className="max-w-md w-full bg-surface border border-line rounded-xl p-6 text-center space-y-4">
          <Lock className="w-10 h-10 text-accent-gold mx-auto" />
          <h1 className="text-xl font-bold text-ink">{t('dashboard.signInRequired')}</h1>
          <p className="text-sm text-ink-muted">{t('dashboard.signInPrompt')}</p>
          <div className="flex gap-3 pt-2">
            <Link
              href="/login"
              className="flex-1 py-2.5 px-4 rounded-lg bg-forest text-white text-sm font-semibold transition"
            >
              {t('common.signIn')}
            </Link>
            <Link
              href="/"
              className="flex-1 py-2.5 px-4 rounded-lg bg-elevated text-ink text-sm font-semibold border border-line transition"
            >
              {t('common.backHome')}
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (errorMsg || !data) {
    return (
      <div className="min-h-screen bg-canvas text-ink flex items-center justify-center p-4 pt-24">
        <div className="max-w-md w-full bg-surface border border-line rounded-xl p-6 text-center space-y-4">
          <ShieldAlert className="w-10 h-10 text-accent-crimson mx-auto" />
          <h1 className="text-xl font-bold text-ink">Course Unavailable</h1>
          <p className="text-sm text-ink-muted">{errorMsg || 'This course was not found.'}</p>
          <Link
            href="/dashboard"
            className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-elevated text-ink text-sm font-semibold border border-line"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{t('common.backDashboard')}</span>
          </Link>
        </div>
      </div>
    );
  }

  if (!data.hasCourseAccess) {
    return (
      <div className="min-h-screen bg-canvas text-ink flex items-center justify-center p-4 pt-24">
        <div className="max-w-lg w-full bg-surface border border-line rounded-xl p-6 text-center space-y-4">
          <div className="w-12 h-12 rounded-full bg-elevated border border-line flex items-center justify-center mx-auto">
            <Lock className="w-6 h-6 text-accent-gold" />
          </div>
          <h1 className="text-xl font-bold text-ink">Course Access Locked</h1>
          <p className="text-sm text-ink-muted">
            You do not have an active grant for{' '}
            <span className="text-ink font-semibold">{data.course?.title}</span>.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 pt-2 justify-center">
            <Link
              href="/dashboard"
              className="px-4 py-2.5 rounded-lg bg-forest text-white text-sm font-semibold transition"
            >
              {t('common.backDashboard')}
            </Link>
            <Link
              href="/courses"
              className="px-4 py-2.5 rounded-lg bg-elevated text-ink text-sm font-semibold border border-line transition"
            >
              {t('dashboard.nav.browseCourses')}
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (data.deviceBlocked || data.deviceLimitReached) {
    return (
      <div className="min-h-screen bg-canvas text-ink flex items-center justify-center p-4 pt-24">
        <div className="max-w-lg w-full bg-surface border border-accent-crimson/40 rounded-xl p-6 text-center space-y-4">
          <div className="w-12 h-12 rounded-full bg-accent-crimson/10 border border-accent-crimson/30 flex items-center justify-center mx-auto">
            <MonitorSmartphone className="w-6 h-6 text-accent-crimson" />
          </div>
          <h1 className="text-xl font-bold text-ink">
            {data.deviceBlocked ? 'Device Blocked' : 'Maximum Device Limit Reached'}
          </h1>
          <p className="text-sm text-ink-secondary">
            {data.deviceBlocked
              ? 'This device has been blocked by an administrator for security reasons.'
              : `Your account has reached the maximum of ${data.maxDevices || 2} registered devices.`}
          </p>
          <Link
            href="/dashboard"
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-elevated text-ink text-sm font-semibold border border-line transition"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{t('common.backDashboard')}</span>
          </Link>
        </div>
      </div>
    );
  }

  const lessons = data.lessons || [];
  const activeIndex = lessons.findIndex((l: any) => l.id === activeLessonId);
  const currentLesson = activeIndex >= 0 ? lessons[activeIndex] : lessons[0] || null;
  const media = getEmbedInfo(currentLesson);

  return (
    <div className="min-h-screen bg-canvas text-ink pt-24 pb-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 bg-surface border border-line rounded-xl p-4">
          <div className="space-y-1">
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-accent-gold hover:underline"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>{t('common.backDashboard')}</span>
            </Link>
            <h1 className="text-lg sm:text-xl font-bold text-ink">{data.course?.title}</h1>
          </div>
          <div className="flex items-center gap-2 text-xs text-ink-muted">
            <CheckCircle2 className="w-4 h-4 text-accent-emerald" />
            <span>{t('dashboard.lessonsCount', { count: lessons.length })}</span>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-4">
            <div className="relative aspect-video bg-black border border-line rounded-xl overflow-hidden flex items-center justify-center">
              {currentLesson ? (
                <>
                  {media.kind === 'iframe' && (
                    <iframe
                      src={media.src}
                      title={currentLesson.title}
                      className="w-full h-full"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                    />
                  )}
                  {media.kind === 'video' && (
                    <video
                      key={currentLesson.id}
                      src={media.src}
                      controls
                      controlsList="nodownload"
                      className="w-full h-full"
                    />
                  )}
                  {media.kind === 'none' && (
                    <div className="text-center p-6 space-y-2">
                      <PlayCircle className="w-10 h-10 text-slate-400 mx-auto" />
                      <p className="text-sm font-semibold text-slate-300">
                        Video URL not configured for this lesson
                      </p>
                    </div>
                  )}

                  {user && (
                    <div className="pointer-events-none select-none absolute top-3 right-3 px-2.5 py-1 rounded bg-black/50 text-[11px] text-white/70 font-mono">
                      {user.name || 'Student'} • {user.email}
                    </div>
                  )}
                </>
              ) : (
                <div className="text-center p-6">
                  <p className="text-sm text-slate-400">No active lessons published in this course yet.</p>
                </div>
              )}
            </div>

            {currentLesson && (
              <div className="bg-surface border border-line rounded-xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                  <span className="text-xs font-semibold text-accent-emerald uppercase">
                    Lesson {currentLesson.order ?? activeIndex + 1}
                  </span>
                  <h2 className="text-base sm:text-lg font-bold text-ink mt-0.5">
                    {currentLesson.title}
                  </h2>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    disabled={activeIndex <= 0}
                    onClick={() => setActiveLessonId(lessons[activeIndex - 1].id)}
                    className="inline-flex items-center gap-1 px-3 py-2 rounded-lg bg-elevated disabled:opacity-40 text-xs font-semibold text-ink border border-line transition"
                  >
                    <ChevronLeft className="w-4 h-4" />
                    <span>{t('common.previous')}</span>
                  </button>
                  <button
                    disabled={activeIndex < 0 || activeIndex >= lessons.length - 1}
                    onClick={() => setActiveLessonId(lessons[activeIndex + 1].id)}
                    className="inline-flex items-center gap-1 px-3 py-2 rounded-lg bg-forest disabled:opacity-40 text-xs font-semibold text-white transition"
                  >
                    <span>{t('common.next')}</span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className="bg-surface border border-line rounded-xl overflow-hidden flex flex-col max-h-[600px]">
            <div className="px-4 py-3.5 border-b border-line">
              <h3 className="text-sm font-bold text-ink">{t('courses.detail.syllabusTitle')}</h3>
              <p className="text-xs text-ink-muted">{t('dashboard.lessonsCount', { count: lessons.length })}</p>
            </div>
            <div className="overflow-y-auto divide-y divide-line">
              {lessons.length === 0 ? (
                <div className="p-6 text-center text-xs text-ink-muted">No lessons yet.</div>
              ) : (
                lessons.map((lesson: any, idx: number) => {
                  const isActive = currentLesson?.id === lesson.id;
                  return (
                    <button
                      key={lesson.id}
                      onClick={() => setActiveLessonId(lesson.id)}
                      className={`w-full text-left px-4 py-3.5 flex items-start gap-3 transition ${
                        isActive ? 'bg-forest-soft border-l-2 border-accent-emerald' : 'hover:bg-elevated/60'
                      }`}
                    >
                      <span
                        className={`w-6 h-6 rounded-full text-xs font-bold flex items-center justify-center shrink-0 mt-0.5 ${
                          isActive
                            ? 'bg-forest text-white'
                            : 'bg-elevated text-ink-muted border border-line'
                        }`}
                      >
                        {lesson.order ?? idx + 1}
                      </span>
                      <div className="min-w-0">
                        <p className={`text-sm font-medium leading-snug ${isActive ? 'text-accent-emerald font-semibold' : 'text-ink'}`}>
                          {lesson.title}
                        </p>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
