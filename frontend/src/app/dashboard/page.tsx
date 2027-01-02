'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  LayoutDashboard,
  BookOpen,
  ClipboardCheck,
  HelpCircle,
  Bell,
  LogOut,
  Menu,
  X,
  Award,
  TrendingUp,
  CheckCircle2,
  Clock,
  ChevronRight,
  ExternalLink,
  ShieldCheck,
  PlayCircle,
  MessageSquare,
  Check,
  Home,
  User as UserIcon,
  Calendar,
  Brain,
  Eye,
  Sparkles,
  ChevronDown,
  Zap,
  FileText,
  AlertTriangle,
  Layers,
  Shield,
  Compass,
  Camera,
  GraduationCap,
  Save,
  Trash2,
  Lock,
  Upload,
  Smartphone,
  Video,
  Send,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { IssbCourseHub, IssbCourseView } from '@/components/IssbCourseHub';
import { ThemeLangControls } from '@/components/ThemeLangControls';
import { useI18n } from '@/lib/i18n';

type TabKey = 'overview' | 'issb' | 'profile' | 'stories' | 'doubts' | 'notifications';

export default function StudentDashboardPage() {
  const router = useRouter();
  const { t } = useI18n();

  const [activeTab, setActiveTab] = useState<TabKey>('overview');
  const [issbView, setIssbView] = useState<IssbCourseView>('iq-verbal');
  const [issbMenuOpen, setIssbMenuOpen] = useState(true);
  const [iqSubOpen, setIqSubOpen] = useState(true);
  const [psychSubOpen, setPsychSubOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState(false);

  const [user, setUser] = useState<any | null>(null);
  const [stats, setStats] = useState({
    coursesCount: 0,
    testsTaken: 0,
    avgPercent: 0,
    bestPercent: 0,
    unreadNotifications: 0,
    doubtsCount: 0,
  });
  const [courses, setCourses] = useState<any[]>([]);
  const [attempts, setAttempts] = useState<any[]>([]);
  const [practiceSessions, setPracticeSessions] = useState<any[]>([]);
  const [practiceFilter, setPracticeFilter] = useState<'ALL' | 'PPDT' | 'WAT' | 'TAT' | 'SRT' | 'SCT'>('ALL');
  const [activity, setActivity] = useState<any[]>([]);
  const [lastActive, setLastActive] = useState<string | null>(null);
  const [whatsappGroups, setWhatsappGroups] = useState<any[]>([]);
  const [branches, setBranches] = useState<any[]>([]);

  const [reviewAttemptId, setReviewAttemptId] = useState<string | null>(null);

  const [doubts, setDoubts] = useState<any[]>([]);
  const [doubtsLoading, setDoubtsLoading] = useState(false);
  const [doubtFilter, setDoubtFilter] = useState<'all' | 'pending' | 'resolved'>('all');
  const [doubtForm, setDoubtForm] = useState({
    category: 'IQ',
    subject: '',
    message: '',
  });
  const [doubtSubmitting, setDoubtSubmitting] = useState(false);
  const [doubtNotice, setDoubtNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const [notifications, setNotifications] = useState<any[]>([]);
  const [notifLoading, setNotifLoading] = useState(false);

  const [profileForm, setProfileForm] = useState({
    name: '',
    phone: '',
    targetForce: 'ARMY',
    collegeOrUniversity: '',
    studentRoll: '',
    batchNumber: '',
    preparationGoal: '',
    bio: '',
    avatarUrl: '' as string | null,
  });
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileNotice, setProfileNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [activeSessions, setActiveSessions] = useState<any[]>([]);
  const [currentSessionId, setCurrentSessionId] = useState<string | null>(null);

  // Success Stories (Candidate Upload)
  const [myStories, setMyStories] = useState<any[]>([]);
  const [storiesLoading, setStoriesLoading] = useState(false);
  const [storyForm, setStoryForm] = useState({
    title: '',
    description: '',
    forceBranch: 'ARMY',
    courseBatch: '',
    mediaType: 'NONE' as 'NONE' | 'IMAGE' | 'VIDEO',
    mediaUrl: '',
  });
  const [storyUploadingMedia, setStoryUploadingMedia] = useState(false);
  const [storySubmitting, setStorySubmitting] = useState(false);
  const [storyNotice, setStoryNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const syncProfileForm = useCallback((u: any) => {
    if (!u) return;
    setProfileForm({
      name: u.name || '',
      phone: u.phone || '',
      targetForce: u.targetForce || 'ARMY',
      collegeOrUniversity: u.studentProfile?.collegeOrUniversity || '',
      studentRoll: u.studentProfile?.studentRoll || '',
      batchNumber: u.studentProfile?.batchNumber || '',
      preparationGoal: u.studentProfile?.preparationGoal || '',
      bio: u.studentProfile?.bio || '',
      avatarUrl: u.avatarUrl || '',
    });
  }, []);

  const fetchDashboard = useCallback(async () => {
    try {
      const res = await fetch('/api/student/dashboard', { credentials: 'include' });
      if (res.status === 401 || res.status === 403) {
        try {
          localStorage.removeItem('bravo_user');
        } catch {}
        setAuthError(true);
        setLoading(false);
        return;
      }
      const data = await res.json();
      if (data.success) {
        setUser(data.user);
        syncProfileForm(data.user);
        setActiveSessions(data.user?.activeSessions || []);
        setCurrentSessionId(data.currentSessionId || null);
        setStats(data.stats);
        setCourses(data.courses || []);
        setAttempts(data.attempts || []);
        setPracticeSessions(data.practiceSessions || []);
        setActivity(data.activity || []);
        setLastActive(data.lastActive || null);
        setWhatsappGroups(data.whatsappGroups || []);
        setBranches(data.branches || []);
        setAuthError(false);
      } else {
        setAuthError(true);
      }
    } catch (err) {
      console.error('Dashboard load failed', err);
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchDoubts = useCallback(async () => {
    setDoubtsLoading(true);
    try {
      const res = await fetch('/api/student/doubts', { credentials: 'include' });
      const data = await res.json();
      if (data.success) setDoubts(data.doubts || []);
    } catch (err) {
      console.error('Failed to load doubts', err);
    } finally {
      setDoubtsLoading(false);
    }
  }, []);

  const fetchNotifications = useCallback(async () => {
    setNotifLoading(true);
    try {
      const res = await fetch('/api/student/notifications', { credentials: 'include' });
      const data = await res.json();
      if (data.success) {
        setNotifications(data.notifications || []);
        setStats((prev) => ({
          ...prev,
          unreadNotifications: data.unreadCount ?? prev.unreadNotifications,
        }));
      }
    } catch (err) {
      console.error('Failed to load notifications', err);
    } finally {
      setNotifLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  const fetchMyStories = useCallback(async () => {
    setStoriesLoading(true);
    try {
      const res = await fetch('/api/stories?mine=true', { credentials: 'include' });
      const data = await res.json();
      if (data.success) setMyStories(data.stories || []);
    } catch {}
    setStoriesLoading(false);
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const tabParam = params.get('tab');
    if (
      tabParam === 'overview' ||
      tabParam === 'issb' ||
      tabParam === 'profile' ||
      tabParam === 'stories' ||
      tabParam === 'doubts' ||
      tabParam === 'notifications'
    ) {
      setActiveTab(tabParam);
    }
  }, []);

  useEffect(() => {
    if (activeTab === 'doubts') fetchDoubts();
    else if (activeTab === 'notifications') fetchNotifications();
    else if (activeTab === 'stories') fetchMyStories();
  }, [activeTab, fetchDoubts, fetchNotifications, fetchMyStories]);

  const handleSubmitDoubt = async (e: React.FormEvent) => {
    e.preventDefault();
    setDoubtNotice(null);
    if (!doubtForm.subject.trim() || !doubtForm.message.trim()) {
      setDoubtNotice({ type: 'error', text: t('dashboard.doubtForm.errorMsg') });
      return;
    }
    setDoubtSubmitting(true);
    try {
      const res = await fetch('/api/student/doubts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          category: doubtForm.category,
          subject: doubtForm.subject.trim(),
          message: doubtForm.message.trim(),
        }),
      });
      const data = await res.json();
      if (data.success && data.doubt) {
        setDoubts((prev) => [data.doubt, ...prev]);
        setStats((prev) => ({ ...prev, doubtsCount: (prev.doubtsCount || 0) + 1 }));
        setDoubtForm((prev) => ({ ...prev, subject: '', message: '' }));
        setDoubtNotice({ type: 'success', text: t('dashboard.doubtForm.successMsg') });
      } else {
        setDoubtNotice({ type: 'error', text: data.error || t('dashboard.doubtForm.errorMsg') });
      }
    } catch {
      setDoubtNotice({ type: 'error', text: t('dashboard.doubtForm.errorMsg') });
    } finally {
      setDoubtSubmitting(false);
    }
  };

  const handleLogout = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' });
    } catch {}
    try {
      localStorage.removeItem('bravo_user');
      localStorage.removeItem('bravo_token');
    } catch {}
    router.push('/login');
  };

  const markNotificationRead = async (id: string) => {
    try {
      const res = await fetch(`/api/student/notifications/${id}/read`, {
        method: 'POST',
        credentials: 'include',
      });
      const data = await res.json();
      if (data.success) {
        setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, isRead: true } : n)));
        setStats((prev) => ({
          ...prev,
          unreadNotifications: Math.max(0, prev.unreadNotifications - 1),
        }));
      }
    } catch (err) {
      console.error(err);
    }
  };

  const markAllNotificationsRead = async () => {
    try {
      const res = await fetch('/api/student/notifications/read-all', {
        method: 'POST',
        credentials: 'include',
      });
      const data = await res.json();
      if (data.success) {
        setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
        setStats((prev) => ({ ...prev, unreadNotifications: 0 }));
      }
    } catch (err) {
      console.error(err);
    }
  };

  const openAttemptReview = (attemptId: string) => {
    setReviewAttemptId(attemptId);
    setIssbView('iq-verbal');
    setActiveTab('issb');
  };

  const handleAvatarFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!/^image\/(jpeg|jpg|png|webp)$/i.test(file.type)) {
      setProfileNotice({ type: 'error', text: t('dashboard.profile.photoInvalidError') });
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const img = new window.Image();
      img.onload = () => {
        const size = 320;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
        const compactDataUrl = canvas.toDataURL('image/jpeg', 0.84);
        setProfileForm((prev) => ({ ...prev, avatarUrl: compactDataUrl }));
        setProfileNotice(null);
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileSaving(true);
    setProfileNotice(null);
    try {
      const res = await fetch('/api/student/profile', {
        method: 'PUT',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(profileForm),
      });
      const data = await res.json();
      if (data.success && data.user) {
        setUser((prev: any) => ({ ...(prev || {}), ...data.user }));
        syncProfileForm(data.user);
        try {
          const existingRaw = localStorage.getItem('bravo_user');
          const existing = existingRaw ? JSON.parse(existingRaw) : {};
          localStorage.setItem('bravo_user', JSON.stringify({ ...existing, ...data.user }));
          window.dispatchEvent(new Event('bravo-user-updated'));
        } catch {}
        setProfileNotice({ type: 'success', text: t('dashboard.profile.saveSuccess') });
      } else {
        setProfileNotice({ type: 'error', text: data.error || t('dashboard.profile.saveError') });
      }
    } catch {
      setProfileNotice({ type: 'error', text: t('dashboard.profile.saveError') });
    } finally {
      setProfileSaving(false);
    }
  };

  const handleLogoutDevice = async (sessionId: string) => {
    try {
      const res = await fetch(`/api/student/sessions/${sessionId}`, {
        method: 'DELETE',
        credentials: 'include',
      });
      const data = await res.json();
      if (data.success) {
        if (data.loggedOutCurrent) {
          try {
            localStorage.removeItem('bravo_user');
          } catch {}
          router.push('/login');
          return;
        }
        setActiveSessions((prev) => prev.filter((s) => s.id !== sessionId));
      }
    } catch {}
  };

  const handleStoryMediaUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setStoryNotice(null);
    setStoryUploadingMedia(true);
    try {
      const res = await fetch('/api/stories/upload', {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': file.type || 'application/octet-stream',
        },
        body: file,
      });
      const data = await res.json();
      if (data.success) {
        setStoryForm((prev) => ({
          ...prev,
          mediaType: data.mediaType,
          mediaUrl: data.mediaUrl,
        }));
      } else {
        setStoryNotice({ type: 'error', text: data.error || 'Upload failed.' });
      }
    } catch {
      setStoryNotice({ type: 'error', text: 'Failed to upload media file.' });
    } finally {
      setStoryUploadingMedia(false);
      e.target.value = '';
    }
  };

  const handlePublishStory = async (e: React.FormEvent) => {
    e.preventDefault();
    setStoryNotice(null);
    setStorySubmitting(true);
    try {
      const res = await fetch('/api/stories', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(storyForm),
      });
      const data = await res.json();
      if (data.success) {
        setStoryForm({
          title: '',
          description: '',
          forceBranch: user?.targetForce || 'ARMY',
          courseBatch: user?.studentProfile?.batchNumber || '',
          mediaType: 'NONE',
          mediaUrl: '',
        });
        setStoryNotice({ type: 'success', text: t('dashboard.storiesTab.submitSuccess') });
        fetchMyStories();
      } else {
        setStoryNotice({ type: 'error', text: data.error || 'Could not publish story.' });
      }
    } catch {
      setStoryNotice({ type: 'error', text: 'Failed to publish success story.' });
    } finally {
      setStorySubmitting(false);
    }
  };

  const handleDeleteMyStory = async (storyId: string) => {
    if (!confirm('Delete this success story permanently?')) return;
    try {
      const res = await fetch(`/api/stories/${storyId}`, {
        method: 'DELETE',
        credentials: 'include',
      });
      const data = await res.json();
      if (data.success) {
        setMyStories((prev) => prev.filter((s) => s.id !== storyId));
      }
    } catch {}
  };

  const openIssbSection = (view: IssbCourseView) => {
    if (view !== 'iq-verbal') setReviewAttemptId(null);
    setIssbView(view);
    setActiveTab('issb');
    if (view.startsWith('iq')) setIqSubOpen(true);
    if (view.startsWith('psych')) setPsychSubOpen(true);
    setMobileMenuOpen(false);
  };

  const formatDate = (iso?: string | null) => {
    if (!iso) return '—';
    try {
      return new Date(iso).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      });
    } catch {
      return '—';
    }
  };

  const formatDateTime = (iso?: string | null) => {
    if (!iso) return '—';
    try {
      return new Date(iso).toLocaleString('en-US', {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return '—';
    }
  };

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

  if (authError || !user) {
    return (
      <div className="min-h-screen bg-canvas text-ink flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-surface border border-line rounded-xl p-6 text-center space-y-4 shadow-sm">
          <div className="w-12 h-12 rounded-full bg-elevated border border-line flex items-center justify-center mx-auto">
            <ShieldCheck className="w-6 h-6 text-accent-emerald" />
          </div>
          <h1 className="text-xl font-bold text-ink">{t('dashboard.signInRequired')}</h1>
          <p className="text-sm text-ink-muted">{t('dashboard.signInPrompt')}</p>
          <div className="flex flex-col sm:flex-row gap-3 pt-2">
            <Link
              href="/login"
              className="flex-1 py-2.5 px-4 rounded-lg bg-forest text-white font-semibold text-sm transition"
            >
              {t('common.signIn')}
            </Link>
            <Link
              href="/exam/iq"
              className="flex-1 py-2.5 px-4 rounded-lg bg-elevated text-ink font-semibold text-sm border border-line transition"
            >
              {t('home.ctaFreeTest')}
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const navItems: { key: TabKey; label: string; icon: React.ReactNode; badge?: number }[] = [
    { key: 'overview', label: t('dashboard.nav.overview'), icon: <LayoutDashboard className="w-4 h-4" /> },
    { key: 'stories', label: t('dashboard.nav.successStories'), icon: <Award className="w-4 h-4" /> },
    { key: 'profile', label: t('dashboard.nav.profile'), icon: <UserIcon className="w-4 h-4" /> },
    {
      key: 'doubts',
      label: t('dashboard.nav.doubts'),
      icon: <HelpCircle className="w-4 h-4" />,
      badge: stats.doubtsCount > 0 ? stats.doubtsCount : undefined,
    },
    {
      key: 'notifications',
      label: t('dashboard.nav.notifications'),
      icon: <Bell className="w-4 h-4" />,
      badge: stats.unreadNotifications > 0 ? stats.unreadNotifications : undefined,
    },
  ];

  const filteredDoubts = doubts.filter((d) => {
    if (doubtFilter === 'pending') return !d.isResolved;
    if (doubtFilter === 'resolved') return d.isResolved;
    return true;
  });

  const levelStyles: Record<string, string> = {
    success: 'border-accent-emerald/40 bg-forest-soft text-accent-emerald',
    warning: 'border-accent-gold/40 bg-elevated text-accent-gold',
    error: 'border-accent-crimson/40 bg-accent-crimson/10 text-accent-crimson',
    info: 'border-line bg-elevated text-ink-secondary',
  };

  return (
    <div className="min-h-screen bg-canvas text-ink flex flex-col lg:flex-row">
      {/* Mobile Header */}
      <header className="lg:hidden sticky top-0 z-30 bg-surface border-b border-line px-4 py-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/bravo-emblem-transparent.png"
            alt="Bravo Academy Crest"
            className="w-8 h-8 object-contain shrink-0"
          />
          <div className="min-w-0">
            <p className="text-sm font-bold text-ink leading-tight truncate">{t('common.brandName')}</p>
            <p className="text-[11px] text-accent-gold truncate">{t('dashboard.portalLabel')}</p>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={() => setActiveTab('notifications')}
            className="relative p-2 rounded-lg bg-elevated border border-line text-ink"
            aria-label="Notifications"
          >
            <Bell className="w-4 h-4" />
            {stats.unreadNotifications > 0 && (
              <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-accent-crimson text-[10px] font-bold text-white flex items-center justify-center">
                {stats.unreadNotifications}
              </span>
            )}
          </button>
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="p-2 rounded-lg bg-elevated border border-line text-ink"
            aria-label="Menu"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </header>

      {/* Left Sidebar (Pinned sticky on desktop so it stays in place when main page scrolls) */}
      <aside
        className={`${
          mobileMenuOpen ? 'block' : 'hidden'
        } lg:block w-full lg:w-72 shrink-0 bg-surface border-b lg:border-b-0 lg:border-r border-line flex flex-col justify-between lg:sticky lg:top-0 lg:h-screen lg:overflow-y-auto self-start z-20`}
      >
        <div className="p-4 space-y-5">
          {/* Desktop Logo */}
          <div className="hidden lg:flex items-center gap-3 px-1 pt-1">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/bravo-emblem-transparent.png"
              alt="Bravo Academy Crest"
              className="w-9 h-9 object-contain shrink-0"
            />
            <div>
              <h1 className="text-sm font-bold text-ink tracking-tight">{t('common.brandName')}</h1>
              <p className="text-[11px] text-accent-gold">{t('dashboard.portalLabel')}</p>
            </div>
          </div>

          {/* Profile Card */}
          <button
            type="button"
            onClick={() => {
              setActiveTab('profile');
              setMobileMenuOpen(false);
            }}
            className="w-full text-left p-3 rounded-xl bg-elevated/60 hover:bg-elevated border border-line hover:border-line-strong flex items-center gap-3 transition group"
          >
            <div className="w-10 h-10 rounded-full bg-forest text-white flex items-center justify-center font-bold text-sm shrink-0 overflow-hidden border border-line-strong">
              {user.avatarUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={user.avatarUrl} alt={user.name || 'Candidate'} className="w-full h-full object-cover" />
              ) : (
                (user.name || user.email || 'S').charAt(0).toUpperCase()
              )}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-ink truncate group-hover:text-accent-gold transition-colors">
                {user.name || 'Candidate'}
              </p>
              <p className="text-[11px] text-ink-muted truncate">
                {user.studentProfile?.collegeOrUniversity || user.email}
              </p>
            </div>
            <Camera className="w-3.5 h-3.5 text-ink-muted group-hover:text-accent-gold shrink-0" />
          </button>

          {/* Theme & Language Controls */}
          <div className="px-1">
            <ThemeLangControls fullWidth />
          </div>

          {/* ISSB COURSE LEFT SIDEBAR MENU (TOP SECTION) */}
          <div className="pt-3 border-t border-line space-y-1.5">
            <button
              type="button"
              onClick={() => setIssbMenuOpen((v) => !v)}
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-xs font-bold uppercase tracking-wider border transition ${
                activeTab === 'issb'
                  ? 'bg-forest-soft border-line-strong text-accent-gold'
                  : 'bg-elevated/60 border-line text-ink hover:border-line-strong'
              }`}
            >
              <span className="flex items-center gap-2">
                <Shield className="w-4 h-4 text-accent-gold" />
                <span>{t('dashboard.nav.issbCourse')}</span>
              </span>
              <ChevronDown
                className={`w-4 h-4 transition-transform duration-200 ${issbMenuOpen ? 'rotate-180' : ''}`}
              />
            </button>

            <AnimatePresence initial={false}>
              {issbMenuOpen && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.2 }}
                  className="overflow-hidden pl-1 space-y-1"
                >
                  {/* 1. IQ */}
                  <div>
                    <button
                      type="button"
                      onClick={() => {
                        setIqSubOpen((v) => !v);
                        openIssbSection('iq-verbal');
                      }}
                      className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-sm font-medium transition ${
                        activeTab === 'issb' && issbView.startsWith('iq')
                          ? 'bg-elevated text-ink border border-line-strong'
                          : 'text-ink-secondary hover:bg-elevated/70 hover:text-ink'
                      }`}
                    >
                      <span className="flex items-center gap-2.5">
                        <Brain className="w-4 h-4 text-accent-emerald" />
                        <span>{t('dashboard.nav.iq')}</span>
                      </span>
                      <span className="flex items-center gap-1.5">
                        {!(user.role === 'ADMIN' || user.iqAccess) && (
                          <Lock className="w-3 h-3 text-accent-gold" />
                        )}
                        <ChevronDown
                          className={`w-3.5 h-3.5 transition-transform duration-200 ${iqSubOpen ? 'rotate-180' : ''}`}
                        />
                      </span>
                    </button>

                    <AnimatePresence initial={false}>
                      {iqSubOpen && (
                        <motion.div
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: 'auto' }}
                          exit={{ opacity: 0, height: 0 }}
                          transition={{ duration: 0.18 }}
                          className="overflow-hidden pl-4 mt-1 space-y-1 border-l border-line ml-3"
                        >
                          <button
                            type="button"
                            onClick={() => openIssbSection('iq-verbal')}
                            className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs font-medium transition ${
                              activeTab === 'issb' && issbView === 'iq-verbal'
                                ? 'bg-forest text-white'
                                : 'text-ink-muted hover:text-ink hover:bg-elevated/60'
                            }`}
                          >
                            <span className="flex items-center gap-2">
                              <FileText className="w-3.5 h-3.5" />
                              <span>{t('dashboard.nav.verbal')}</span>
                            </span>
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-black/15">17</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => openIssbSection('iq-nonverbal')}
                            className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs font-medium transition ${
                              activeTab === 'issb' && issbView === 'iq-nonverbal'
                                ? 'bg-forest text-white'
                                : 'text-ink-muted hover:text-ink hover:bg-elevated/60'
                            }`}
                          >
                            <span className="flex items-center gap-2">
                              <Layers className="w-3.5 h-3.5" />
                              <span>{t('dashboard.nav.nonVerbal')}</span>
                            </span>
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-black/15">8</span>
                          </button>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>

                  {/* 2. PPDT */}
                  <button
                    type="button"
                    onClick={() => openIssbSection('ppdt')}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-sm font-medium transition ${
                      activeTab === 'issb' && issbView === 'ppdt'
                        ? 'bg-forest text-white'
                        : 'text-ink-secondary hover:bg-elevated/70 hover:text-ink'
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <Eye className="w-4 h-4 text-accent-gold" />
                      <span>{t('dashboard.nav.ppdt')}</span>
                    </span>
                    {!(user.role === 'ADMIN' || user.ppdtAccess) ? (
                      <Lock className="w-3.5 h-3.5 text-accent-gold" />
                    ) : (
                      <span
                        className={`text-[10px] px-1.5 py-0.5 rounded-full font-mono ${
                          activeTab === 'issb' && issbView === 'ppdt'
                            ? 'bg-white/20 text-white'
                            : 'bg-elevated text-accent-gold'
                        }`}
                      >
                        40
                      </span>
                    )}
                  </button>

                  {/* 3. Psychology Test */}
                  <div>
                    <button
                      type="button"
                      onClick={() => {
                        setPsychSubOpen((v) => !v);
                        openIssbSection('psych-hub');
                      }}
                      className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-sm font-medium transition ${
                        activeTab === 'issb' && issbView.startsWith('psych')
                          ? 'bg-elevated text-ink border border-line-strong'
                          : 'text-ink-secondary hover:bg-elevated/70 hover:text-ink'
                      }`}
                    >
                      <span className="flex items-center gap-2.5">
                        <Sparkles className="w-4 h-4 text-accent-gold" />
                        <span>{t('dashboard.nav.psychologyTest')}</span>
                      </span>
                      <span className="flex items-center gap-1.5">
                        {!(user.role === 'ADMIN' || user.psychAccess) && (
                          <Lock className="w-3 h-3 text-accent-gold" />
                        )}
                        <ChevronDown
                          className={`w-3.5 h-3.5 transition-transform duration-200 ${psychSubOpen ? 'rotate-180' : ''}`}
                        />
                      </span>
                    </button>

                    <AnimatePresence initial={false}>
                      {psychSubOpen && (
                        <motion.div
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: 'auto' }}
                          exit={{ opacity: 0, height: 0 }}
                          transition={{ duration: 0.18 }}
                          className="overflow-hidden pl-4 mt-1 space-y-1 border-l border-line ml-3"
                        >
                          {[
                            { view: 'psych-wat' as IssbCourseView, label: t('dashboard.nav.wat'), badge: '10×80', icon: Zap },
                            { view: 'psych-tat' as IssbCourseView, label: t('dashboard.nav.tat'), badge: '20', icon: Eye },
                            { view: 'psych-srt' as IssbCourseView, label: t('dashboard.nav.srt'), badge: '60', icon: AlertTriangle },
                            { view: 'psych-sct' as IssbCourseView, label: t('dashboard.nav.incompleteSentence'), badge: '10×25', icon: FileText },
                          ].map((sub) => {
                            const SubIcon = sub.icon;
                            const isSubActive = activeTab === 'issb' && issbView === sub.view;
                            return (
                              <button
                                key={sub.view}
                                type="button"
                                onClick={() => openIssbSection(sub.view)}
                                className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-xs font-medium transition ${
                                  isSubActive
                                    ? 'bg-forest text-white'
                                    : 'text-ink-muted hover:text-ink hover:bg-elevated/60'
                                }`}
                              >
                                <span className="flex items-center gap-2 min-w-0">
                                  <SubIcon className="w-3.5 h-3.5 shrink-0" />
                                  <span className="truncate">{sub.label}</span>
                                </span>
                                <span className={`text-[10px] font-mono shrink-0 px-1.5 py-0.5 rounded ${isSubActive ? 'bg-white/20 text-white' : 'bg-elevated text-ink-muted'}`}>
                                  {sub.badge}
                                </span>
                              </button>
                            );
                          })}
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Primary Nav (Below ISSB Course) */}
          <nav className="pt-3 border-t border-line space-y-1">
            {navItems.map((item) => {
              const isActive = activeTab === item.key;
              return (
                <button
                  key={item.key}
                  onClick={() => {
                    setReviewAttemptId(null);
                    setActiveTab(item.key);
                    setMobileMenuOpen(false);
                  }}
                  className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium transition ${
                    isActive
                      ? 'bg-forest text-white shadow-sm'
                      : 'text-ink-secondary hover:bg-elevated hover:text-ink'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    {item.icon}
                    <span>{item.label}</span>
                  </span>
                  {item.badge !== undefined && (
                    <span
                      className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
                        isActive ? 'bg-white/20 text-white' : 'bg-elevated text-ink-secondary'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Secondary Links */}
          <div className="pt-4 border-t border-line space-y-1">
            <Link
              href="/"
              className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm text-ink-muted hover:text-ink hover:bg-elevated transition"
            >
              <Home className="w-4 h-4" />
              <span>{t('dashboard.nav.academyHome')}</span>
            </Link>
            <Link
              href="/courses"
              className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm text-ink-muted hover:text-ink hover:bg-elevated transition"
            >
              <BookOpen className="w-4 h-4" />
              <span>{t('dashboard.nav.browseCourses')}</span>
            </Link>
            <Link
              href="/simulation"
              className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm text-ink-muted hover:text-ink hover:bg-elevated transition"
            >
              <Compass className="w-4 h-4" />
              <span>{t('nav.simulation')}</span>
            </Link>
            {user.role === 'ADMIN' && (
              <Link
                href="/admin"
                className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm text-accent-gold hover:bg-elevated transition font-semibold"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>{t('dashboard.nav.adminPanel')}</span>
              </Link>
            )}
          </div>
        </div>

        <div className="p-4 border-t border-line">
          <button
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-elevated hover:bg-accent-crimson/10 hover:text-accent-crimson text-ink-secondary text-sm font-medium border border-line transition"
          >
            <LogOut className="w-4 h-4" />
            <span>{t('common.signOut')}</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
        <AnimatePresence mode="wait">
        {activeTab === 'overview' && (
          <motion.div
            key="tab-overview"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2 }}
            className="space-y-6"
          >
            {/* Welcome Command Bar */}
            <div className="bg-surface border border-line-strong rounded-xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 shadow-sm">
              <div className="flex items-center gap-4 min-w-0">
                <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-forest text-white flex items-center justify-center font-bold text-lg shrink-0 overflow-hidden border-2 border-accent-gold/40">
                  {user.avatarUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={user.avatarUrl} alt={user.name || 'Cadet'} className="w-full h-full object-cover" />
                  ) : (
                    (user.name || user.email || 'S').charAt(0).toUpperCase()
                  )}
                </div>
                <div className="min-w-0">
                  <h2 className="text-xl sm:text-2xl font-black text-ink font-military truncate">
                    {t('dashboard.welcome', { name: user.name || 'Cadet' })}
                  </h2>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-1.5 text-xs text-ink-muted">
                    <span className="flex items-center gap-1">
                      <UserIcon className="w-3.5 h-3.5" />
                      {user.email}
                    </span>
                    {user.studentProfile?.collegeOrUniversity && (
                      <span className="flex items-center gap-1 text-accent-gold font-medium">
                        <GraduationCap className="w-3.5 h-3.5" />
                        {user.studentProfile.collegeOrUniversity}
                      </span>
                    )}
                    {user.phone && <span>{user.phone}</span>}
                    <span className="flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5" />
                      {t('dashboard.joined', { date: formatDate(user.createdAt) })}
                    </span>
                    {lastActive && (
                      <span className="flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5" />
                        {t('dashboard.lastActive', { date: formatDateTime(lastActive) })}
                      </span>
                    )}
                  </div>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  onClick={() => setActiveTab('profile')}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-lg bg-elevated hover:border-line-strong border border-line text-ink text-xs font-semibold transition"
                >
                  <GraduationCap className="w-4 h-4 text-accent-gold" />
                  <span>{t('dashboard.profile.editBtn')}</span>
                </button>
                <button
                  onClick={() => openIssbSection('iq-verbal')}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-forest hover:opacity-95 text-white text-sm font-semibold transition shrink-0"
                >
                  <PlayCircle className="w-4 h-4 text-gold-400" />
                  <span>{t('dashboard.openCourseCta')}</span>
                </button>
              </div>
            </div>

            {/* 4 Stat Tiles */}
            <div className="grid grid-cols-2 lg:grid-cols-4 border border-line rounded-xl bg-surface divide-y lg:divide-y-0 lg:divide-x divide-line overflow-hidden">
              <div className="p-4 sm:p-5">
                <div className="flex items-center justify-between text-ink-muted text-xs font-medium">
                  <span>{t('dashboard.stats.enrolledCourses')}</span>
                  <BookOpen className="w-4 h-4 text-accent-emerald" />
                </div>
                <p className="text-2xl sm:text-3xl font-black text-ink font-military mt-2">{stats.coursesCount}</p>
                <p className="text-xs text-ink-muted mt-1">{t('dashboard.stats.enrolledSub')}</p>
              </div>
              <div className="p-4 sm:p-5">
                <div className="flex items-center justify-between text-ink-muted text-xs font-medium">
                  <span>{t('dashboard.stats.testsTaken')}</span>
                  <ClipboardCheck className="w-4 h-4 text-accent-emerald" />
                </div>
                <p className="text-2xl sm:text-3xl font-black text-ink font-military mt-2">{stats.testsTaken}</p>
                <p className="text-xs text-ink-muted mt-1">{t('dashboard.stats.testsSub')}</p>
              </div>
              <div className="p-4 sm:p-5">
                <div className="flex items-center justify-between text-ink-muted text-xs font-medium">
                  <span>{t('dashboard.stats.avgScore')}</span>
                  <TrendingUp className="w-4 h-4 text-accent-gold" />
                </div>
                <p className="text-2xl sm:text-3xl font-black text-accent-gold font-military mt-2">{stats.avgPercent}%</p>
                <p className="text-xs text-ink-muted mt-1">{t('dashboard.stats.avgSub')}</p>
              </div>
              <div className="p-4 sm:p-5">
                <div className="flex items-center justify-between text-ink-muted text-xs font-medium">
                  <span>{t('dashboard.stats.bestScore')}</span>
                  <Award className="w-4 h-4 text-accent-gold" />
                </div>
                <p className="text-2xl sm:text-3xl font-black text-accent-emerald font-military mt-2">{stats.bestPercent}%</p>
                <p className="text-xs text-ink-muted mt-1">{t('dashboard.stats.bestSub')}</p>
              </div>
            </div>

            {/* Personalized Recommendations Bar */}
            <section className="space-y-3">
              <h3 className="text-sm font-mono font-bold uppercase tracking-wider text-accent-gold">
                {t('dashboard.recommendationTitle')}
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <button
                  type="button"
                  onClick={() => openIssbSection('iq-verbal')}
                  className="text-left p-4 rounded-xl bg-surface border border-line hover:border-line-strong transition space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-mono font-bold text-accent-emerald uppercase">
                      01 · {t('dashboard.nav.verbal')}
                    </span>
                    <Brain className="w-4 h-4 text-accent-emerald" />
                  </div>
                  <p className="text-xs text-ink-secondary leading-relaxed">
                    {t('dashboard.recommendationStartIq')}
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => openIssbSection('ppdt')}
                  className="text-left p-4 rounded-xl bg-surface border border-line hover:border-line-strong transition space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-mono font-bold text-accent-gold uppercase">
                      02 · {t('dashboard.nav.ppdt')} (40)
                    </span>
                    <Eye className="w-4 h-4 text-accent-gold" />
                  </div>
                  <p className="text-xs text-ink-secondary leading-relaxed">
                    {t('dashboard.recommendationStartPpdt')}
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => openIssbSection('psych-wat')}
                  className="text-left p-4 rounded-xl bg-surface border border-line hover:border-line-strong transition space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-mono font-bold text-accent-gold uppercase">
                      03 · {t('dashboard.nav.psychologyTest')}
                    </span>
                    <Sparkles className="w-4 h-4 text-accent-gold" />
                  </div>
                  <p className="text-xs text-ink-secondary leading-relaxed">
                    {t('dashboard.recommendationStartPsych')}
                  </p>
                </button>
              </div>
            </section>

            {/* Enrolled Courses */}
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-ink">{t('dashboard.myCourses')}</h3>
                <Link
                  href="/courses"
                  className="text-xs text-accent-gold hover:underline font-medium flex items-center gap-1"
                >
                  <span>{t('dashboard.nav.browseCourses')}</span>
                  <ExternalLink className="w-3 h-3" />
                </Link>
              </div>

              {courses.length === 0 ? (
                <div className="bg-surface border border-line rounded-xl p-6 text-center space-y-2">
                  <p className="text-sm font-medium text-ink">{t('dashboard.noCoursesTitle')}</p>
                  <p className="text-xs text-ink-muted">{t('dashboard.noCoursesSub')}</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {courses.map((item) => {
                    const c = item.course || {};
                    const isExpired = !item.active;
                    return (
                      <div
                        key={item.grantId}
                        className="bg-surface border border-line rounded-xl p-5 flex flex-col justify-between gap-4"
                      >
                        <div className="space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <span className="px-2 py-0.5 rounded bg-elevated text-ink-secondary text-[11px] font-semibold uppercase">
                              {c.courseType || 'COURSE'}
                            </span>
                            <span
                              className={`px-2 py-0.5 rounded text-[11px] font-semibold ${
                                isExpired
                                  ? 'bg-accent-crimson/10 text-accent-crimson border border-accent-crimson/25'
                                  : 'bg-forest-soft text-accent-emerald border border-accent-emerald/25'
                              }`}
                            >
                              {isExpired ? t('common.expired') : t('common.active')}
                            </span>
                          </div>
                          <h4 className="text-base font-bold text-ink leading-snug">{c.title}</h4>
                          <p className="text-xs text-ink-muted">
                            {t('dashboard.lessonsCount', { count: item.lessonCount ?? 0 })}
                            {c.durationText ? ` • ${c.durationText}` : ''}
                          </p>
                        </div>

                        {isExpired ? (
                          <span className="inline-flex items-center justify-center w-full py-2 px-3 rounded-lg bg-elevated text-ink-muted text-xs font-semibold cursor-not-allowed">
                            {t('dashboard.accessExpired')}
                          </span>
                        ) : (
                          <Link
                            href={`/learn/${c.slug}`}
                            className="inline-flex items-center justify-center gap-1.5 w-full py-2 px-3 rounded-lg bg-forest hover:opacity-95 text-white text-xs font-semibold transition"
                          >
                            <span>{t('dashboard.continueLearning')}</span>
                            <ChevronRight className="w-4 h-4" />
                          </Link>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            {/* Communities & Past Papers */}
            {(whatsappGroups.length > 0 || branches.length > 0) && (
              <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {whatsappGroups.length > 0 && (
                  <div className="bg-surface border border-line rounded-xl p-5 space-y-3">
                    <h3 className="text-sm font-bold text-ink">{t('dashboard.whatsappTitle')}</h3>
                    <p className="text-xs text-ink-muted">{t('dashboard.whatsappSub')}</p>
                    <div className="flex flex-wrap gap-2">
                      {whatsappGroups.map((g: any, idx: number) => (
                        <a
                          key={idx}
                          href={g.link}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-forest text-white text-xs font-semibold transition"
                        >
                          <span>{g.name}</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      ))}
                    </div>
                  </div>
                )}

                {branches.length > 0 && (
                  <div className="bg-surface border border-line rounded-xl p-5 space-y-3">
                    <h3 className="text-sm font-bold text-ink">{t('dashboard.papersTitle')}</h3>
                    <p className="text-xs text-ink-muted">{t('dashboard.papersSub')}</p>
                    <div className="flex flex-wrap gap-2">
                      {branches.map((b: any) => (
                        <Link
                          key={b.id}
                          href={`/papers/${b.slug}`}
                          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-elevated hover:border-line-strong text-ink text-xs font-semibold border border-line transition"
                        >
                          <span>{b.name}</span>
                          <span className="text-accent-emerald">({b._count?.papers ?? 0})</span>
                        </Link>
                      ))}
                    </div>
                  </div>
                )}
              </section>
            )}

            {/* Assessment History & Recent Activity */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2 bg-surface border border-line rounded-xl overflow-hidden">
                <div className="px-5 py-4 border-b border-line flex items-center justify-between">
                  <h3 className="text-base font-bold text-ink">{t('dashboard.testHistory')}</h3>
                  <button
                    onClick={() => openIssbSection('iq-verbal')}
                    className="text-xs text-accent-gold hover:underline font-medium"
                  >
                    {t('dashboard.viewNonVerbal')}
                  </button>
                </div>
                {attempts.length === 0 ? (
                  <div className="p-6 text-center text-sm text-ink-muted">{t('dashboard.noAttempts')}</div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="bg-elevated/60 text-xs uppercase text-ink-muted border-b border-line">
                        <tr>
                          <th className="px-4 py-3 font-semibold">{t('dashboard.quizCol')}</th>
                          <th className="px-4 py-3 font-semibold">{t('dashboard.scoreCol')}</th>
                          <th className="px-4 py-3 font-semibold">{t('dashboard.percentCol')}</th>
                          <th className="px-4 py-3 font-semibold">{t('dashboard.dateCol')}</th>
                          <th className="px-4 py-3 font-semibold text-right">{t('dashboard.actionCol')}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-line">
                        {attempts.map((a) => (
                          <tr key={a.id} className="hover:bg-elevated/40 transition">
                            <td className="px-4 py-3 font-medium text-ink">{a.quizTitle}</td>
                            <td className="px-4 py-3 text-ink-secondary font-mono">
                              {a.score} / {a.total}
                            </td>
                            <td className="px-4 py-3">
                              <div className="flex items-center gap-2">
                                <div className="w-14 h-1.5 rounded-full bg-elevated overflow-hidden hidden sm:block">
                                  <div
                                    className="h-full bg-accent-emerald"
                                    style={{ width: `${a.percent}%` }}
                                  />
                                </div>
                                <span className="text-xs font-semibold text-accent-emerald">{a.percent}%</span>
                              </div>
                            </td>
                            <td className="px-4 py-3 text-xs text-ink-muted">{formatDateTime(a.completedAt)}</td>
                            <td className="px-4 py-3 text-right">
                              <button
                                onClick={() => openAttemptReview(a.id)}
                                className="px-3 py-1 rounded-md bg-elevated hover:border-line-strong text-xs font-semibold text-accent-gold border border-line transition"
                              >
                                {t('iq.review')}
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              <div className="bg-surface border border-line rounded-xl overflow-hidden">
                <div className="px-5 py-4 border-b border-line">
                  <h3 className="text-base font-bold text-ink">{t('dashboard.recentActivity')}</h3>
                </div>
                {activity.length === 0 ? (
                  <div className="p-6 text-center text-sm text-ink-muted">{t('dashboard.noActivity')}</div>
                ) : (
                  <div className="divide-y divide-line">
                    {activity.map((act, idx) => (
                      <div key={idx} className="px-5 py-3.5 flex items-start gap-3">
                        <div className="w-2 h-2 rounded-full bg-accent-emerald mt-1.5 shrink-0" />
                        <div className="min-w-0">
                          <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
                            {act.kind || 'Activity'}
                          </p>
                          <p className="text-sm text-ink mt-0.5">{act.text}</p>
                          <p className="text-[11px] text-ink-muted mt-1">{formatDateTime(act.when)}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* PPDT & Psychology Module Practice History */}
            <div className="bg-surface border border-line rounded-xl overflow-hidden">
              <div className="px-5 py-4 border-b border-line flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h3 className="text-base font-bold text-ink">{t('dashboard.practiceHistoryTitle')}</h3>
                  <p className="text-xs text-ink-muted mt-0.5">{t('dashboard.practiceHistorySub')}</p>
                </div>
                <div className="flex flex-wrap items-center gap-1 bg-elevated p-1 rounded-lg border border-line self-start">
                  {(['ALL', 'PPDT', 'WAT', 'TAT', 'SRT', 'SCT'] as const).map((mod) => (
                    <button
                      key={mod}
                      type="button"
                      onClick={() => setPracticeFilter(mod)}
                      className={`px-2.5 py-1 rounded text-[11px] font-bold transition ${
                        practiceFilter === mod ? 'bg-forest text-white' : 'text-ink-muted hover:text-ink'
                      }`}
                    >
                      {mod}
                    </button>
                  ))}
                </div>
              </div>
              {(() => {
                const visibleLogs = practiceSessions.filter(
                  (ps) => practiceFilter === 'ALL' || ps.moduleType === practiceFilter
                );
                if (visibleLogs.length === 0) {
                  return (
                    <div className="p-6 text-center text-sm text-ink-muted">
                      {t('dashboard.noPracticeLogs')}
                    </div>
                  );
                }
                return (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="bg-elevated/60 text-xs uppercase text-ink-muted border-b border-line">
                        <tr>
                          <th className="px-4 py-3 font-semibold">{t('dashboard.moduleCol')}</th>
                          <th className="px-4 py-3 font-semibold">{t('dashboard.sessionCol')}</th>
                          <th className="px-4 py-3 font-semibold">{t('dashboard.resultCol')}</th>
                          <th className="px-4 py-3 font-semibold">{t('dashboard.durationCol')}</th>
                          <th className="px-4 py-3 font-semibold">{t('dashboard.dateCol')}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-line">
                        {visibleLogs.map((ps) => {
                          const mins = Math.floor((ps.durationSec || 0) / 60);
                          const secs = (ps.durationSec || 0) % 60;
                          return (
                            <tr key={ps.id} className="hover:bg-elevated/40 transition">
                              <td className="px-4 py-3">
                                <span className="px-2 py-0.5 rounded bg-elevated border border-line text-[11px] font-mono font-bold text-accent-gold">
                                  {ps.moduleType}
                                </span>
                              </td>
                              <td className="px-4 py-3 font-medium text-ink">{ps.sessionTitle}</td>
                              <td className="px-4 py-3 text-xs font-semibold text-accent-emerald">
                                {ps.resultLabel}
                              </td>
                              <td className="px-4 py-3 text-xs font-mono text-ink-muted">
                                {mins > 0 ? `${mins}m ${secs}s` : `${secs}s`}
                              </td>
                              <td className="px-4 py-3 text-xs text-ink-muted">
                                {formatDateTime(ps.completedAt)}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                );
              })()}
            </div>
          </motion.div>
        )}

        {activeTab === 'issb' && (
          <motion.div
            key="tab-issb"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2 }}
          >
            <IssbCourseHub
              activeView={issbView}
              onSelectView={openIssbSection}
              user={user}
              initialReviewAttemptId={reviewAttemptId}
              onClearInitialReview={() => setReviewAttemptId(null)}
              onAttemptCompleted={fetchDashboard}
            />
          </motion.div>
        )}

        {activeTab === 'profile' && (
          <motion.div
            key="tab-profile"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2 }}
            className="space-y-6"
          >
            <div className="bg-surface border border-line-strong rounded-xl p-5 sm:p-6">
              <h2 className="text-xl font-bold text-ink font-military">{t('dashboard.profile.title')}</h2>
              <p className="text-sm text-ink-muted mt-1">{t('dashboard.profile.subtitle')}</p>
            </div>

            <form onSubmit={handleSaveProfile} className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Left Column: Avatar Upload */}
              <div className="lg:col-span-4 bg-surface border border-line rounded-xl p-6 flex flex-col items-center text-center space-y-4 h-fit">
                <div className="text-[11px] font-mono uppercase tracking-[0.2em] text-accent-gold font-bold">
                  {t('dashboard.profile.photoLabel')}
                </div>
                <div className="relative w-32 h-32 rounded-full bg-forest text-white flex items-center justify-center text-4xl font-bold overflow-hidden border-2 border-accent-gold/50 shadow-md">
                  {profileForm.avatarUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={profileForm.avatarUrl}
                      alt={profileForm.name || 'Candidate Portrait'}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    (profileForm.name || user.email || 'C').charAt(0).toUpperCase()
                  )}
                </div>

                <div className="w-full space-y-2">
                  <label className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-forest hover:opacity-95 text-white text-xs font-bold uppercase tracking-wider cursor-pointer transition">
                    <Camera className="w-4 h-4" />
                    <span>{t('dashboard.profile.uploadPhoto')}</span>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={handleAvatarFileChange}
                      className="sr-only"
                    />
                  </label>
                  {profileForm.avatarUrl && (
                    <button
                      type="button"
                      onClick={() => setProfileForm((prev) => ({ ...prev, avatarUrl: '' }))}
                      className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-elevated hover:bg-accent-crimson/10 hover:text-accent-crimson border border-line text-xs font-semibold text-ink-muted transition"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>{t('dashboard.profile.removePhoto')}</span>
                    </button>
                  )}
                  <p className="text-[11px] text-ink-muted leading-relaxed pt-1">
                    {t('dashboard.profile.photoHint')}
                  </p>
                </div>
              </div>

              {/* Right Column: Academic & Personal Fields */}
              <div className="lg:col-span-8 bg-surface border border-line rounded-xl p-6 space-y-5">
                {profileNotice && (
                  <div
                    role="alert"
                    className={`p-3.5 rounded-lg border text-xs font-medium flex items-center gap-2 ${
                      profileNotice.type === 'success'
                        ? 'bg-forest-soft border-accent-emerald/40 text-accent-emerald'
                        : 'bg-accent-crimson/10 border-accent-crimson/40 text-accent-crimson'
                    }`}
                  >
                    {profileNotice.type === 'success' ? (
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                    ) : (
                      <AlertTriangle className="w-4 h-4 shrink-0" />
                    )}
                    <span>{profileNotice.text}</span>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-ink-secondary mb-1.5">
                      {t('dashboard.profile.fullNameLabel')}
                    </label>
                    <input
                      type="text"
                      required
                      value={profileForm.name}
                      onChange={(e) => setProfileForm((p) => ({ ...p, name: e.target.value }))}
                      className="w-full px-3.5 py-2.5 rounded-lg bg-canvas border border-line-strong text-sm text-ink focus:outline-none focus:border-accent-gold"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-ink-secondary mb-1.5">
                      {t('dashboard.profile.emailLabel')}
                    </label>
                    <input
                      type="email"
                      readOnly
                      value={user.email || ''}
                      className="w-full px-3.5 py-2.5 rounded-lg bg-elevated/70 border border-line text-sm text-ink-muted cursor-not-allowed"
                    />
                    <p className="text-[10px] text-ink-muted mt-1">{t('dashboard.profile.emailLockedHint')}</p>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-ink-secondary mb-1.5">
                    {t('dashboard.profile.collegeLabel')}
                  </label>
                  <input
                    type="text"
                    value={profileForm.collegeOrUniversity}
                    onChange={(e) => setProfileForm((p) => ({ ...p, collegeOrUniversity: e.target.value }))}
                    placeholder={t('dashboard.profile.collegePlaceholder')}
                    className="w-full px-3.5 py-2.5 rounded-lg bg-canvas border border-line-strong text-sm text-ink placeholder-ink-muted/60 focus:outline-none focus:border-accent-gold"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-ink-secondary mb-1.5">
                      {t('dashboard.profile.phoneLabel')}
                    </label>
                    <input
                      type="tel"
                      value={profileForm.phone}
                      onChange={(e) => setProfileForm((p) => ({ ...p, phone: e.target.value }))}
                      placeholder="01812345678"
                      className="w-full px-3.5 py-2.5 rounded-lg bg-canvas border border-line-strong text-sm text-ink focus:outline-none focus:border-accent-gold"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-ink-secondary mb-1.5">
                      {t('dashboard.profile.targetForceLabel')}
                    </label>
                    <select
                      value={profileForm.targetForce}
                      onChange={(e) => setProfileForm((p) => ({ ...p, targetForce: e.target.value }))}
                      className="w-full px-3.5 py-2.5 rounded-lg bg-canvas border border-line-strong text-sm text-ink focus:outline-none focus:border-accent-gold"
                    >
                      <option value="ARMY">{t('auth.branchArmy')}</option>
                      <option value="NAVY">{t('auth.branchNavy')}</option>
                      <option value="AIR_FORCE">{t('auth.branchAirForce')}</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-ink-secondary mb-1.5">
                      {t('dashboard.profile.rollLabel')}
                    </label>
                    <input
                      type="text"
                      value={profileForm.studentRoll}
                      onChange={(e) => setProfileForm((p) => ({ ...p, studentRoll: e.target.value }))}
                      className="w-full px-3.5 py-2.5 rounded-lg bg-canvas border border-line-strong text-sm text-ink focus:outline-none focus:border-accent-gold"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-ink-secondary mb-1.5">
                      {t('dashboard.profile.batchLabel')}
                    </label>
                    <input
                      type="text"
                      value={profileForm.batchNumber}
                      onChange={(e) => setProfileForm((p) => ({ ...p, batchNumber: e.target.value }))}
                      placeholder={t('dashboard.profile.batchPlaceholder')}
                      className="w-full px-3.5 py-2.5 rounded-lg bg-canvas border border-line-strong text-sm text-ink placeholder-ink-muted/60 focus:outline-none focus:border-accent-gold"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-ink-secondary mb-1.5">
                    {t('dashboard.profile.goalLabel')}
                  </label>
                  <input
                    type="text"
                    value={profileForm.preparationGoal}
                    onChange={(e) => setProfileForm((p) => ({ ...p, preparationGoal: e.target.value }))}
                    placeholder={t('dashboard.profile.goalPlaceholder')}
                    className="w-full px-3.5 py-2.5 rounded-lg bg-canvas border border-line-strong text-sm text-ink placeholder-ink-muted/60 focus:outline-none focus:border-accent-gold"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-ink-secondary mb-1.5">
                    {t('dashboard.profile.bioLabel')}
                  </label>
                  <textarea
                    rows={3}
                    value={profileForm.bio}
                    onChange={(e) => setProfileForm((p) => ({ ...p, bio: e.target.value }))}
                    className="w-full px-3.5 py-2.5 rounded-lg bg-canvas border border-line-strong text-sm text-ink focus:outline-none focus:border-accent-gold resize-none"
                  />
                </div>

                <div className="pt-2 flex justify-end">
                  <button
                    type="submit"
                    disabled={profileSaving}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-forest hover:opacity-95 text-white text-xs font-bold uppercase tracking-wider transition disabled:opacity-50"
                  >
                    <Save className="w-4 h-4" />
                    <span>{profileSaving ? t('dashboard.profile.savingBtn') : t('dashboard.profile.saveBtn')}</span>
                  </button>
                </div>
              </div>
            </form>

            {/* Active Logged-In Device (Strict 1-Device Enforcement) */}
            <div className="bg-surface border border-line rounded-xl p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-base font-bold text-ink flex items-center gap-2">
                    <Smartphone className="w-4 h-4 text-accent-gold" />
                    <span>{t('dashboard.profile.devicesTitle')}</span>
                  </h3>
                  <p className="text-xs text-ink-muted mt-0.5">{t('dashboard.profile.devicesSub')}</p>
                </div>
                <span className="px-2.5 py-1 rounded bg-elevated border border-line text-xs font-mono font-bold text-accent-emerald">
                  {activeSessions.length} / 1
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {activeSessions.map((s) => {
                  const isCurrent = currentSessionId && s.id === currentSessionId;
                  return (
                    <div
                      key={s.id}
                      className="p-4 rounded-xl bg-elevated/60 border border-line flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-semibold text-ink truncate">
                            {s.deviceName || 'Registered Browser'}
                          </span>
                          {isCurrent && (
                            <span className="px-2 py-0.5 rounded bg-forest-soft text-accent-emerald text-[10px] font-mono font-bold uppercase shrink-0">
                              {t('dashboard.profile.deviceCurrent')}
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] font-mono text-ink-muted mt-0.5">
                          {s.ipAddress || 'IP logged'} · {formatDateTime(s.lastSeenAt)}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleLogoutDevice(s.id)}
                        className="px-3 py-1.5 rounded-lg bg-surface hover:bg-accent-crimson/10 hover:text-accent-crimson border border-line text-xs font-semibold text-ink-secondary shrink-0 transition"
                      >
                        {t('dashboard.profile.deviceSignOut')}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          </motion.div>
        )}

        {activeTab === 'stories' && (
          <motion.div
            key="tab-stories"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2 }}
            className="space-y-6"
          >
            <div className="bg-surface border border-line-strong rounded-xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-xl font-bold text-ink font-military">{t('dashboard.storiesTab.title')}</h2>
                <p className="text-sm text-ink-muted mt-1">{t('dashboard.storiesTab.subtitle')}</p>
              </div>
              <Link
                href="/success-stories"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-elevated hover:border-line-strong border border-line text-xs font-mono font-bold text-accent-gold shrink-0 transition"
              >
                <span>{t('dashboard.storiesTab.viewPublicBtn')}</span>
              </Link>
            </div>

            <form onSubmit={handlePublishStory} className="bg-surface border border-line rounded-xl p-6 space-y-4">
              {storyNotice && (
                <div
                  role="alert"
                  className={`p-3.5 rounded-lg border text-xs font-medium flex items-center gap-2 ${
                    storyNotice.type === 'success'
                      ? 'bg-forest-soft border-accent-emerald/40 text-accent-emerald'
                      : 'bg-accent-crimson/10 border-accent-crimson/40 text-accent-crimson'
                  }`}
                >
                  {storyNotice.type === 'success' ? (
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                  ) : (
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                  )}
                  <span>{storyNotice.text}</span>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="md:col-span-2">
                  <label className="block text-xs font-semibold text-ink-secondary mb-1.5">
                    {t('dashboard.storiesTab.storyTitleLabel')}
                  </label>
                  <input
                    type="text"
                    required
                    value={storyForm.title}
                    onChange={(e) => setStoryForm((p) => ({ ...p, title: e.target.value }))}
                    placeholder={t('dashboard.storiesTab.storyTitlePlaceholder')}
                    className="w-full px-3.5 py-2.5 rounded-lg bg-canvas border border-line-strong text-sm text-ink placeholder-ink-muted/60 focus:outline-none focus:border-accent-gold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-ink-secondary mb-1.5">
                    {t('dashboard.storiesTab.branchLabel')}
                  </label>
                  <select
                    value={storyForm.forceBranch}
                    onChange={(e) => setStoryForm((p) => ({ ...p, forceBranch: e.target.value }))}
                    className="w-full px-3.5 py-2.5 rounded-lg bg-canvas border border-line-strong text-sm text-ink focus:outline-none focus:border-accent-gold"
                  >
                    <option value="ARMY">{t('auth.branchArmy')}</option>
                    <option value="NAVY">{t('auth.branchNavy')}</option>
                    <option value="AIR_FORCE">{t('auth.branchAirForce')}</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-ink-secondary mb-1.5">
                  {t('dashboard.storiesTab.batchLabel')}
                </label>
                <input
                  type="text"
                  value={storyForm.courseBatch}
                  onChange={(e) => setStoryForm((p) => ({ ...p, courseBatch: e.target.value }))}
                  placeholder={t('dashboard.storiesTab.batchPlaceholder')}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-canvas border border-line-strong text-sm text-ink placeholder-ink-muted/60 focus:outline-none focus:border-accent-gold"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-ink-secondary mb-1.5">
                  {t('dashboard.storiesTab.descLabel')}
                </label>
                <textarea
                  rows={4}
                  required
                  value={storyForm.description}
                  onChange={(e) => setStoryForm((p) => ({ ...p, description: e.target.value }))}
                  placeholder={t('dashboard.storiesTab.descPlaceholder')}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-canvas border border-line-strong text-sm text-ink placeholder-ink-muted/60 focus:outline-none focus:border-accent-gold resize-none"
                />
              </div>

              {/* Image or Video Upload */}
              <div className="p-4 rounded-xl bg-elevated/60 border border-line space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-semibold text-ink">{t('dashboard.storiesTab.mediaLabel')}</div>
                    <p className="text-[11px] text-ink-muted">{t('dashboard.storiesTab.mediaHint')}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <label className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-forest hover:opacity-95 text-white text-xs font-bold uppercase tracking-wider cursor-pointer transition">
                      <Upload className="w-3.5 h-3.5" />
                      <span>
                        {storyUploadingMedia
                          ? t('dashboard.storiesTab.uploadingMedia')
                          : t('dashboard.storiesTab.uploadMediaBtn')}
                      </span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp,video/mp4,video/webm,video/quicktime"
                        onChange={handleStoryMediaUpload}
                        disabled={storyUploadingMedia}
                        className="sr-only"
                      />
                    </label>
                    {storyForm.mediaUrl && (
                      <button
                        type="button"
                        onClick={() => setStoryForm((p) => ({ ...p, mediaType: 'NONE', mediaUrl: '' }))}
                        className="px-3 py-2 rounded-lg bg-surface border border-line text-xs font-semibold text-accent-crimson hover:bg-accent-crimson/10"
                      >
                        {t('dashboard.storiesTab.clearMediaBtn')}
                      </button>
                    )}
                  </div>
                </div>

                {storyForm.mediaUrl && storyForm.mediaType === 'IMAGE' && (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={storyForm.mediaUrl}
                    alt="Story attachment preview"
                    className="max-h-56 rounded-lg border border-line object-contain bg-black"
                  />
                )}
                {storyForm.mediaUrl && storyForm.mediaType === 'VIDEO' && (
                  <video
                    src={storyForm.mediaUrl}
                    controls
                    className="max-h-60 w-full rounded-lg border border-line bg-black"
                  />
                )}
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={storySubmitting || storyUploadingMedia}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-forest hover:opacity-95 text-white text-xs font-bold uppercase tracking-wider transition disabled:opacity-50"
                >
                  <Video className="w-4 h-4" />
                  <span>
                    {storySubmitting
                      ? t('dashboard.storiesTab.submittingBtn')
                      : t('dashboard.storiesTab.submitBtn')}
                  </span>
                </button>
              </div>
            </form>

            {/* Candidate's Own Published Stories */}
            <div className="bg-surface border border-line rounded-xl p-6 space-y-4">
              <h3 className="text-base font-bold text-ink">{t('dashboard.storiesTab.myStoriesTitle')}</h3>
              {storiesLoading ? (
                <p className="text-xs text-ink-muted">{t('common.loading')}</p>
              ) : myStories.length === 0 ? (
                <p className="text-xs text-ink-muted">{t('dashboard.storiesTab.noStoriesYet')}</p>
              ) : (
                <div className="space-y-3">
                  {myStories.map((st) => (
                    <div
                      key={st.id}
                      className="p-4 rounded-xl bg-elevated/60 border border-line flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="font-bold text-sm text-ink truncate">{st.title}</div>
                        <p className="text-xs text-ink-secondary line-clamp-2 mt-0.5">{st.description}</p>
                        <div className="text-[11px] font-mono text-ink-muted mt-1">
                          {st.totalReactions || 0} reactions · {st.comments?.length || 0} comments ·{' '}
                          {formatDate(st.createdAt)}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeleteMyStory(st.id)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-surface border border-line text-xs font-semibold text-accent-crimson hover:bg-accent-crimson/10 shrink-0 self-start sm:self-center"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Delete</span>
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </motion.div>
        )}

        {activeTab === 'doubts' && (
          <motion.div
            key="tab-doubts"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2 }}
            className="space-y-5"
          >
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <h2 className="text-xl font-bold text-ink">{t('dashboard.doubtsTitle')}</h2>
                <p className="text-sm text-ink-muted">{t('dashboard.doubtsSub')}</p>
              </div>
              <div className="flex items-center gap-2">
                {(['all', 'pending', 'resolved'] as const).map((f) => (
                  <button
                    key={f}
                    onClick={() => setDoubtFilter(f)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize transition ${
                      doubtFilter === f
                        ? 'bg-forest text-white'
                        : 'bg-surface border border-line text-ink-secondary hover:text-ink'
                    }`}
                  >
                    {f}
                  </button>
                ))}
              </div>
            </div>

            {/* Submit New Doubt Composer */}
            <form
              onSubmit={handleSubmitDoubt}
              className="bg-surface border border-line-strong rounded-xl p-5 sm:p-6 space-y-4 shadow-sm"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-base font-bold text-ink">{t('dashboard.doubtForm.title')}</h3>
                  <p className="text-xs text-ink-muted mt-0.5">{t('dashboard.doubtForm.subtitle')}</p>
                </div>
                <span className="px-2.5 py-1 rounded bg-elevated border border-line text-[10px] font-mono font-bold uppercase tracking-wider text-accent-gold shrink-0">
                  Mentor Desk
                </span>
              </div>

              {doubtNotice && (
                <div
                  className={`p-3 rounded-lg text-xs font-medium border ${
                    doubtNotice.type === 'success'
                      ? 'bg-forest-soft border-accent-emerald/40 text-accent-emerald'
                      : 'bg-accent-crimson/10 border-accent-crimson/40 text-accent-crimson'
                  }`}
                >
                  {doubtNotice.text}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] font-mono uppercase tracking-wider text-ink-muted mb-1">
                    {t('dashboard.doubtForm.categoryLabel')}
                  </label>
                  <select
                    value={doubtForm.category}
                    onChange={(e) => setDoubtForm((prev) => ({ ...prev, category: e.target.value }))}
                    className="w-full px-3 py-2.5 rounded-lg bg-canvas border border-line text-sm text-ink focus:border-accent-gold focus:outline-none"
                  >
                    <option value="IQ">IQ (Verbal & Non-Verbal)</option>
                    <option value="PPDT">PPDT Perception</option>
                    <option value="PSYCHOLOGY">Psychology (WAT / TAT / SRT / SCT)</option>
                    <option value="GENERAL">General ISSB & GTO</option>
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-mono uppercase tracking-wider text-ink-muted mb-1">
                    {t('dashboard.doubtForm.subjectLabel')} *
                  </label>
                  <input
                    type="text"
                    value={doubtForm.subject}
                    onChange={(e) => setDoubtForm((prev) => ({ ...prev, subject: e.target.value }))}
                    placeholder={t('dashboard.doubtForm.subjectPlaceholder')}
                    className="w-full px-3 py-2.5 rounded-lg bg-canvas border border-line text-sm text-ink focus:border-accent-gold focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-mono uppercase tracking-wider text-ink-muted mb-1">
                  {t('dashboard.doubtForm.messageLabel')} *
                </label>
                <textarea
                  rows={3}
                  value={doubtForm.message}
                  onChange={(e) => setDoubtForm((prev) => ({ ...prev, message: e.target.value }))}
                  placeholder={t('dashboard.doubtForm.messagePlaceholder')}
                  className="w-full px-3 py-2.5 rounded-lg bg-canvas border border-line text-sm text-ink focus:border-accent-gold focus:outline-none"
                />
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={doubtSubmitting}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-forest hover:opacity-95 text-white text-xs font-bold uppercase tracking-wider disabled:opacity-50 transition cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>
                    {doubtSubmitting ? t('dashboard.doubtForm.submittingBtn') : t('dashboard.doubtForm.submitBtn')}
                  </span>
                </button>
              </div>
            </form>

            {doubtsLoading ? (
              <div className="bg-surface border border-line rounded-xl p-8 text-center text-sm text-ink-muted">
                {t('common.loading')}
              </div>
            ) : filteredDoubts.length === 0 ? (
              <div className="bg-surface border border-line rounded-xl p-8 text-center space-y-2">
                <MessageSquare className="w-8 h-8 text-ink-muted mx-auto" />
                <p className="text-sm font-medium text-ink">{t('dashboard.noDoubts')}</p>
              </div>
            ) : (
              <div className="space-y-4">
                {filteredDoubts.map((d) => (
                  <div key={d.id} className="bg-surface border border-line rounded-xl p-5 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="px-2.5 py-0.5 rounded bg-elevated text-ink-secondary text-xs font-semibold">
                        {d.question?.category?.name || d.category || 'General ISSB'}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                          d.isResolved
                            ? 'bg-forest-soft text-accent-emerald'
                            : 'bg-elevated text-accent-gold'
                        }`}
                      >
                        {d.isResolved ? (
                          <>
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Resolved</span>
                          </>
                        ) : (
                          <>
                            <Clock className="w-3.5 h-3.5" />
                            <span>Pending</span>
                          </>
                        )}
                      </span>
                    </div>

                    <div className="p-3 rounded-lg bg-canvas border border-line text-sm text-ink-secondary">
                      {d.question?.questionText || d.subject || 'General Candidate Question'}
                    </div>

                    <div className="space-y-1">
                      <p className="text-sm text-ink">{d.message}</p>
                      <p className="text-[11px] text-ink-muted">{formatDateTime(d.createdAt)}</p>
                    </div>

                    {d.adminReply && (
                      <div className="p-3.5 rounded-lg bg-forest-soft border border-accent-emerald/30 space-y-1">
                        <p className="text-xs font-semibold uppercase text-accent-emerald">Instructor Reply</p>
                        <p className="text-sm text-ink whitespace-pre-wrap">{d.adminReply}</p>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </motion.div>
        )}

        {activeTab === 'notifications' && (
          <motion.div
            key="tab-notifications"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2 }}
            className="space-y-5"
          >
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <h2 className="text-xl font-bold text-ink">{t('dashboard.notificationsTitle')}</h2>
                <p className="text-sm text-ink-muted">{t('dashboard.notificationsSub')}</p>
              </div>
              {stats.unreadNotifications > 0 && (
                <button
                  onClick={markAllNotificationsRead}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-surface hover:bg-elevated text-ink text-xs font-semibold border border-line transition"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>{t('dashboard.markAllRead')}</span>
                </button>
              )}
            </div>

            {notifLoading ? (
              <div className="bg-surface border border-line rounded-xl p-8 text-center text-sm text-ink-muted">
                {t('common.loading')}
              </div>
            ) : notifications.length === 0 ? (
              <div className="bg-surface border border-line rounded-xl p-8 text-center space-y-2">
                <Bell className="w-8 h-8 text-ink-muted mx-auto" />
                <p className="text-sm font-medium text-ink">{t('dashboard.noNotifications')}</p>
              </div>
            ) : (
              <div className="space-y-3">
                {notifications.map((n) => (
                  <div
                    key={n.id}
                    className={`rounded-xl border p-4 transition ${
                      n.isRead ? 'bg-surface/60 border-line opacity-80' : 'bg-surface border-line-strong'
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                      <div className="space-y-1.5">
                        <div className="flex items-center gap-2">
                          {!n.isRead && <span className="w-2 h-2 rounded-full bg-accent-emerald shrink-0" />}
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase border ${
                              levelStyles[n.level || 'info'] || levelStyles.info
                            }`}
                          >
                            {n.level || 'info'}
                          </span>
                          <h4 className="text-sm font-bold text-ink">{n.title}</h4>
                        </div>
                        <p className="text-sm text-ink-secondary whitespace-pre-wrap">{n.message}</p>
                        <p className="text-[11px] text-ink-muted">{formatDateTime(n.createdAt)}</p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {n.actionUrl && (
                          <Link
                            href={n.actionUrl}
                            className="px-3 py-1.5 rounded-lg bg-forest text-white text-xs font-semibold transition"
                          >
                            {n.actionLabel || 'Open'}
                          </Link>
                        )}
                        {!n.isRead && (
                          <button
                            onClick={() => markNotificationRead(n.id)}
                            className="px-3 py-1.5 rounded-lg bg-elevated text-ink-secondary text-xs font-semibold border border-line transition"
                          >
                            {t('dashboard.markRead')}
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </motion.div>
        )}
        </AnimatePresence>
      </main>
    </div>
  );
}
