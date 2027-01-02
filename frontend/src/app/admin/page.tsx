'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  LayoutDashboard,
  Users,
  KeyRound,
  BookOpen,
  ClipboardList,
  HelpCircle,
  Bell,
  ShieldAlert,
  Settings,
  LogOut,
  Menu,
  X,
  Search,
  RefreshCw,
  Plus,
  Trash2,
  Edit3,
  Send,
  Home,
  Video,
  MonitorSmartphone,
  AlertTriangle,
  FileText,
  Sparkles,
  UserPlus,
  Clock,
  GraduationCap,
  Eye,
  EyeOff,
  Camera,
  Upload
} from 'lucide-react';

type AdminTab =
  | 'overview'
  | 'students'
  | 'access'
  | 'courses'
  | 'quizzes'
  | 'doubts'
  | 'papers'
  | 'content'
  | 'settings'
  | 'security'
  | 'notifications'
  | 'notices'
  | 'gallery';

export default function AdminDashboardPage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [authLoading, setAuthLoading] = useState(true);
  const [adminUser, setAdminUser] = useState<any | null>(null);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const showToast = (type: 'success' | 'error', text: string) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 4000);
  };

  // Overview
  const [stats, setStats] = useState<any>({});
  const [recentActions, setRecentActions] = useState<any[]>([]);

  // Students & Groups
  const [userSubTab, setUserSubTab] = useState<'users' | 'groups'>('users');
  const [students, setStudents] = useState<any[]>([]);
  const [studentQuery, setStudentQuery] = useState('');
  const [studentStatus, setStudentStatus] = useState<'ALL' | 'ACTIVE' | 'BANNED'>('ALL');
  const [userModalOpen, setUserModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<any | null>(null);
  const [userForm, setUserForm] = useState({
    name: '',
    email: '',
    password: '',
    phone: '',
    collegeOrUniversity: '',
    role: 'CANDIDATE',
    targetForce: 'ARMY',
    isActive: true,
    iqAccess: false,
    ppdtAccess: false,
    psychAccess: false
  });
  const [resetPwdUser, setResetPwdUser] = useState<any | null>(null);
  const [resetPwdValue, setResetPwdValue] = useState('');
  const [resetPwdShow, setResetPwdShow] = useState(false);
  const [resetPwdSaving, setResetPwdSaving] = useState(false);
  const [grantCourseModalUser, setGrantCourseModalUser] = useState<any | null>(null);
  const [grantCourseId, setGrantCourseId] = useState('');
  const [grantValidityDays, setGrantValidityDays] = useState('');
  const [grantNote, setGrantNote] = useState('');

  const [groups, setGroups] = useState<any[]>([]);
  const [groupModalOpen, setGroupModalOpen] = useState(false);
  const [editingGroup, setEditingGroup] = useState<any | null>(null);
  const [groupForm, setGroupForm] = useState({
    name: '',
    description: '',
    memberIds: [] as string[]
  });

  // Course Access Grants & bKash Registrations
  const [grants, setGrants] = useState<any[]>([]);
  const [registrations, setRegistrations] = useState<any[]>([]);
  const [grantFilter, setGrantFilter] = useState<'ALL' | 'ACTIVE' | 'SUSPENDED'>('ALL');
  const [regActionBusyId, setRegActionBusyId] = useState<string | null>(null);
  const [newGrantOpen, setNewGrantOpen] = useState(false);
  const [newGrantUserId, setNewGrantUserId] = useState('');

  // Courses & Lessons
  const [courseSubTab, setCourseSubTab] = useState<'courses' | 'lessons'>('courses');
  const [courses, setCourses] = useState<any[]>([]);
  const [allLessons, setAllLessons] = useState<any[]>([]);
  const [lessonCourseFilter, setLessonCourseFilter] = useState('');
  const [courseModalOpen, setCourseModalOpen] = useState(false);
  const [editingCourse, setEditingCourse] = useState<any | null>(null);
  const [courseForm, setCourseForm] = useState({
    title: '',
    slug: '',
    description: '',
    thumbnail: '',
    courseType: 'RECORDED',
    targetForce: 'ALL',
    regularPrice: '5000',
    discountPrice: '2999',
    durationText: '8 Weeks',
    validityDays: '90',
    enrolledCount: '0',
    enrollLink: '',
    status: 'PUBLISHED',
    isFeatured: true
  });
  const [lessonsCourse, setLessonsCourse] = useState<any | null>(null);
  const [lessonForm, setLessonForm] = useState({
    id: '',
    courseId: '',
    title: '',
    order: '1',
    videoUrl: '',
    bunnyVideoId: '',
    isActive: true
  });

  // Quizzes, Questions, Attempts
  const [quizSubTab, setQuizSubTab] = useState<'banks' | 'questions' | 'attempts'>('banks');
  const [quizzes, setQuizzes] = useState<any[]>([]);
  const [quizModalOpen, setQuizModalOpen] = useState(false);
  const [editingQuiz, setEditingQuiz] = useState<any | null>(null);
  const [quizForm, setQuizForm] = useState({
    name: '',
    description: '',
    quizType: 'IQ',
    durationMinutes: '30',
    order: '1',
    isFree: false,
    isRestricted: false,
    isActive: true
  });
  const [allowedModalQuiz, setAllowedModalQuiz] = useState<any | null>(null);
  const [allowedUserId, setAllowedUserId] = useState('');

  const [questions, setQuestions] = useState<any[]>([]);
  const [qCategoryId, setQCategoryId] = useState('');
  const [qSearch, setQSearch] = useState('');
  const [qPage, setQPage] = useState(1);
  const [qTotalPages, setQTotalPages] = useState(1);
  const [qTotal, setQTotal] = useState(0);
  const [questionModalOpen, setQuestionModalOpen] = useState(false);
  const [editingQuestion, setEditingQuestion] = useState<any | null>(null);
  const [questionForm, setQuestionForm] = useState({
    questionText: '',
    categoryId: '',
    iqSection: 'VERBAL',
    difficulty: 'MEDIUM',
    optA: '',
    optB: '',
    optC: '',
    optD: '',
    correctAnswer: 'A',
    explanation: '',
    imageUrl: ''
  });
  const [attempts, setAttempts] = useState<any[]>([]);

  // Doubts
  const [doubts, setDoubts] = useState<any[]>([]);
  const [doubtFilter, setDoubtFilter] = useState<'ALL' | 'OPEN' | 'RESOLVED'>('OPEN');
  const [replyTexts, setReplyTexts] = useState<Record<string, string>>({});

  // Branches & Past Papers
  const [branches, setBranches] = useState<any[]>([]);
  const [pastPapers, setPastPapers] = useState<any[]>([]);
  const [branchForm, setBranchForm] = useState({ id: '', name: '', nameBn: '', slug: '', order: '0' });
  const [paperForm, setPaperForm] = useState({
    id: '',
    branchId: '',
    title: '',
    year: String(new Date().getFullYear()),
    pdfUrl: '',
    order: '0'
  });

  // Features, FAQs & Testimonials
  const [features, setFeatures] = useState<any[]>([]);
  const [featureForm, setFeatureForm] = useState({
    id: '',
    icon: '★',
    title: '',
    description: '',
    order: '0',
    isActive: true
  });
  const [testimonials, setTestimonials] = useState<any[]>([]);
  const [testimonialForm, setTestimonialForm] = useState({
    id: '',
    candidateName: '',
    forceSelected: 'Bangladesh Army',
    cadetCourse: '',
    reviewText: '',
    isFeatured: true,
    isActive: true
  });
  const [faqs, setFaqs] = useState<any[]>([]);
  const [faqForm, setFaqForm] = useState({
    id: '',
    question: '',
    answer: '',
    orderIndex: '0',
    isActive: true
  });

  // Site Settings
  const [settingsForm, setSettingsForm] = useState({
    siteName: 'Bravo Academy',
    motto: 'BANGLADESH DEFENSE FORCES · SELECTION ACADEMY',
    heroTitle: 'YOUR DEFENSE JOURNEY STARTS HERE',
    heroSubtitle: 'Complete ISSB Preparation for Army, Navy & Air Force Officer Candidates.',
    primaryCtaText: 'START IQ PRACTICE',
    primaryCtaLink: '/exam/iq',
    secondaryCtaText: 'EXPLORE COURSES',
    secondaryCtaLink: '/courses',
    announcementText: '',
    countdownTitle: '',
    countdownTarget: '',
    whatsappNumber: '',
    whatsappGroup1Name: 'Preliminary Group',
    whatsappGroup1Link: '',
    whatsappGroup1MembersOnly: false,
    whatsappGroup2Name: 'Bravo Academy ISSB Community',
    whatsappGroup2Link: '',
    whatsappGroup2MembersOnly: false,
    facebookLink: '',
    youtubeLink: '',
    founderName: '',
    founderTitle: 'Founder & Main Instructor',
    founderPhoto: '',
    founderBio: ''
  });

  // Notifications & Receipts
  const [notifSubTab, setNotifSubTab] = useState<'compose' | 'receipts'>('compose');
  const [adminNotifs, setAdminNotifs] = useState<any[]>([]);
  const [notifForm, setNotifForm] = useState({
    title: '',
    message: '',
    level: 'info',
    audience: 'ALL',
    role: 'CANDIDATE',
    userIds: [] as string[],
    actionUrl: '',
    actionLabel: ''
  });

  // Notice Board
  const [noticeList, setNoticeList] = useState<any[]>([]);
  const [noticeForm, setNoticeForm] = useState({
    title: '',
    content: '',
    category: 'GENERAL',
    isPinned: false,
    isPublished: true
  });
  const [noticeSaving, setNoticeSaving] = useState(false);

  // Gallery Manager
  const [galleryList, setGalleryList] = useState<any[]>([]);
  const [galleryForm, setGalleryForm] = useState({
    title: '',
    caption: '',
    category: 'ACADEMY',
    imageUrl: ''
  });
  const [galleryUploading, setGalleryUploading] = useState(false);
  const [gallerySaving, setGallerySaving] = useState(false);

  // Security & Devices
  const [devices, setDevices] = useState<any[]>([]);
  const [alerts, setAlerts] = useState<any[]>([]);
  const [addDeviceOpen, setAddDeviceOpen] = useState(false);
  const [deviceForm, setDeviceForm] = useState({
    userId: '',
    deviceId: '',
    lastIp: '',
    userAgent: '',
    isBlocked: false
  });

  // Auth Check + URL ?tab=... sync
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const sp = new URLSearchParams(window.location.search);
      const tabParam = sp.get('tab') as AdminTab | null;
      if (tabParam) setActiveTab(tabParam);
    }
    fetch('/api/auth/me', { credentials: 'include' })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.success && d?.user?.role === 'ADMIN') {
          setAdminUser(d.user);
        } else {
          setAdminUser(null);
        }
      })
      .catch(() => setAdminUser(null))
      .finally(() => setAuthLoading(false));
  }, []);

  const loadStats = useCallback(async () => {
    const res = await fetch('/api/admin/stats', { credentials: 'include' });
    const data = await res.json();
    if (data.success) {
      setStats(data.stats || {});
      setRecentActions(data.recentActions || []);
    }
  }, []);

  const loadNotices = useCallback(async () => {
    const res = await fetch('/api/admin/notices', { credentials: 'include' });
    const data = await res.json();
    if (data.success) setNoticeList(data.notices || []);
  }, []);

  const loadGallery = useCallback(async () => {
    const res = await fetch('/api/admin/gallery', { credentials: 'include' });
    const data = await res.json();
    if (data.success) setGalleryList(data.items || []);
  }, []);

  const loadStudents = useCallback(async () => {
    const params = new URLSearchParams();
    if (studentQuery.trim()) params.set('q', studentQuery.trim());
    if (studentStatus !== 'ALL') params.set('status', studentStatus);
    const res = await fetch(`/api/admin/students?${params.toString()}`, { credentials: 'include' });
    const data = await res.json();
    if (data.success) setStudents(data.students || data.users || []);
  }, [studentQuery, studentStatus]);

  const loadGroups = useCallback(async () => {
    const res = await fetch('/api/admin/groups', { credentials: 'include' });
    const data = await res.json();
    if (data.success) setGroups(data.groups || []);
  }, []);

  const loadCourses = useCallback(async () => {
    const res = await fetch('/api/courses?all=true', { credentials: 'include' });
    const data = await res.json();
    if (data.success) {
      setCourses(data.courses || []);
      if (lessonsCourse) {
        const refreshed = (data.courses || []).find((c: any) => c.id === lessonsCourse.id);
        if (refreshed) setLessonsCourse(refreshed);
      }
    }
  }, [lessonsCourse]);

  const loadAllLessons = useCallback(async () => {
    const q = lessonCourseFilter ? `?courseId=${lessonCourseFilter}` : '';
    const res = await fetch(`/api/admin/lessons${q}`, { credentials: 'include' });
    const data = await res.json();
    if (data.success) setAllLessons(data.lessons || []);
  }, [lessonCourseFilter]);

  const loadGrants = useCallback(async () => {
    const res = await fetch('/api/admin/course-access', { credentials: 'include' });
    const data = await res.json();
    if (data.success) {
      setGrants(data.grants || []);
      setRegistrations(data.registrations || []);
    }
  }, []);

  const handleRegistrationDecision = async (paymentId: string, decision: 'approve' | 'reject') => {
    setRegActionBusyId(paymentId);
    try {
      const res = await fetch(`/api/admin/course-registrations/${paymentId}/${decision}`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({})
      });
      const data = await res.json();
      if (data.success) {
        showToast('success', data.message || `Registration ${decision}d.`);
        loadGrants();
        loadStats();
        loadStudents();
        loadNotifications();
      } else {
        showToast('error', data.error || 'Failed to process registration.');
      }
    } catch {
      showToast('error', 'Network error processing registration.');
    } finally {
      setRegActionBusyId(null);
    }
  };

  const loadQuizzes = useCallback(async () => {
    const res = await fetch('/api/admin/quizzes', { credentials: 'include' });
    const data = await res.json();
    if (data.success) {
      setQuizzes(data.quizzes || []);
      if (allowedModalQuiz) {
        const refreshed = (data.quizzes || []).find((q: any) => q.id === allowedModalQuiz.id);
        if (refreshed) setAllowedModalQuiz(refreshed);
      }
    }
  }, [allowedModalQuiz]);

  const loadQuestions = useCallback(async () => {
    const params = new URLSearchParams({ page: String(qPage), limit: '20' });
    if (qCategoryId) params.set('categoryId', qCategoryId);
    if (qSearch.trim()) params.set('search', qSearch.trim());
    const res = await fetch(`/api/questions?${params.toString()}`, { credentials: 'include' });
    const data = await res.json();
    if (data.success) {
      setQuestions(data.questions || []);
      setQTotalPages(data.pagination?.totalPages || 1);
      setQTotal(data.pagination?.total || 0);
    }
  }, [qCategoryId, qSearch, qPage]);

  const loadAttempts = useCallback(async () => {
    const res = await fetch('/api/admin/attempts', { credentials: 'include' });
    const data = await res.json();
    if (data.success) setAttempts(data.attempts || []);
  }, []);

  const loadDoubts = useCallback(async () => {
    const params = doubtFilter === 'ALL' ? '' : `?status=${doubtFilter}`;
    const res = await fetch(`/api/admin/doubts${params}`, { credentials: 'include' });
    const data = await res.json();
    if (data.success) setDoubts(data.doubts || []);
  }, [doubtFilter]);

  const loadNotifications = useCallback(async () => {
    const res = await fetch('/api/admin/notifications', { credentials: 'include' });
    const data = await res.json();
    if (data.success) setAdminNotifs(data.notifications || []);
  }, []);

  const loadSecurity = useCallback(async () => {
    const res = await fetch('/api/admin/security', { credentials: 'include' });
    const data = await res.json();
    if (data.success) {
      setDevices(data.devices || []);
      setAlerts(data.alerts || []);
    }
  }, []);

  const loadCmsAll = useCallback(async () => {
    const res = await fetch('/api/admin/cms', { credentials: 'include' });
    const data = await res.json();
    if (data.success) {
      if (data.content) {
        const c = data.content;
        setSettingsForm({
          siteName: c.siteName || 'Bravo Academy',
          motto: c.motto || 'BANGLADESH DEFENSE FORCES · SELECTION ACADEMY',
          heroTitle: c.heroTitle || '',
          heroSubtitle: c.heroSubtitle || '',
          primaryCtaText: c.primaryCtaText || 'START IQ PRACTICE',
          primaryCtaLink: c.primaryCtaLink || '/exam/iq',
          secondaryCtaText: c.secondaryCtaText || 'EXPLORE COURSES',
          secondaryCtaLink: c.secondaryCtaLink || '/courses',
          announcementText: c.announcementText || '',
          countdownTitle: c.countdownTitle || '',
          countdownTarget: c.countdownTarget
            ? new Date(c.countdownTarget).toISOString().slice(0, 16)
            : '',
          whatsappNumber: c.whatsappNumber || '',
          whatsappGroup1Name: c.whatsappGroup1Name || 'Preliminary Group',
          whatsappGroup1Link: c.whatsappGroup1Link || '',
          whatsappGroup1MembersOnly: Boolean(c.whatsappGroup1MembersOnly),
          whatsappGroup2Name: c.whatsappGroup2Name || 'Bravo Academy ISSB Community',
          whatsappGroup2Link: c.whatsappGroup2Link || '',
          whatsappGroup2MembersOnly: Boolean(c.whatsappGroup2MembersOnly),
          facebookLink: c.facebookLink || '',
          youtubeLink: c.youtubeLink || '',
          founderName: c.founderName || '',
          founderTitle: c.founderTitle || 'Founder & Main Instructor',
          founderPhoto: c.founderPhoto || '',
          founderBio: c.founderBio || ''
        });
      }
      setTestimonials(data.testimonials || []);
      setFaqs(data.faqs || []);
      setFeatures(data.features || []);
      setBranches(data.branches || []);
      setPastPapers(data.pastPapers || []);
      if (data.branches?.length && !paperForm.branchId) {
        setPaperForm((prev) => ({ ...prev, branchId: data.branches[0].id }));
      }
    }
  }, [paperForm.branchId]);

  useEffect(() => {
    if (!adminUser) return;
    loadStats();
    loadCourses();
    loadStudents();
  }, [adminUser, loadStats, loadCourses, loadStudents]);

  useEffect(() => {
    if (!adminUser) return;
    if (activeTab === 'overview') loadStats();
    if (activeTab === 'students') {
      loadStudents();
      loadGroups();
    }
    if (activeTab === 'access') loadGrants();
    if (activeTab === 'courses') {
      loadCourses();
      loadAllLessons();
    }
    if (activeTab === 'quizzes') {
      loadQuizzes();
      loadQuestions();
      loadAttempts();
    }
    if (activeTab === 'doubts') loadDoubts();
    if (activeTab === 'papers' || activeTab === 'content' || activeTab === 'settings') {
      loadCmsAll();
    }
    if (activeTab === 'notifications') loadNotifications();
    if (activeTab === 'notices') loadNotices();
    if (activeTab === 'gallery') loadGallery();
    if (activeTab === 'security') loadSecurity();
  }, [
    adminUser,
    activeTab,
    loadStats,
    loadStudents,
    loadGroups,
    loadGrants,
    loadCourses,
    loadAllLessons,
    loadQuizzes,
    loadQuestions,
    loadAttempts,
    loadDoubts,
    loadCmsAll,
    loadNotifications,
    loadNotices,
    loadGallery,
    loadSecurity
  ]);

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' }).catch(() => {});
    router.push('/login');
  };

  // Student Actions
  const studentAction = async (id: string, action: string, method = 'POST', body?: any) => {
    const res = await fetch(`/api/admin/students/${id}${action}`, {
      method,
      credentials: 'include',
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined
    });
    const data = await res.json();
    if (data.success) {
      showToast('success', data.message || 'Student updated.');
      loadStudents();
      loadStats();
    } else {
      showToast('error', data.error || 'Action failed.');
    }
  };

  const handleResetUserPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetPwdUser) return;
    const clean = resetPwdValue.trim();
    if (clean.length < 6) {
      showToast('error', 'New password must be at least 6 characters.');
      return;
    }
    setResetPwdSaving(true);
    try {
      const res = await fetch(`/api/admin/students/${resetPwdUser.id}/reset-password`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ newPassword: clean })
      });
      const data = await res.json();
      if (data.success) {
        showToast('success', data.message || `Password updated for ${resetPwdUser.name}.`);
        setResetPwdUser(null);
        setResetPwdValue('');
      } else {
        showToast('error', data.error || 'Failed to update password.');
      }
    } catch {
      showToast('error', 'Connection error updating password.');
    } finally {
      setResetPwdSaving(false);
    }
  };

  const handleSaveUser = async (e: React.FormEvent) => {
    e.preventDefault();
    const url = editingUser ? `/api/admin/students/${editingUser.id}` : '/api/admin/students';
    const method = editingUser ? 'PUT' : 'POST';
    const res = await fetch(url, {
      method,
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(userForm)
    });
    const data = await res.json();
    if (data.success) {
      showToast('success', data.message || 'User saved.');
      setUserModalOpen(false);
      loadStudents();
      loadStats();
    } else {
      showToast('error', data.error || 'Failed to save user.');
    }
  };

  const handleSaveGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    const url = editingGroup ? `/api/admin/groups/${editingGroup.id}` : '/api/admin/groups';
    const method = editingGroup ? 'PUT' : 'POST';
    const res = await fetch(url, {
      method,
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(groupForm)
    });
    const data = await res.json();
    if (data.success) {
      showToast('success', editingGroup ? 'Group updated.' : 'Group created.');
      setGroupModalOpen(false);
      loadGroups();
    } else {
      showToast('error', data.error || 'Failed to save group.');
    }
  };

  const handleGrantCourseSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetId = grantCourseModalUser?.id || newGrantUserId;
    if (!targetId || !grantCourseId) return;
    await studentAction(targetId, '/grant-course', 'POST', {
      courseId: grantCourseId,
      validityDays: grantValidityDays ? Number(grantValidityDays) : null,
      note: grantNote
    });
    setGrantCourseModalUser(null);
    setNewGrantOpen(false);
    setGrantCourseId('');
    setGrantValidityDays('');
    setGrantNote('');
    loadGrants();
  };

  // Course Actions
  const openCreateCourse = () => {
    setEditingCourse(null);
    setCourseForm({
      title: '',
      slug: '',
      description: '',
      thumbnail: '',
      courseType: 'RECORDED',
      targetForce: 'ALL',
      regularPrice: '5000',
      discountPrice: '2999',
      durationText: '8 Weeks',
      validityDays: '90',
      enrolledCount: '0',
      enrollLink: '',
      status: 'PUBLISHED',
      isFeatured: true
    });
    setCourseModalOpen(true);
  };

  const openEditCourse = (c: any) => {
    setEditingCourse(c);
    setCourseForm({
      title: c.title || '',
      slug: c.slug || '',
      description: c.description || '',
      thumbnail: c.thumbnail || '',
      courseType: c.courseType || 'RECORDED',
      targetForce: c.targetForce || 'ALL',
      regularPrice: String(c.regularPrice ?? 5000),
      discountPrice: String(c.discountPrice ?? 2999),
      durationText: c.durationText || '',
      validityDays: String(c.validityDays ?? 90),
      enrolledCount: String(c.enrolledCount ?? 0),
      enrollLink: c.enrollLink || '',
      status: c.status || 'PUBLISHED',
      isFeatured: Boolean(c.isFeatured)
    });
    setCourseModalOpen(true);
  };

  const handleSaveCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    const url = editingCourse ? `/api/courses/${editingCourse.id}` : '/api/courses';
    const method = editingCourse ? 'PUT' : 'POST';
    const res = await fetch(url, {
      method,
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...courseForm,
        regularPrice: Number(courseForm.regularPrice),
        discountPrice: Number(courseForm.discountPrice),
        validityDays: Number(courseForm.validityDays),
        enrolledCount: Number(courseForm.enrolledCount)
      })
    });
    const data = await res.json();
    if (data.success) {
      showToast('success', editingCourse ? 'Course updated.' : 'Course created.');
      setCourseModalOpen(false);
      loadCourses();
      loadStats();
    } else {
      showToast('error', data.error || 'Failed to save course.');
    }
  };

  const handleDeleteCourse = async (id: string) => {
    if (!confirm('Delete this course and its lessons permanently?')) return;
    const res = await fetch(`/api/courses/${id}`, { method: 'DELETE', credentials: 'include' });
    const data = await res.json();
    if (data.success) {
      showToast('success', 'Course deleted.');
      loadCourses();
      loadStats();
    } else {
      showToast('error', data.error || 'Delete failed.');
    }
  };

  // Lesson Actions
  const handleSaveLesson = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetCourseId = lessonsCourse?.id || lessonForm.courseId;
    if (!targetCourseId) return showToast('error', 'Please select a course.');
    const isEdit = Boolean(lessonForm.id);
    const url = isEdit
      ? `/api/admin/lessons/${lessonForm.id}`
      : `/api/admin/courses/${targetCourseId}/lessons`;
    const method = isEdit ? 'PUT' : 'POST';
    const res = await fetch(url, {
      method,
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: lessonForm.title,
        order: Number(lessonForm.order) || 0,
        videoUrl: lessonForm.videoUrl,
        bunnyVideoId: lessonForm.bunnyVideoId,
        isActive: lessonForm.isActive
      })
    });
    const data = await res.json();
    if (data.success) {
      showToast('success', isEdit ? 'Lesson updated.' : 'Lesson added.');
      setLessonForm({
        id: '',
        courseId: targetCourseId,
        title: '',
        order: '1',
        videoUrl: '',
        bunnyVideoId: '',
        isActive: true
      });
      loadCourses();
      loadAllLessons();
    } else {
      showToast('error', data.error || 'Failed to save lesson.');
    }
  };

  const handleDeleteLesson = async (lessonId: string) => {
    if (!confirm('Delete this lesson?')) return;
    const res = await fetch(`/api/admin/lessons/${lessonId}`, {
      method: 'DELETE',
      credentials: 'include'
    });
    const data = await res.json();
    if (data.success) {
      showToast('success', 'Lesson deleted.');
      loadCourses();
      loadAllLessons();
    }
  };

  // Quiz Bank Actions
  const handleSaveQuiz = async (e: React.FormEvent) => {
    e.preventDefault();
    const url = editingQuiz ? `/api/admin/quizzes/${editingQuiz.id}` : '/api/admin/quizzes';
    const method = editingQuiz ? 'PUT' : 'POST';
    const res = await fetch(url, {
      method,
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...quizForm,
        durationMinutes: Number(quizForm.durationMinutes) || 30,
        order: Number(quizForm.order) || 0
      })
    });
    const data = await res.json();
    if (data.success) {
      showToast('success', editingQuiz ? 'Question bank updated.' : 'Question bank created.');
      setQuizModalOpen(false);
      loadQuizzes();
      loadStats();
    } else {
      showToast('error', data.error || 'Failed to save quiz.');
    }
  };

  const handleDeleteQuiz = async (id: string) => {
    if (!confirm('Delete this question bank and all its questions?')) return;
    const res = await fetch(`/api/admin/quizzes/${id}`, {
      method: 'DELETE',
      credentials: 'include'
    });
    const data = await res.json();
    if (data.success) {
      showToast('success', 'Question bank deleted.');
      loadQuizzes();
      loadStats();
    }
  };

  const handleAddAllowedStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!allowedModalQuiz || !allowedUserId) return;
    const res = await fetch(`/api/admin/quizzes/${allowedModalQuiz.id}/allowed-students`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId: allowedUserId })
    });
    const data = await res.json();
    if (data.success) {
      showToast('success', 'Student added to quiz whitelist.');
      setAllowedUserId('');
      loadQuizzes();
    }
  };

  const handleRemoveAllowedStudent = async (quizId: string, userId: string) => {
    const res = await fetch(`/api/admin/quizzes/${quizId}/allowed-students/${userId}`, {
      method: 'DELETE',
      credentials: 'include'
    });
    const data = await res.json();
    if (data.success) {
      showToast('success', 'Student removed from quiz whitelist.');
      loadQuizzes();
    }
  };

  // Question CRUD
  const openCreateQuestion = () => {
    setEditingQuestion(null);
    setQuestionForm({
      questionText: '',
      categoryId: qCategoryId || (quizzes[0]?.id ?? ''),
      iqSection: 'VERBAL',
      difficulty: 'MEDIUM',
      optA: '',
      optB: '',
      optC: '',
      optD: '',
      correctAnswer: 'A',
      explanation: '',
      imageUrl: ''
    });
    setQuestionModalOpen(true);
  };

  const openEditQuestion = (q: any) => {
    const optMap: Record<string, string> = {};
    (q.options || []).forEach((o: any) => {
      optMap[o.key] = o.text;
    });
    setEditingQuestion(q);
    setQuestionForm({
      questionText: q.questionText || '',
      categoryId: q.categoryId || '',
      iqSection: q.iqSection || 'VERBAL',
      difficulty: q.difficulty || 'MEDIUM',
      optA: optMap['A'] || '',
      optB: optMap['B'] || '',
      optC: optMap['C'] || '',
      optD: optMap['D'] || '',
      correctAnswer: q.correctAnswer || 'A',
      explanation: q.explanation || '',
      imageUrl: q.imageUrl || ''
    });
    setQuestionModalOpen(true);
  };

  const handleSaveQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    const options: Record<string, string> = {
      A: questionForm.optA,
      B: questionForm.optB,
      C: questionForm.optC,
      D: questionForm.optD
    };
    const url = editingQuestion ? `/api/questions/${editingQuestion.id}` : '/api/questions';
    const method = editingQuestion ? 'PUT' : 'POST';
    const res = await fetch(url, {
      method,
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        questionText: questionForm.questionText,
        categoryId: questionForm.categoryId,
        iqSection: questionForm.iqSection,
        difficulty: questionForm.difficulty,
        options,
        correctAnswer: questionForm.correctAnswer,
        explanation: questionForm.explanation,
        imageUrl: questionForm.imageUrl || null
      })
    });
    const data = await res.json();
    if (data.success) {
      showToast('success', editingQuestion ? 'Question updated.' : 'Question created.');
      setQuestionModalOpen(false);
      loadQuestions();
      loadQuizzes();
      loadStats();
    } else {
      showToast('error', data.error || 'Failed to save question.');
    }
  };

  const handleDeleteQuestion = async (id: string) => {
    if (!confirm('Delete this question?')) return;
    const res = await fetch(`/api/questions/${id}`, { method: 'DELETE', credentials: 'include' });
    const data = await res.json();
    if (data.success) {
      showToast('success', 'Question deleted.');
      loadQuestions();
      loadQuizzes();
      loadStats();
    }
  };

  // Doubts
  const handleReplyDoubt = async (id: string) => {
    const reply = (replyTexts[id] || '').trim();
    if (!reply) return showToast('error', 'Please enter a reply first.');
    const res = await fetch(`/api/admin/doubts/${id}/reply`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ adminReply: reply })
    });
    const data = await res.json();
    if (data.success) {
      showToast('success', 'Reply sent and student notified.');
      setReplyTexts((prev) => ({ ...prev, [id]: '' }));
      loadDoubts();
      loadStats();
    } else {
      showToast('error', data.error || 'Reply failed.');
    }
  };

  const handleResolveDoubt = async (id: string) => {
    const res = await fetch(`/api/admin/doubts/${id}/resolve`, {
      method: 'POST',
      credentials: 'include'
    });
    const data = await res.json();
    if (data.success) {
      showToast('success', 'Doubt marked resolved.');
      loadDoubts();
      loadStats();
    }
  };

  // Branches & Past Papers
  const handleSaveBranch = async (e: React.FormEvent) => {
    e.preventDefault();
    const url = branchForm.id ? `/api/admin/branches/${branchForm.id}` : '/api/admin/branches';
    const method = branchForm.id ? 'PUT' : 'POST';
    const res = await fetch(url, {
      method,
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(branchForm)
    });
    const data = await res.json();
    if (data.success) {
      showToast('success', branchForm.id ? 'Branch updated.' : 'Branch created.');
      setBranchForm({ id: '', name: '', nameBn: '', slug: '', order: '0' });
      loadCmsAll();
    } else {
      showToast('error', data.error || 'Failed to save branch.');
    }
  };

  const handleSavePaper = async (e: React.FormEvent) => {
    e.preventDefault();
    const url = paperForm.id ? `/api/admin/past-papers/${paperForm.id}` : '/api/admin/past-papers';
    const method = paperForm.id ? 'PUT' : 'POST';
    const res = await fetch(url, {
      method,
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(paperForm)
    });
    const data = await res.json();
    if (data.success) {
      showToast('success', paperForm.id ? 'Past paper updated.' : 'Past paper added.');
      setPaperForm({
        id: '',
        branchId: paperForm.branchId || branches[0]?.id || '',
        title: '',
        year: String(new Date().getFullYear()),
        pdfUrl: '',
        order: '0'
      });
      loadCmsAll();
    } else {
      showToast('error', data.error || 'Failed to save past paper.');
    }
  };

  // Features
  const handleSaveFeature = async (e: React.FormEvent) => {
    e.preventDefault();
    const url = featureForm.id ? `/api/admin/features/${featureForm.id}` : '/api/admin/features';
    const method = featureForm.id ? 'PUT' : 'POST';
    const res = await fetch(url, {
      method,
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(featureForm)
    });
    const data = await res.json();
    if (data.success) {
      showToast('success', featureForm.id ? 'Feature updated.' : 'Feature added.');
      setFeatureForm({ id: '', icon: '★', title: '', description: '', order: '0', isActive: true });
      loadCmsAll();
    } else {
      showToast('error', data.error || 'Failed to save feature.');
    }
  };

  // Testimonials & FAQs
  const handleSaveTestimonial = async (e: React.FormEvent) => {
    e.preventDefault();
    const url = testimonialForm.id
      ? `/api/admin/testimonials/${testimonialForm.id}`
      : '/api/admin/testimonials';
    const method = testimonialForm.id ? 'PUT' : 'POST';
    const res = await fetch(url, {
      method,
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(testimonialForm)
    });
    const data = await res.json();
    if (data.success) {
      showToast('success', testimonialForm.id ? 'Testimonial updated.' : 'Testimonial added.');
      setTestimonialForm({
        id: '',
        candidateName: '',
        forceSelected: 'Bangladesh Army',
        cadetCourse: '',
        reviewText: '',
        isFeatured: true,
        isActive: true
      });
      loadCmsAll();
    }
  };

  const handleSaveFaq = async (e: React.FormEvent) => {
    e.preventDefault();
    const url = faqForm.id ? `/api/admin/faqs/${faqForm.id}` : '/api/admin/faqs';
    const method = faqForm.id ? 'PUT' : 'POST';
    const res = await fetch(url, {
      method,
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(faqForm)
    });
    const data = await res.json();
    if (data.success) {
      showToast('success', faqForm.id ? 'FAQ updated.' : 'FAQ added.');
      setFaqForm({ id: '', question: '', answer: '', orderIndex: '0', isActive: true });
      loadCmsAll();
    }
  };

  // Notifications
  const handleSendNotification = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/admin/notifications/send', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(notifForm)
    });
    const data = await res.json();
    if (data.success) {
      showToast('success', `Notification sent to ${data.count} user(s).`);
      setNotifForm({
        title: '',
        message: '',
        level: 'info',
        audience: 'ALL',
        role: 'CANDIDATE',
        userIds: [],
        actionUrl: '',
        actionLabel: ''
      });
      loadNotifications();
    } else {
      showToast('error', data.error || 'Failed to send notification.');
    }
  };

  // Add Device
  const handleAddDevice = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/admin/devices', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(deviceForm)
    });
    const data = await res.json();
    if (data.success) {
      showToast('success', 'Device saved.');
      setAddDeviceOpen(false);
      setDeviceForm({ userId: '', deviceId: '', lastIp: '', userAgent: '', isBlocked: false });
      loadSecurity();
    } else {
      showToast('error', data.error || 'Failed to add device.');
    }
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-200 flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" />
          <p className="text-sm text-slate-400">Verifying Admin Session...</p>
        </div>
      </div>
    );
  }

  if (!adminUser) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-200 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-slate-900 border border-slate-800 rounded-xl p-6 text-center space-y-4">
          <ShieldAlert className="w-10 h-10 text-red-500 mx-auto" />
          <h1 className="text-xl font-bold text-white">Administrator Access Required</h1>
          <p className="text-sm text-slate-400">
            Please sign in with an administrator account to manage Bravo Academy.
          </p>
          <div className="flex gap-3">
            <Link
              href="/login"
              className="flex-1 py-2.5 px-4 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold transition"
            >
              Sign In
            </Link>
            <Link
              href="/"
              className="flex-1 py-2.5 px-4 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-sm font-semibold border border-slate-700 transition"
            >
              Home
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const navItems: { key: AdminTab; label: string; icon: React.ReactNode; badge?: number }[] = [
    { key: 'overview', label: 'Overview & Recent', icon: <LayoutDashboard className="w-4 h-4" /> },
    { key: 'students', label: 'Users & Groups', icon: <Users className="w-4 h-4" /> },
    {
      key: 'access',
      label: 'Course Registrations & Grants',
      icon: <KeyRound className="w-4 h-4" />,
      badge: stats.pendingRegistrations > 0 ? stats.pendingRegistrations : undefined
    },
    { key: 'courses', label: 'Courses & Lessons', icon: <BookOpen className="w-4 h-4" /> },
    { key: 'quizzes', label: 'Quizzes & Questions', icon: <ClipboardList className="w-4 h-4" /> },
    {
      key: 'doubts',
      label: 'Question Doubts',
      icon: <HelpCircle className="w-4 h-4" />,
      badge: stats.openDoubts > 0 ? stats.openDoubts : undefined
    },
    { key: 'papers', label: 'Branches & Past Papers', icon: <FileText className="w-4 h-4" /> },
    { key: 'content', label: 'Features, FAQs & Reviews', icon: <Sparkles className="w-4 h-4" /> },
    { key: 'settings', label: 'Site Settings', icon: <Settings className="w-4 h-4" /> },
    {
      key: 'security',
      label: 'Devices & Security Alerts',
      icon: <ShieldAlert className="w-4 h-4" />,
      badge: stats.unresolvedAlerts > 0 ? stats.unresolvedAlerts : undefined
    },
    { key: 'notices', label: 'Notice Board (Broadcast)', icon: <FileText className="w-4 h-4" /> },
    { key: 'gallery', label: 'Gallery Manager', icon: <Camera className="w-4 h-4" /> },
    {
      key: 'notifications',
      label: 'Notifications & Receipts',
      icon: <Bell className="w-4 h-4" />,
      badge: stats.unreadAdminNotifs > 0 ? stats.unreadAdminNotifs : undefined
    }
  ];

  const filteredGrants = grants.filter((g) => grantFilter === 'ALL' || g.status === grantFilter);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col lg:flex-row">
      {toast && (
        <div
          className={`fixed bottom-4 right-4 z-50 px-4 py-3 rounded-lg border shadow-lg text-sm font-semibold ${
            toast.type === 'success'
              ? 'bg-emerald-950 border-emerald-500/40 text-emerald-300'
              : 'bg-red-950 border-red-500/40 text-red-300'
          }`}
        >
          {toast.text}
        </div>
      )}

      {/* Mobile Header */}
      <header className="lg:hidden sticky top-0 z-30 bg-slate-900 border-b border-slate-800 px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-amber-600 flex items-center justify-center font-bold text-white text-sm">
            A
          </div>
          <div>
            <p className="text-sm font-bold text-white">Bravo Academy Admin</p>
            <p className="text-[11px] text-slate-400">{adminUser.name || adminUser.email}</p>
          </div>
        </div>
        <button
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          className="p-2 rounded-lg bg-slate-800 text-slate-300"
        >
          {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </header>

      {/* Sidebar */}
      <aside
        className={`${
          mobileMenuOpen ? 'block' : 'hidden'
        } lg:block w-full lg:w-64 shrink-0 bg-slate-900 border-b lg:border-b-0 lg:border-r border-slate-800 flex flex-col justify-between`}
      >
        <div className="p-4 space-y-5">
          <div className="hidden lg:flex items-center gap-3 px-2 pt-1">
            <div className="w-9 h-9 rounded-lg bg-amber-600 flex items-center justify-center font-bold text-white text-base">
              A
            </div>
            <div>
              <h1 className="text-sm font-bold text-white">Bravo Academy Admin</h1>
              <p className="text-xs text-slate-400 truncate max-w-[150px]">
                Welcome, {adminUser.name || 'Admin'}
              </p>
            </div>
          </div>

          <nav className="space-y-1">
            {navItems.map((item) => {
              const active = activeTab === item.key;
              return (
                <button
                  key={item.key}
                  onClick={() => {
                    setActiveTab(item.key);
                    setMobileMenuOpen(false);
                  }}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs sm:text-sm font-medium transition ${
                    active
                      ? 'bg-emerald-600 text-white'
                      : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    {item.icon}
                    <span>{item.label}</span>
                  </span>
                  {item.badge !== undefined && (
                    <span
                      className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                        active ? 'bg-white/20 text-white' : 'bg-red-500/20 text-red-400'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          <div className="pt-4 border-t border-slate-800 space-y-1">
            <Link
              href="/dashboard"
              className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm text-slate-400 hover:text-white hover:bg-slate-800 transition"
            >
              <LayoutDashboard className="w-4 h-4" />
              <span>Student Portal View</span>
            </Link>
            <Link
              href="/"
              className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm text-slate-400 hover:text-white hover:bg-slate-800 transition"
            >
              <Home className="w-4 h-4" />
              <span>View Site (Homepage)</span>
            </Link>
          </div>
        </div>

        <div className="p-4 border-t border-slate-800">
          <button
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-slate-800 hover:bg-red-500/10 hover:text-red-400 text-slate-300 text-sm font-medium border border-slate-700 transition"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto space-y-6">
        {/* OVERVIEW & RECENT ACTIONS */}
        {activeTab === 'overview' && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <h2 className="text-xl sm:text-2xl font-bold text-white">Manage Your Website</h2>
                <p className="text-sm text-slate-400">
                  Full academy administration connected directly to the Homepage &amp; Student Portal.
                </p>
              </div>
              <button
                onClick={loadStats}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 text-xs font-semibold text-slate-200"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Refresh Stats</span>
              </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Left 2 cols: Directory + Counters matching Django Admin groups */}
              <div className="lg:col-span-2 space-y-4">
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {[
                    { label: 'Students / Users', value: stats.totalStudents ?? 0, sub: `${stats.activeStudents ?? 0} active` },
                    { label: 'Pending bKash Regs', value: stats.pendingRegistrations ?? 0, sub: `${stats.activeGrants ?? 0} active grants`, alert: (stats.pendingRegistrations ?? 0) > 0, tab: 'access' as AdminTab },
                    { label: 'Quizzes / Banks', value: stats.totalQuizzes ?? 0, sub: `${stats.totalQuestions ?? 0} questions` },
                    { label: 'Unread Notifications', value: stats.unreadAdminNotifs ?? 0, sub: 'Admin inbox', alert: (stats.unreadAdminNotifs ?? 0) > 0, tab: 'notifications' as AdminTab },
                    { label: 'Open Doubts', value: stats.openDoubts ?? 0, sub: 'Pending reply', alert: (stats.openDoubts ?? 0) > 0, tab: 'doubts' as AdminTab },
                    { label: 'Security Alerts', value: stats.unresolvedAlerts ?? 0, sub: 'Device alerts', alert: (stats.unresolvedAlerts ?? 0) > 0, tab: 'security' as AdminTab }
                  ].map((card, i) => (
                    <div
                      key={i}
                      onClick={() => card.tab && setActiveTab(card.tab)}
                      className={`bg-slate-900 border rounded-xl p-4 transition ${
                        card.tab ? 'cursor-pointer hover:border-emerald-500/50' : ''
                      } ${card.alert ? 'border-amber-500/40' : 'border-slate-800'}`}
                    >
                      <p className="text-xs font-medium text-slate-400">{card.label}</p>
                      <p className="text-2xl font-bold text-white mt-1">{card.value}</p>
                      <p className="text-[11px] text-slate-500 mt-0.5">{card.sub}</p>
                    </div>
                  ))}
                </div>

                {/* Module Directory with + Add / Change quick links */}
                <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
                  <div className="px-4 py-3 bg-slate-950/60 border-b border-slate-800 text-xs font-bold uppercase tracking-wider text-emerald-400">
                    Academy &amp; Platform Modules
                  </div>
                  <div className="divide-y divide-slate-800 text-sm">
                    {[
                      { name: 'Branches & Past Papers', tab: 'papers' as AdminTab, count: `${stats.totalBranches ?? 0} branches • ${stats.totalPastPapers ?? 0} PDFs` },
                      { name: 'Course Access Grants', tab: 'access' as AdminTab, count: `${stats.activeGrants ?? 0} active` },
                      { name: 'Courses & Video Lessons', tab: 'courses' as AdminTab, count: `${stats.totalCourses ?? 0} courses` },
                      { name: 'Quizzes & Questions (10 Banks)', tab: 'quizzes' as AdminTab, count: `${stats.totalQuizzes ?? 0} banks • ${stats.totalQuestions ?? 0} Qs` },
                      { name: 'Question Doubts', tab: 'doubts' as AdminTab, count: `${stats.openDoubts ?? 0} open` },
                      { name: 'Features, FAQs & Testimonials', tab: 'content' as AdminTab, count: `${stats.totalFeatures ?? 0} features` },
                      { name: 'Site Settings (Countdown, WhatsApp, Founder)', tab: 'settings' as AdminTab, count: 'Homepage config' },
                      { name: 'Users & Groups', tab: 'students' as AdminTab, count: `${stats.totalStudents ?? 0} accounts` },
                      { name: 'Security Devices & Alerts', tab: 'security' as AdminTab, count: `${stats.unresolvedAlerts ?? 0} alerts` },
                      { name: 'Notifications & Receipts', tab: 'notifications' as AdminTab, count: 'Composer & log' }
                    ].map((row) => (
                      <div key={row.name} className="px-4 py-2.5 flex items-center justify-between hover:bg-slate-800/40">
                        <div>
                          <span className="font-medium text-white">{row.name}</span>
                          <span className="ml-2 text-xs text-slate-500">({row.count})</span>
                        </div>
                        <button
                          onClick={() => setActiveTab(row.tab)}
                          className="px-3 py-1 rounded bg-slate-800 hover:bg-emerald-600 text-xs font-semibold text-emerald-400 hover:text-white transition"
                        >
                          Manage →
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Right 1 col: Recent Actions (like Django Admin sidebar) */}
              <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden h-fit">
                <div className="px-4 py-3 bg-slate-950/60 border-b border-slate-800 flex items-center gap-2">
                  <Clock className="w-4 h-4 text-amber-400" />
                  <h3 className="text-sm font-bold text-white">Recent Actions</h3>
                </div>
                <div className="divide-y divide-slate-800">
                  {recentActions.map((act, idx) => (
                    <div key={idx} className="px-4 py-2.5 flex items-center justify-between text-xs">
                      <div className="min-w-0">
                        <p className="font-medium text-slate-200 truncate">{act.label}</p>
                        <p className="text-[11px] text-slate-500">{act.type}</p>
                      </div>
                      <button
                        onClick={() =>
                          setActiveTab(
                            act.type === 'Registration'
                              ? 'access'
                              : act.type === 'Quiz'
                              ? 'quizzes'
                              : act.type === 'Course'
                              ? 'courses'
                              : 'doubts'
                          )
                        }
                        className="text-emerald-400 hover:underline shrink-0 ml-2"
                      >
                        Open
                      </button>
                    </div>
                  ))}
                  {recentActions.length === 0 && (
                    <div className="p-6 text-center text-xs text-slate-400">No recent items yet.</div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* USERS & GROUPS */}
        {activeTab === 'students' && (
          <div className="space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <h2 className="text-xl font-bold text-white">Accounts: Users &amp; Groups</h2>
                <p className="text-sm text-slate-400">
                  Create/edit user accounts, grant courses &amp; quizzes, ban/unban, and manage Groups.
                </p>
              </div>
              <div className="flex items-center gap-2">
                {(['users', 'groups'] as const).map((sub) => (
                  <button
                    key={sub}
                    onClick={() => setUserSubTab(sub)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize ${
                      userSubTab === sub
                        ? 'bg-emerald-600 text-white'
                        : 'bg-slate-900 border border-slate-800 text-slate-300'
                    }`}
                  >
                    {sub === 'users' ? `Users (${students.length})` : `Groups (${groups.length})`}
                  </button>
                ))}
              </div>
            </div>

            {userSubTab === 'users' ? (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="relative">
                      <Search className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
                      <input
                        value={studentQuery}
                        onChange={(e) => setStudentQuery(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && loadStudents()}
                        placeholder="Search name, email, phone..."
                        className="pl-9 pr-3 py-2 rounded-lg bg-slate-900 border border-slate-800 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                      />
                    </div>
                    <select
                      value={studentStatus}
                      onChange={(e) => setStudentStatus(e.target.value as any)}
                      className="px-3 py-2 rounded-lg bg-slate-900 border border-slate-800 text-sm text-slate-200"
                    >
                      <option value="ALL">All Status</option>
                      <option value="ACTIVE">Active Only</option>
                      <option value="BANNED">Banned Only</option>
                    </select>
                    <button
                      onClick={loadStudents}
                      className="px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold border border-slate-700"
                    >
                      Search
                    </button>
                  </div>

                  <button
                    onClick={() => {
                      setEditingUser(null);
                      setUserForm({
                        name: '',
                        email: '',
                        password: '',
                        phone: '',
                        collegeOrUniversity: '',
                        role: 'CANDIDATE',
                        targetForce: 'ARMY',
                        isActive: true,
                        iqAccess: false,
                        ppdtAccess: false,
                        psychAccess: false
                      });
                      setUserModalOpen(true);
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold"
                  >
                    <UserPlus className="w-4 h-4" />
                    <span>+ Add User</span>
                  </button>
                </div>

                <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-slate-950/60 text-xs uppercase text-slate-400 border-b border-slate-800">
                      <tr>
                        <th className="px-4 py-3">User</th>
                        <th className="px-4 py-3">Status</th>
                        <th className="px-4 py-3">ISSB Access (IQ / PPDT / Psych)</th>
                        <th className="px-4 py-3">Courses</th>
                        <th className="px-4 py-3">Attempts</th>
                        <th className="px-4 py-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800">
                      {students.map((u) => (
                        <tr key={u.id} className="hover:bg-slate-800/40">
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-3">
                              <div className="w-9 h-9 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center text-xs font-bold text-amber-400 shrink-0 overflow-hidden">
                                {u.avatarUrl ? (
                                  // eslint-disable-next-line @next/next/no-img-element
                                  <img src={u.avatarUrl} alt={u.name} className="w-full h-full object-cover" />
                                ) : (
                                  (u.name || u.email || 'U').charAt(0).toUpperCase()
                                )}
                              </div>
                              <div>
                                <p className="font-semibold text-white">
                                  {u.name}
                                  {u.role === 'ADMIN' && (
                                    <span className="ml-2 px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-400 text-[10px] font-bold">
                                      ADMIN
                                    </span>
                                  )}
                                </p>
                                <p className="text-xs text-slate-400">{u.email}</p>
                                <div className="flex flex-wrap items-center gap-x-2.5 text-[11px] text-slate-500">
                                  {u.phone && <span>{u.phone}</span>}
                                  {u.studentProfile?.collegeOrUniversity && (
                                    <span className="inline-flex items-center gap-1 text-emerald-400/90">
                                      <GraduationCap className="w-3 h-3" />
                                      {u.studentProfile.collegeOrUniversity}
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <div className="space-y-1">
                              <span
                                className={`px-2 py-0.5 rounded text-xs font-semibold ${
                                  u.isActive
                                    ? 'bg-emerald-500/10 text-emerald-400'
                                    : 'bg-red-500/10 text-red-400'
                                }`}
                              >
                                {u.isActive ? 'Active' : 'Banned'}
                              </span>
                              {u.role !== 'ADMIN' && (
                                <div className="flex items-center gap-1.5 text-[11px] font-mono text-slate-400">
                                  <span>{u.activeSessions?.length ?? 0}/2 devices</span>
                                  {(u.activeSessions?.length ?? 0) > 0 && (
                                    <button
                                      type="button"
                                      onClick={() => studentAction(u.id, '/logout-all', 'POST')}
                                      className="text-amber-400 hover:underline"
                                      title="Sign out all active devices for this candidate"
                                    >
                                      (Clear)
                                    </button>
                                  )}
                                </div>
                              )}
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            {u.role === 'ADMIN' ? (
                              <span className="text-[11px] font-mono text-amber-400 font-semibold">ALL (ADMIN)</span>
                            ) : (
                              <div className="flex flex-wrap items-center gap-1.5">
                                {[
                                  { key: 'iqAccess', label: 'IQ', val: Boolean(u.iqAccess) },
                                  { key: 'ppdtAccess', label: 'PPDT', val: Boolean(u.ppdtAccess) },
                                  { key: 'psychAccess', label: 'Psych', val: Boolean(u.psychAccess) }
                                ].map((mod) => (
                                  <button
                                    key={mod.key}
                                    type="button"
                                    onClick={() =>
                                      studentAction(u.id, '/issb-access', 'POST', { [mod.key]: !mod.val })
                                    }
                                    className={`px-2 py-0.5 rounded text-[11px] font-mono font-bold border transition ${
                                      mod.val
                                        ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300 hover:bg-emerald-500/25'
                                        : 'bg-slate-950 border-slate-700 text-slate-400 hover:border-amber-500/50 hover:text-amber-300'
                                    }`}
                                    title={`Click to ${mod.val ? 'lock' : 'unlock'} ${mod.label}`}
                                  >
                                    {mod.val ? '✓ ' : '🔒 '}
                                    {mod.label}
                                  </button>
                                ))}
                                <button
                                  type="button"
                                  onClick={() => {
                                    const allOn = Boolean(u.iqAccess && u.ppdtAccess && u.psychAccess);
                                    studentAction(u.id, '/issb-access', 'POST', allOn ? { revokeAll: true } : { grantAll: true });
                                  }}
                                  className={`px-2 py-0.5 rounded text-[10px] font-semibold border transition ${
                                    u.iqAccess && u.ppdtAccess && u.psychAccess
                                      ? 'bg-red-500/10 border-red-500/30 text-red-300 hover:bg-red-500/20'
                                      : 'bg-amber-500/15 border-amber-500/40 text-amber-300 hover:bg-amber-500/25'
                                  }`}
                                >
                                  {u.iqAccess && u.ppdtAccess && u.psychAccess ? 'Lock All' : 'Unlock Full ISSB'}
                                </button>
                              </div>
                            )}
                          </td>
                          <td className="px-4 py-3 text-xs text-slate-300">
                            {(u.enrollments || []).filter((e: any) => e.status === 'ACTIVE').length} active
                          </td>
                          <td className="px-4 py-3 text-xs text-slate-300">
                            {u._count?.examAttempts ?? 0}
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex flex-wrap items-center justify-end gap-1.5">
                              <button
                                onClick={() => {
                                  setEditingUser(u);
                                  setUserForm({
                                    name: u.name || '',
                                    email: u.email || '',
                                    password: '',
                                    phone: u.phone || '',
                                    collegeOrUniversity: u.studentProfile?.collegeOrUniversity || '',
                                    role: u.role || 'CANDIDATE',
                                    targetForce: u.targetForce || 'ARMY',
                                    isActive: Boolean(u.isActive),
                                    iqAccess: Boolean(u.iqAccess),
                                    ppdtAccess: Boolean(u.ppdtAccess),
                                    psychAccess: Boolean(u.psychAccess)
                                  });
                                  setUserModalOpen(true);
                                }}
                                className="p-1.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700"
                                title="Edit User"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => {
                                  setResetPwdUser(u);
                                  setResetPwdValue('');
                                  setResetPwdShow(false);
                                }}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 text-xs font-semibold border border-amber-500/30"
                                title="Update / Reset Candidate Password"
                              >
                                <KeyRound className="w-3 h-3" />
                                <span>Password</span>
                              </button>
                              <button
                                onClick={() => {
                                  setGrantCourseModalUser(u);
                                  setGrantCourseId(courses[0]?.id || '');
                                }}
                                className="px-2.5 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold"
                              >
                                Grant Course
                              </button>
                              <button
                                onClick={() => studentAction(u.id, '/grant-all-quizzes')}
                                className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold border border-slate-700"
                              >
                                Unlock Quizzes
                              </button>
                              {u.id !== adminUser.id && (
                                <>
                                  <button
                                    onClick={() => studentAction(u.id, u.isActive ? '/ban' : '/unban')}
                                    className={`px-2.5 py-1 rounded text-xs font-semibold border ${
                                      u.isActive
                                        ? 'bg-slate-800 border-slate-700 text-red-400 hover:bg-red-500/20'
                                        : 'bg-slate-800 border-slate-700 text-emerald-400 hover:bg-emerald-500/20'
                                    }`}
                                  >
                                    {u.isActive ? 'Ban' : 'Unban'}
                                  </button>
                                  <button
                                    onClick={() => {
                                      if (confirm(`Permanently delete ${u.name}?`)) {
                                        studentAction(u.id, '', 'DELETE');
                                      }
                                    }}
                                    className="p-1.5 rounded bg-slate-800 hover:bg-red-500/20 text-red-400 border border-slate-700"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                      {students.length === 0 && (
                        <tr>
                          <td colSpan={6} className="px-4 py-8 text-center text-slate-400">
                            No users found.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex justify-end">
                  <button
                    onClick={() => {
                      setEditingGroup(null);
                      setGroupForm({ name: '', description: '', memberIds: [] });
                      setGroupModalOpen(true);
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold"
                  >
                    <Plus className="w-4 h-4" />
                    <span>+ Add Group</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {groups.map((grp) => (
                    <div key={grp.id} className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h3 className="text-base font-bold text-white">{grp.name}</h3>
                          <p className="text-xs text-slate-400">{grp.description || 'No description'}</p>
                        </div>
                        <span className="px-2 py-0.5 rounded bg-slate-800 text-emerald-400 text-xs font-semibold">
                          {grp.members?.length ?? 0} members
                        </span>
                      </div>
                      <div className="flex gap-2 pt-2 border-t border-slate-800">
                        <button
                          onClick={() => {
                            setEditingGroup(grp);
                            setGroupForm({
                              name: grp.name,
                              description: grp.description || '',
                              memberIds: (grp.members || []).map((m: any) => m.userId)
                            });
                            setGroupModalOpen(true);
                          }}
                          className="px-3 py-1.5 rounded bg-slate-800 text-xs font-semibold text-slate-200 border border-slate-700"
                        >
                          Edit / Members
                        </button>
                        <button
                          onClick={async () => {
                            if (!confirm(`Delete group ${grp.name}?`)) return;
                            await fetch(`/api/admin/groups/${grp.id}`, {
                              method: 'DELETE',
                              credentials: 'include'
                            });
                            showToast('success', 'Group deleted.');
                            loadGroups();
                          }}
                          className="px-3 py-1.5 rounded bg-slate-800 text-xs font-semibold text-red-400 border border-slate-700 ml-auto"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  ))}
                  {groups.length === 0 && (
                    <div className="md:col-span-2 bg-slate-900 border border-slate-800 rounded-xl p-8 text-center text-xs text-slate-400">
                      No authorization groups created yet.
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* COURSE ACCESS GRANTS & BKASH REGISTRATIONS */}
        {activeTab === 'access' && (
          <div className="space-y-6">
            {/* Incoming bKash Course Registrations */}
            <div className="space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                <div>
                  <h2 className="text-xl font-bold text-white">Submitted Course Registrations (bKash)</h2>
                  <p className="text-sm text-slate-400">
                    Candidates who submitted bKash course registration proofs. Approving unlocks their course &amp; portal access and prevents duplicate registrations.
                  </p>
                </div>
                <button
                  onClick={() => {
                    loadGrants();
                    loadStats();
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-xs font-semibold text-slate-200 hover:bg-slate-800 w-fit"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Refresh</span>
                </button>
              </div>

              <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-950/60 text-xs uppercase text-slate-400 border-b border-slate-800">
                    <tr>
                      <th className="px-4 py-3">Candidate</th>
                      <th className="px-4 py-3">Course</th>
                      <th className="px-4 py-3">bKash Sender &amp; TrxID</th>
                      <th className="px-4 py-3">College / Roll</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800">
                    {registrations.map((reg) => (
                      <tr key={reg.id} className="hover:bg-slate-800/40">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2.5">
                            {reg.studentPhotoUrl ? (
                              /* eslint-disable-next-line @next/next/no-img-element */
                              <img
                                src={reg.studentPhotoUrl}
                                alt={reg.user?.name || 'Candidate'}
                                className="w-9 h-9 rounded-lg object-cover border border-slate-700 shrink-0"
                              />
                            ) : null}
                            <div>
                              <p className="font-semibold text-white">{reg.user?.name || 'Candidate'}</p>
                              <p className="text-xs text-slate-400">{reg.user?.email}</p>
                              {reg.user?.phone && (
                                <p className="text-[11px] text-emerald-400 font-mono">{reg.user.phone}</p>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <p className="font-medium text-slate-200">{reg.course?.title || 'Course'}</p>
                          <p className="text-xs font-mono text-amber-400">৳{Number(reg.amount || 0).toLocaleString()} BDT · {reg.paymentMethod}</p>
                        </td>
                        <td className="px-4 py-3 text-xs font-mono">
                          <p className="text-white">Sender: {reg.senderNumber || '-'}</p>
                          <p className="text-amber-300">TrxID: {reg.transactionId || '-'}</p>
                          <p className="text-slate-500">{reg.invoiceNumber}</p>
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-300">
                          <p>{reg.collegeOrUniversity || '-'}</p>
                          {reg.studentRoll && <p className="text-slate-500">Roll: {reg.studentRoll}</p>}
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`px-2 py-0.5 rounded text-xs font-semibold ${
                              reg.status === 'PENDING_APPROVAL'
                                ? 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
                                : reg.status === 'COMPLETED'
                                ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                                : 'bg-red-500/15 text-red-400 border border-red-500/30'
                            }`}
                          >
                            {reg.status}
                          </span>
                          <p className="text-[10px] text-slate-500 mt-1">
                            {new Date(reg.createdAt).toLocaleString()}
                          </p>
                        </td>
                        <td className="px-4 py-3 text-right whitespace-nowrap">
                          {reg.status === 'PENDING_APPROVAL' ? (
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                disabled={regActionBusyId === reg.id}
                                onClick={() => handleRegistrationDecision(reg.id, 'approve')}
                                className="px-3 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold disabled:opacity-50"
                              >
                                Approve
                              </button>
                              <button
                                disabled={regActionBusyId === reg.id}
                                onClick={() => handleRegistrationDecision(reg.id, 'reject')}
                                className="px-3 py-1 rounded bg-red-500/15 hover:bg-red-500/25 text-red-300 border border-red-500/30 text-xs font-semibold disabled:opacity-50"
                              >
                                Reject
                              </button>
                            </div>
                          ) : (
                            <span className="text-xs text-slate-500">{reg.adminRemark || 'Processed'}</span>
                          )}
                        </td>
                      </tr>
                    ))}
                    {registrations.length === 0 && (
                      <tr>
                        <td colSpan={6} className="px-4 py-6 text-center text-slate-400 text-xs">
                          No bKash course registrations submitted yet.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pt-2 border-t border-slate-800">
              <div>
                <h2 className="text-xl font-bold text-white">Course Access Grants</h2>
                <p className="text-sm text-slate-400">
                  Add, revoke, or reactivate student enrollments across courses.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {(['ALL', 'ACTIVE', 'SUSPENDED'] as const).map((f) => (
                  <button
                    key={f}
                    onClick={() => setGrantFilter(f)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                      grantFilter === f
                        ? 'bg-emerald-600 text-white'
                        : 'bg-slate-900 border border-slate-800 text-slate-300'
                    }`}
                  >
                    {f}
                  </button>
                ))}
                <button
                  onClick={() => {
                    setNewGrantUserId(students[0]?.id || '');
                    setGrantCourseId(courses[0]?.id || '');
                    setNewGrantOpen(true);
                  }}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>+ Add Grant</span>
                </button>
              </div>
            </div>

            <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-950/60 text-xs uppercase text-slate-400 border-b border-slate-800">
                  <tr>
                    <th className="px-4 py-3">Student</th>
                    <th className="px-4 py-3">Course</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Expiry</th>
                    <th className="px-4 py-3">Granted By / Note</th>
                    <th className="px-4 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800">
                  {filteredGrants.map((g) => (
                    <tr key={g.id} className="hover:bg-slate-800/40">
                      <td className="px-4 py-3">
                        <p className="font-semibold text-white">{g.user?.name}</p>
                        <p className="text-xs text-slate-400">{g.user?.email}</p>
                      </td>
                      <td className="px-4 py-3 font-medium text-slate-200">{g.course?.title}</td>
                      <td className="px-4 py-3">
                        <span
                          className={`px-2 py-0.5 rounded text-xs font-semibold ${
                            g.status === 'ACTIVE'
                              ? 'bg-emerald-500/10 text-emerald-400'
                              : 'bg-red-500/10 text-red-400'
                          }`}
                        >
                          {g.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-400">
                        {g.expiresAt ? new Date(g.expiresAt).toLocaleDateString() : 'Lifetime'}
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-400">
                        <p>{g.grantedBy || 'Admin'}</p>
                        {g.note && <p className="text-slate-500">{g.note}</p>}
                      </td>
                      <td className="px-4 py-3 text-right">
                        {g.status === 'ACTIVE' ? (
                          <button
                            onClick={async () => {
                              await fetch(`/api/admin/course-access/${g.id}/revoke`, {
                                method: 'POST',
                                credentials: 'include'
                              });
                              showToast('success', 'Course access revoked.');
                              loadGrants();
                            }}
                            className="px-3 py-1 rounded bg-red-500/10 hover:bg-red-500/20 text-red-400 text-xs font-semibold border border-red-500/30"
                          >
                            Revoke
                          </button>
                        ) : (
                          <button
                            onClick={async () => {
                              await fetch(`/api/admin/course-access/${g.id}/reactivate`, {
                                method: 'POST',
                                credentials: 'include'
                              });
                              showToast('success', 'Course access reactivated.');
                              loadGrants();
                            }}
                            className="px-3 py-1 rounded bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 text-xs font-semibold border border-emerald-500/30"
                          >
                            Reactivate
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                  {filteredGrants.length === 0 && (
                    <tr>
                      <td colSpan={6} className="px-4 py-8 text-center text-slate-400">
                        No course grants found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* COURSES & LESSONS */}
        {activeTab === 'courses' && (
          <div className="space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <h2 className="text-xl font-bold text-white">Courses &amp; Lessons</h2>
                <p className="text-sm text-slate-400">
                  Featured published courses appear on the Homepage (max 3). Lessons appear inside Student Portal.
                </p>
              </div>
              <div className="flex items-center gap-2">
                {(['courses', 'lessons'] as const).map((sub) => (
                  <button
                    key={sub}
                    onClick={() => setCourseSubTab(sub)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize ${
                      courseSubTab === sub
                        ? 'bg-emerald-600 text-white'
                        : 'bg-slate-900 border border-slate-800 text-slate-300'
                    }`}
                  >
                    {sub}
                  </button>
                ))}
                <button
                  onClick={openCreateCourse}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold"
                >
                  <Plus className="w-4 h-4" />
                  <span>+ Add Course</span>
                </button>
              </div>
            </div>

            {courseSubTab === 'courses' ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {courses.map((c) => (
                  <div
                    key={c.id}
                    className="bg-slate-900 border border-slate-800 rounded-xl p-5 flex flex-col justify-between gap-4"
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-300 text-xs font-semibold">
                          {c.courseType || 'RECORDED'} • {c.status}
                          {c.isFeatured ? ' • Featured' : ''}
                        </span>
                        <span className="text-xs text-slate-400">
                          {c._count?.lessons ?? c.lessons?.length ?? 0} lessons •{' '}
                          {c._count?.enrollments ?? 0} grants
                        </span>
                      </div>
                      <h3 className="text-base font-bold text-white">{c.title}</h3>
                      <p className="text-xs text-slate-400 line-clamp-2">{c.description}</p>
                      <p className="text-xs text-emerald-400 font-semibold">
                        BDT {c.discountPrice}{' '}
                        <span className="line-through text-slate-500">BDT {c.regularPrice}</span>
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-800">
                      <button
                        onClick={() => {
                          setLessonsCourse(c);
                          setLessonForm({
                            id: '',
                            courseId: c.id,
                            title: '',
                            order: String((c.lessons?.length || 0) + 1),
                            videoUrl: '',
                            bunnyVideoId: '',
                            isActive: true
                          });
                        }}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold"
                      >
                        <Video className="w-3.5 h-3.5" />
                        <span>Lessons</span>
                      </button>
                      <button
                        onClick={() => openEditCourse(c)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold border border-slate-700"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>Edit</span>
                      </button>
                      <button
                        onClick={() => handleDeleteCourse(c.id)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-red-500/20 text-red-400 text-xs font-semibold border border-slate-700 ml-auto"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Delete</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <select
                    value={lessonCourseFilter}
                    onChange={(e) => {
                      setLessonCourseFilter(e.target.value);
                    }}
                    className="px-3 py-2 rounded-lg bg-slate-900 border border-slate-800 text-sm text-white"
                  >
                    <option value="">All Courses</option>
                    {courses.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.title}
                      </option>
                    ))}
                  </select>
                  <button
                    onClick={loadAllLessons}
                    className="px-3 py-2 rounded-lg bg-slate-800 text-xs font-semibold text-white border border-slate-700"
                  >
                    Filter Lessons
                  </button>
                </div>

                {/* Add/Edit standalone lesson form */}
                <form
                  onSubmit={handleSaveLesson}
                  className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-3"
                >
                  <p className="text-xs font-bold uppercase text-emerald-400">
                    {lessonForm.id ? 'Edit Lesson' : '+ Add Lesson'}
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                    <select
                      required
                      value={lessonForm.courseId}
                      onChange={(e) => setLessonForm({ ...lessonForm, courseId: e.target.value })}
                      className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-xs text-white"
                    >
                      <option value="">Select Course...</option>
                      {courses.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.title}
                        </option>
                      ))}
                    </select>
                    <input
                      required
                      placeholder="Lesson Title"
                      value={lessonForm.title}
                      onChange={(e) => setLessonForm({ ...lessonForm, title: e.target.value })}
                      className="sm:col-span-2 px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-xs text-white"
                    />
                    <input
                      type="number"
                      placeholder="Order"
                      value={lessonForm.order}
                      onChange={(e) => setLessonForm({ ...lessonForm, order: e.target.value })}
                      className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-xs text-white"
                    />
                    <input
                      placeholder="Video URL"
                      value={lessonForm.videoUrl}
                      onChange={(e) => setLessonForm({ ...lessonForm, videoUrl: e.target.value })}
                      className="sm:col-span-2 px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-xs text-white"
                    />
                    <input
                      placeholder="Bunny Video ID (optional)"
                      value={lessonForm.bunnyVideoId}
                      onChange={(e) => setLessonForm({ ...lessonForm, bunnyVideoId: e.target.value })}
                      className="sm:col-span-2 px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-xs text-white"
                    />
                  </div>
                  <div className="flex items-center justify-between">
                    <label className="flex items-center gap-2 text-xs text-slate-300">
                      <input
                        type="checkbox"
                        checked={lessonForm.isActive}
                        onChange={(e) => setLessonForm({ ...lessonForm, isActive: e.target.checked })}
                      />
                      <span>Active</span>
                    </label>
                    <button
                      type="submit"
                      className="px-4 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold"
                    >
                      {lessonForm.id ? 'Update Lesson' : 'Add Lesson'}
                    </button>
                  </div>
                </form>

                <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-slate-950/60 text-xs uppercase text-slate-400 border-b border-slate-800">
                      <tr>
                        <th className="px-4 py-3">Order</th>
                        <th className="px-4 py-3">Lesson Title</th>
                        <th className="px-4 py-3">Course</th>
                        <th className="px-4 py-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800">
                      {allLessons.map((ls) => (
                        <tr key={ls.id}>
                          <td className="px-4 py-3 text-xs font-mono text-slate-400">#{ls.order}</td>
                          <td className="px-4 py-3 font-medium text-white">{ls.title}</td>
                          <td className="px-4 py-3 text-xs text-slate-300">{ls.course?.title}</td>
                          <td className="px-4 py-3 text-right">
                            <button
                              onClick={() =>
                                setLessonForm({
                                  id: ls.id,
                                  courseId: ls.courseId,
                                  title: ls.title,
                                  order: String(ls.order),
                                  videoUrl: ls.videoUrl || '',
                                  bunnyVideoId: ls.bunnyVideoId || '',
                                  isActive: Boolean(ls.isActive)
                                })
                              }
                              className="p-1.5 rounded bg-slate-800 text-slate-300 mr-1.5"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => handleDeleteLesson(ls.id)}
                              className="p-1.5 rounded bg-slate-800 text-red-400"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}

        {/* QUIZZES & QUESTIONS */}
        {activeTab === 'quizzes' && (
          <div className="space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <h2 className="text-xl font-bold text-white">10 Question Banks, Questions &amp; Attempts</h2>
                <p className="text-sm text-slate-400">
                  Manage IQ Practice Tests 1–10, question pool, student whitelist, and attempts.
                </p>
              </div>
              <div className="flex items-center gap-2">
                {(['banks', 'questions', 'attempts'] as const).map((sub) => (
                  <button
                    key={sub}
                    onClick={() => setQuizSubTab(sub)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize ${
                      quizSubTab === sub
                        ? 'bg-emerald-600 text-white'
                        : 'bg-slate-900 border border-slate-800 text-slate-300'
                    }`}
                  >
                    {sub === 'banks' ? '10 Question Banks' : sub === 'questions' ? `Questions (${qTotal})` : 'Quiz Attempts'}
                  </button>
                ))}
              </div>
            </div>

            {quizSubTab === 'banks' && (
              <div className="space-y-4">
                <div className="flex justify-end">
                  <button
                    onClick={() => {
                      setEditingQuiz(null);
                      setQuizForm({
                        name: '',
                        description: '',
                        quizType: 'IQ',
                        durationMinutes: '30',
                        order: String(quizzes.length + 1),
                        isFree: false,
                        isRestricted: false,
                        isActive: true
                      });
                      setQuizModalOpen(true);
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold"
                  >
                    <Plus className="w-4 h-4" />
                    <span>+ Add Quiz Bank</span>
                  </button>
                </div>

                <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-slate-950/60 text-xs uppercase text-slate-400 border-b border-slate-800">
                      <tr>
                        <th className="px-4 py-3">Order</th>
                        <th className="px-4 py-3">Quiz Title</th>
                        <th className="px-4 py-3">Type / Time</th>
                        <th className="px-4 py-3">Questions</th>
                        <th className="px-4 py-3">Access</th>
                        <th className="px-4 py-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800">
                      {quizzes.map((qz) => (
                        <tr key={qz.id} className="hover:bg-slate-800/40">
                          <td className="px-4 py-3 text-xs font-mono text-slate-400">#{qz.order}</td>
                          <td className="px-4 py-3">
                            <p className="font-semibold text-white">{qz.name}</p>
                            <p className="text-xs text-slate-400">{qz._count?.attempts ?? 0} attempts</p>
                          </td>
                          <td className="px-4 py-3 text-xs text-slate-300">
                            {qz.quizType} • {qz.durationMinutes} min
                          </td>
                          <td className="px-4 py-3 font-semibold text-emerald-400">
                            {qz._count?.questions ?? 0}
                          </td>
                          <td className="px-4 py-3 text-xs">
                            <div className="flex flex-wrap gap-1">
                              <span
                                className={`px-2 py-0.5 rounded font-semibold ${
                                  qz.isActive
                                    ? 'bg-emerald-500/10 text-emerald-400'
                                    : 'bg-slate-800 text-slate-400'
                                }`}
                              >
                                {qz.isActive ? 'Active' : 'Inactive'}
                              </span>
                              {qz.isFree && (
                                <span className="px-2 py-0.5 rounded bg-amber-500/10 text-amber-400 font-semibold">
                                  Free
                                </span>
                              )}
                              {qz.isRestricted && (
                                <span className="px-2 py-0.5 rounded bg-red-500/10 text-red-400 font-semibold">
                                  Restricted ({qz._count?.allowedStudents ?? 0})
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                onClick={() => {
                                  setQCategoryId(qz.id);
                                  setQPage(1);
                                  setQuizSubTab('questions');
                                }}
                                className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 border border-slate-700"
                              >
                                Questions
                              </button>
                              <button
                                onClick={() => setAllowedModalQuiz(qz)}
                                className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-amber-400 border border-slate-700"
                              >
                                Whitelist
                              </button>
                              <button
                                onClick={() => {
                                  setEditingQuiz(qz);
                                  setQuizForm({
                                    name: qz.name,
                                    description: qz.description || '',
                                    quizType: qz.quizType || 'IQ',
                                    durationMinutes: String(qz.durationMinutes ?? 30),
                                    order: String(qz.order ?? 0),
                                    isFree: Boolean(qz.isFree),
                                    isRestricted: Boolean(qz.isRestricted),
                                    isActive: Boolean(qz.isActive)
                                  });
                                  setQuizModalOpen(true);
                                }}
                                className="p-1.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => handleDeleteQuiz(qz.id)}
                                className="p-1.5 rounded bg-slate-800 hover:bg-red-500/20 text-red-400 border border-slate-700"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {quizSubTab === 'questions' && (
              <div className="space-y-4">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      value={qCategoryId}
                      onChange={(e) => {
                        setQCategoryId(e.target.value);
                        setQPage(1);
                      }}
                      className="px-3 py-2 rounded-lg bg-slate-900 border border-slate-800 text-sm text-white"
                    >
                      <option value="">All Question Banks</option>
                      {quizzes.map((qz) => (
                        <option key={qz.id} value={qz.id}>
                          {qz.name} ({qz._count?.questions ?? 0})
                        </option>
                      ))}
                    </select>
                    <input
                      value={qSearch}
                      onChange={(e) => {
                        setQSearch(e.target.value);
                        setQPage(1);
                      }}
                      placeholder="Search question text..."
                      className="px-3 py-2 rounded-lg bg-slate-900 border border-slate-800 text-sm text-white placeholder-slate-500"
                    />
                  </div>

                  <div className="flex items-center gap-2">
                    <Link
                      href="/admin/questions"
                      className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold border border-slate-700"
                    >
                      Bulk Import Tool
                    </Link>
                    <button
                      onClick={openCreateQuestion}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold"
                    >
                      <Plus className="w-4 h-4" />
                      <span>+ Add Question</span>
                    </button>
                  </div>
                </div>

                <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-slate-950/60 text-xs uppercase text-slate-400 border-b border-slate-800">
                      <tr>
                        <th className="px-4 py-3">Question</th>
                        <th className="px-4 py-3">Bank</th>
                        <th className="px-4 py-3">Answer</th>
                        <th className="px-4 py-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800">
                      {questions.map((q) => (
                        <tr key={q.id} className="hover:bg-slate-800/40">
                          <td className="px-4 py-3 max-w-md">
                            <p className="text-slate-100 font-medium line-clamp-2">{q.questionText}</p>
                            <p className="text-[11px] text-slate-500 mt-0.5">
                              {q.iqSection} • {q.difficulty}
                            </p>
                          </td>
                          <td className="px-4 py-3 text-xs text-slate-300">
                            {q.category?.name || '—'}
                          </td>
                          <td className="px-4 py-3">
                            <span className="px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 text-xs font-bold">
                              {q.correctAnswer}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                onClick={() => openEditQuestion(q)}
                                className="p-1.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => handleDeleteQuestion(q.id)}
                                className="p-1.5 rounded bg-slate-800 hover:bg-red-500/20 text-red-400 border border-slate-700"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {qTotalPages > 1 && (
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span>
                      Page {qPage} of {qTotalPages} ({qTotal} total questions)
                    </span>
                    <div className="flex gap-2">
                      <button
                        disabled={qPage <= 1}
                        onClick={() => setQPage((p) => Math.max(1, p - 1))}
                        className="px-3 py-1.5 rounded bg-slate-900 border border-slate-800 disabled:opacity-40"
                      >
                        Previous
                      </button>
                      <button
                        disabled={qPage >= qTotalPages}
                        onClick={() => setQPage((p) => Math.min(qTotalPages, p + 1))}
                        className="px-3 py-1.5 rounded bg-slate-900 border border-slate-800 disabled:opacity-40"
                      >
                        Next
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {quizSubTab === 'attempts' && (
              <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-950/60 text-xs uppercase text-slate-400 border-b border-slate-800">
                    <tr>
                      <th className="px-4 py-3">Student</th>
                      <th className="px-4 py-3">Question Bank</th>
                      <th className="px-4 py-3">Score</th>
                      <th className="px-4 py-3">Submitted At</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800">
                    {attempts.map((a) => (
                      <tr key={a.id} className="hover:bg-slate-800/40">
                        <td className="px-4 py-3">
                          <p className="font-semibold text-white">{a.user?.name || 'Guest'}</p>
                          <p className="text-xs text-slate-400">{a.user?.email || 'Guest session'}</p>
                        </td>
                        <td className="px-4 py-3 text-slate-200">{a.category?.name || '—'}</td>
                        <td className="px-4 py-3">
                          <span className="font-semibold text-emerald-400">
                            {a.correctCount}/{a.totalQuestions} (
                            {a.totalQuestions > 0 ? Math.round((a.correctCount / a.totalQuestions) * 100) : 0}%)
                          </span>
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-400">
                          {a.completedAt ? new Date(a.completedAt).toLocaleString() : '—'}
                        </td>
                      </tr>
                    ))}
                    {attempts.length === 0 && (
                      <tr>
                        <td colSpan={4} className="px-4 py-8 text-center text-slate-400">
                          No submitted attempts yet.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* DOUBTS */}
        {activeTab === 'doubts' && (
          <div className="space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <h2 className="text-xl font-bold text-white">Question Doubts</h2>
                <p className="text-sm text-slate-400">
                  Reply to student doubts — replying resolves the doubt and notifies the student.
                </p>
              </div>
              <div className="flex gap-2">
                {(['OPEN', 'RESOLVED', 'ALL'] as const).map((f) => (
                  <button
                    key={f}
                    onClick={() => setDoubtFilter(f)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                      doubtFilter === f
                        ? 'bg-emerald-600 text-white'
                        : 'bg-slate-900 border border-slate-800 text-slate-300'
                    }`}
                  >
                    {f}
                  </button>
                ))}
              </div>
            </div>

            {doubts.length === 0 ? (
              <div className="bg-slate-900 border border-slate-800 rounded-xl p-8 text-center text-sm text-slate-400">
                No doubts in this filter.
              </div>
            ) : (
              <div className="space-y-4">
                {doubts.map((d) => (
                  <div
                    key={d.id}
                    className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="text-sm font-bold text-white">
                          {d.user?.name}{' '}
                          <span className="text-xs font-normal text-slate-400">({d.user?.email})</span>
                        </p>
                        <p className="text-xs text-slate-400">
                          {d.question?.category?.name || d.category || 'General ISSB'} •{' '}
                          {new Date(d.createdAt).toLocaleString()}
                        </p>
                      </div>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                          d.isResolved
                            ? 'bg-emerald-500/10 text-emerald-400'
                            : 'bg-amber-500/10 text-amber-400'
                        }`}
                      >
                        {d.isResolved ? 'Resolved' : 'Open'}
                      </span>
                    </div>

                    {d.question ? (
                      <div className="p-3 rounded-lg bg-slate-950 border border-slate-800 text-sm text-slate-300">
                        <p className="font-medium text-white mb-1">{d.question.questionText}</p>
                        <p className="text-xs text-emerald-400">
                          Correct Answer: {d.question.correctAnswer}
                        </p>
                      </div>
                    ) : (
                      <div className="p-3 rounded-lg bg-slate-950 border border-slate-800 text-sm text-slate-300">
                        <p className="text-xs uppercase font-mono text-gold-400 mb-0.5">
                          {d.category || 'GENERAL'} TOPIC
                        </p>
                        <p className="font-medium text-white">{d.subject || 'Candidate General Inquiry'}</p>
                      </div>
                    )}

                    <div className="p-3 rounded-lg bg-slate-800/50 border border-slate-700">
                      <p className="text-xs font-semibold text-slate-400 uppercase">Student Doubt</p>
                      <p className="text-sm text-white mt-1">{d.message}</p>
                    </div>

                    {d.adminReply ? (
                      <div className="p-3 rounded-lg bg-emerald-500/5 border border-emerald-500/20">
                        <p className="text-xs font-semibold text-emerald-400 uppercase">
                          Replied by {d.repliedBy || 'Admin'}
                        </p>
                        <p className="text-sm text-slate-200 mt-1">{d.adminReply}</p>
                      </div>
                    ) : (
                      <div className="space-y-2 pt-1">
                        <textarea
                          rows={2}
                          value={replyTexts[d.id] || ''}
                          onChange={(e) =>
                            setReplyTexts((prev) => ({ ...prev, [d.id]: e.target.value }))
                          }
                          placeholder="Write explanation or reply..."
                          className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                        />
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => handleReplyDoubt(d.id)}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold"
                          >
                            <Send className="w-3.5 h-3.5" />
                            <span>Send Reply &amp; Notify</span>
                          </button>
                          {!d.isResolved && (
                            <button
                              onClick={() => handleResolveDoubt(d.id)}
                              className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold border border-slate-700"
                            >
                              Mark Resolved
                            </button>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* BRANCHES & PAST PAPERS */}
        {activeTab === 'papers' && (
          <div className="space-y-6">
            <div>
              <h2 className="text-xl font-bold text-white">Branches &amp; Past Papers</h2>
              <p className="text-sm text-slate-400">
                Manage defense branches (Army, Navy, Air Force) and PDF past papers shown on Homepage &amp; Student Dashboard.
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Branches */}
              <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4">
                <h3 className="text-sm font-bold text-white">Branches</h3>
                <form onSubmit={handleSaveBranch} className="space-y-2">
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      required
                      placeholder="Branch Name (e.g. Army)"
                      value={branchForm.name}
                      onChange={(e) => setBranchForm({ ...branchForm, name: e.target.value })}
                      className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-xs text-white"
                    />
                    <input
                      placeholder="Bangla Name (optional)"
                      value={branchForm.nameBn}
                      onChange={(e) => setBranchForm({ ...branchForm, nameBn: e.target.value })}
                      className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-xs text-white"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      placeholder="Slug (auto if blank)"
                      value={branchForm.slug}
                      onChange={(e) => setBranchForm({ ...branchForm, slug: e.target.value })}
                      className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-xs text-white"
                    />
                    <input
                      type="number"
                      placeholder="Order"
                      value={branchForm.order}
                      onChange={(e) => setBranchForm({ ...branchForm, order: e.target.value })}
                      className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-xs text-white"
                    />
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="submit"
                      className="px-3.5 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold"
                    >
                      {branchForm.id ? 'Update Branch' : '+ Add Branch'}
                    </button>
                    {branchForm.id && (
                      <button
                        type="button"
                        onClick={() => setBranchForm({ id: '', name: '', nameBn: '', slug: '', order: '0' })}
                        className="px-3 py-1.5 rounded-lg bg-slate-800 text-slate-300 text-xs"
                      >
                        Cancel
                      </button>
                    )}
                  </div>
                </form>

                <div className="divide-y divide-slate-800">
                  {branches.map((b) => (
                    <div key={b.id} className="py-2.5 flex items-center justify-between gap-2 text-xs">
                      <div>
                        <p className="font-bold text-white">
                          {b.name} {b.nameBn ? `(${b.nameBn})` : ''}
                        </p>
                        <p className="text-slate-400">
                          /{b.slug} • {b._count?.papers ?? 0} papers
                        </p>
                      </div>
                      <div className="flex gap-1.5">
                        <button
                          onClick={() =>
                            setBranchForm({
                              id: b.id,
                              name: b.name,
                              nameBn: b.nameBn || '',
                              slug: b.slug,
                              order: String(b.order ?? 0)
                            })
                          }
                          className="p-1.5 rounded bg-slate-800 text-slate-300"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={async () => {
                            if (!confirm(`Delete branch ${b.name}?`)) return;
                            await fetch(`/api/admin/branches/${b.id}`, {
                              method: 'DELETE',
                              credentials: 'include'
                            });
                            loadCmsAll();
                          }}
                          className="p-1.5 rounded bg-slate-800 text-red-400"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Past Papers */}
              <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4">
                <h3 className="text-sm font-bold text-white">Past Papers (PDFs)</h3>
                <form onSubmit={handleSavePaper} className="space-y-2">
                  <div className="grid grid-cols-2 gap-2">
                    <select
                      required
                      value={paperForm.branchId}
                      onChange={(e) => setPaperForm({ ...paperForm, branchId: e.target.value })}
                      className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-xs text-white"
                    >
                      <option value="">Select Branch...</option>
                      {branches.map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.name}
                        </option>
                      ))}
                    </select>
                    <input
                      required
                      type="number"
                      placeholder="Year (e.g. 2025)"
                      value={paperForm.year}
                      onChange={(e) => setPaperForm({ ...paperForm, year: e.target.value })}
                      className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-xs text-white"
                    />
                  </div>
                  <input
                    required
                    placeholder="Paper Title (e.g. 97 BMA Long Course)"
                    value={paperForm.title}
                    onChange={(e) => setPaperForm({ ...paperForm, title: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-xs text-white"
                  />
                  <input
                    required
                    placeholder="PDF URL (https://...)"
                    value={paperForm.pdfUrl}
                    onChange={(e) => setPaperForm({ ...paperForm, pdfUrl: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-xs text-white"
                  />
                  <div className="flex gap-2">
                    <button
                      type="submit"
                      className="px-3.5 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold"
                    >
                      {paperForm.id ? 'Update Paper' : '+ Add Past Paper'}
                    </button>
                    {paperForm.id && (
                      <button
                        type="button"
                        onClick={() =>
                          setPaperForm({
                            id: '',
                            branchId: branches[0]?.id || '',
                            title: '',
                            year: String(new Date().getFullYear()),
                            pdfUrl: '',
                            order: '0'
                          })
                        }
                        className="px-3 py-1.5 rounded-lg bg-slate-800 text-slate-300 text-xs"
                      >
                        Cancel
                      </button>
                    )}
                  </div>
                </form>

                <div className="divide-y divide-slate-800 max-h-72 overflow-y-auto">
                  {pastPapers.map((p) => (
                    <div key={p.id} className="py-2.5 flex items-center justify-between gap-2 text-xs">
                      <div className="min-w-0">
                        <p className="font-bold text-white truncate">{p.title}</p>
                        <p className="text-slate-400">
                          {p.branch?.name} • {p.year}
                        </p>
                      </div>
                      <div className="flex gap-1.5 shrink-0">
                        <button
                          onClick={() =>
                            setPaperForm({
                              id: p.id,
                              branchId: p.branchId,
                              title: p.title,
                              year: String(p.year),
                              pdfUrl: p.pdfUrl,
                              order: String(p.order ?? 0)
                            })
                          }
                          className="p-1.5 rounded bg-slate-800 text-slate-300"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={async () => {
                            await fetch(`/api/admin/past-papers/${p.id}`, {
                              method: 'DELETE',
                              credentials: 'include'
                            });
                            loadCmsAll();
                          }}
                          className="p-1.5 rounded bg-slate-800 text-red-400"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* FEATURES, FAQS & TESTIMONIALS */}
        {activeTab === 'content' && (
          <div className="space-y-6">
            <div>
              <h2 className="text-xl font-bold text-white">Features, FAQs &amp; Testimonials</h2>
              <p className="text-sm text-slate-400">
                Everything saved here reflects live on the public Homepage.
              </p>
            </div>

            {/* Features */}
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4">
              <h3 className="text-sm font-bold text-white">Why Bravo Academy (Features)</h3>
              <form onSubmit={handleSaveFeature} className="grid grid-cols-1 md:grid-cols-4 gap-2">
                <input
                  placeholder="Icon (e.g. ★)"
                  value={featureForm.icon}
                  onChange={(e) => setFeatureForm({ ...featureForm, icon: e.target.value })}
                  className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-xs text-white"
                />
                <input
                  required
                  placeholder="Feature Title"
                  value={featureForm.title}
                  onChange={(e) => setFeatureForm({ ...featureForm, title: e.target.value })}
                  className="md:col-span-2 px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-xs text-white"
                />
                <input
                  type="number"
                  placeholder="Order"
                  value={featureForm.order}
                  onChange={(e) => setFeatureForm({ ...featureForm, order: e.target.value })}
                  className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-xs text-white"
                />
                <textarea
                  required
                  rows={2}
                  placeholder="Description"
                  value={featureForm.description}
                  onChange={(e) => setFeatureForm({ ...featureForm, description: e.target.value })}
                  className="md:col-span-3 px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-xs text-white"
                />
                <div className="flex flex-col justify-between gap-2">
                  <label className="flex items-center gap-2 text-xs text-slate-300">
                    <input
                      type="checkbox"
                      checked={featureForm.isActive}
                      onChange={(e) => setFeatureForm({ ...featureForm, isActive: e.target.checked })}
                    />
                    <span>Active on Homepage</span>
                  </label>
                  <button
                    type="submit"
                    className="px-3.5 py-2 rounded-lg bg-emerald-600 text-white text-xs font-semibold"
                  >
                    {featureForm.id ? 'Update Feature' : '+ Add Feature'}
                  </button>
                </div>
              </form>

              <div className="divide-y divide-slate-800">
                {features.map((f) => (
                  <div key={f.id} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                    <div>
                      <p className="font-bold text-white">
                        {f.icon} {f.title} {!f.isActive && <span className="text-slate-500">(Hidden)</span>}
                      </p>
                      <p className="text-slate-400">{f.description}</p>
                    </div>
                    <div className="flex gap-1.5">
                      <button
                        onClick={() =>
                          setFeatureForm({
                            id: f.id,
                            icon: f.icon,
                            title: f.title,
                            description: f.description,
                            order: String(f.order ?? 0),
                            isActive: Boolean(f.isActive)
                          })
                        }
                        className="p-1.5 rounded bg-slate-800 text-slate-300"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={async () => {
                          await fetch(`/api/admin/features/${f.id}`, {
                            method: 'DELETE',
                            credentials: 'include'
                          });
                          loadCmsAll();
                        }}
                        className="p-1.5 rounded bg-slate-800 text-red-400"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Testimonials */}
              <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4">
                <h3 className="text-sm font-bold text-white">Successful Candidates / Testimonials</h3>
                <form onSubmit={handleSaveTestimonial} className="space-y-2">
                  <input
                    required
                    placeholder="Candidate Name"
                    value={testimonialForm.candidateName}
                    onChange={(e) =>
                      setTestimonialForm({ ...testimonialForm, candidateName: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-xs text-white"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      placeholder="Force Selected"
                      value={testimonialForm.forceSelected}
                      onChange={(e) =>
                        setTestimonialForm({ ...testimonialForm, forceSelected: e.target.value })
                      }
                      className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-xs text-white"
                    />
                    <input
                      placeholder="Course / Batch"
                      value={testimonialForm.cadetCourse}
                      onChange={(e) =>
                        setTestimonialForm({ ...testimonialForm, cadetCourse: e.target.value })
                      }
                      className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-xs text-white"
                    />
                  </div>
                  <textarea
                    required
                    rows={2}
                    placeholder="Review text"
                    value={testimonialForm.reviewText}
                    onChange={(e) =>
                      setTestimonialForm({ ...testimonialForm, reviewText: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-xs text-white"
                  />
                  <div className="flex items-center justify-between">
                    <label className="flex items-center gap-2 text-xs text-slate-300">
                      <input
                        type="checkbox"
                        checked={testimonialForm.isFeatured}
                        onChange={(e) =>
                          setTestimonialForm({ ...testimonialForm, isFeatured: e.target.checked })
                        }
                      />
                      <span>Featured on Homepage</span>
                    </label>
                    <button
                      type="submit"
                      className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold"
                    >
                      {testimonialForm.id ? 'Update' : '+ Add Testimonial'}
                    </button>
                  </div>
                </form>

                <div className="divide-y divide-slate-800">
                  {testimonials.map((t) => (
                    <div key={t.id} className="py-2.5 flex items-start justify-between gap-2">
                      <div>
                        <p className="text-xs font-bold text-white">
                          {t.candidateName} • {t.forceSelected}
                        </p>
                        <p className="text-xs text-slate-400">{t.reviewText}</p>
                      </div>
                      <div className="flex gap-1">
                        <button
                          onClick={() =>
                            setTestimonialForm({
                              id: t.id,
                              candidateName: t.candidateName,
                              forceSelected: t.forceSelected,
                              cadetCourse: t.cadetCourse,
                              reviewText: t.reviewText,
                              isFeatured: Boolean(t.isFeatured),
                              isActive: Boolean(t.isActive)
                            })
                          }
                          className="text-slate-300 p-1"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={async () => {
                            await fetch(`/api/admin/testimonials/${t.id}`, {
                              method: 'DELETE',
                              credentials: 'include'
                            });
                            loadCmsAll();
                          }}
                          className="text-red-400 p-1"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* FAQs */}
              <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4">
                <h3 className="text-sm font-bold text-white">FAQs</h3>
                <form onSubmit={handleSaveFaq} className="space-y-2">
                  <input
                    required
                    placeholder="Question"
                    value={faqForm.question}
                    onChange={(e) => setFaqForm({ ...faqForm, question: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-xs text-white"
                  />
                  <textarea
                    required
                    rows={2}
                    placeholder="Answer"
                    value={faqForm.answer}
                    onChange={(e) => setFaqForm({ ...faqForm, answer: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-xs text-white"
                  />
                  <div className="flex justify-between items-center">
                    <label className="flex items-center gap-2 text-xs text-slate-300">
                      <input
                        type="checkbox"
                        checked={faqForm.isActive}
                        onChange={(e) => setFaqForm({ ...faqForm, isActive: e.target.checked })}
                      />
                      <span>Active</span>
                    </label>
                    <button
                      type="submit"
                      className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold"
                    >
                      {faqForm.id ? 'Update' : '+ Add FAQ'}
                    </button>
                  </div>
                </form>

                <div className="divide-y divide-slate-800">
                  {faqs.map((f) => (
                    <div key={f.id} className="py-2.5 flex items-start justify-between gap-2">
                      <div>
                        <p className="text-xs font-bold text-white">{f.question}</p>
                        <p className="text-xs text-slate-400">{f.answer}</p>
                      </div>
                      <div className="flex gap-1">
                        <button
                          onClick={() =>
                            setFaqForm({
                              id: f.id,
                              question: f.question,
                              answer: f.answer,
                              orderIndex: String(f.orderIndex ?? 0),
                              isActive: f.isActive !== false
                            })
                          }
                          className="text-slate-300 p-1"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={async () => {
                            await fetch(`/api/admin/faqs/${f.id}`, {
                              method: 'DELETE',
                              credentials: 'include'
                            });
                            loadCmsAll();
                          }}
                          className="text-red-400 p-1"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* SITE SETTINGS */}
        {activeTab === 'settings' && (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const res = await fetch('/api/admin/cms', {
                method: 'PUT',
                credentials: 'include',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(settingsForm)
              });
              const data = await res.json();
              if (data.success) showToast('success', 'Site Settings saved and live on Homepage & Student Portal.');
            }}
            className="space-y-6"
          >
            <div>
              <h2 className="text-xl font-bold text-white">Site Settings</h2>
              <p className="text-sm text-slate-400">
                Controls Homepage hero, countdown timer, WhatsApp groups (public &amp; members-only), and Founder profile.
              </p>
            </div>

            <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4">
              <h3 className="text-sm font-bold text-emerald-400 uppercase">Branding &amp; Hero</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs text-slate-400">Site Name</label>
                  <input
                    value={settingsForm.siteName}
                    onChange={(e) => setSettingsForm({ ...settingsForm, siteName: e.target.value })}
                    className="w-full mt-1 px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="text-xs text-slate-400">Motto / Hero Top Badge</label>
                  <input
                    value={settingsForm.motto}
                    onChange={(e) => setSettingsForm({ ...settingsForm, motto: e.target.value })}
                    className="w-full mt-1 px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-sm text-white"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="text-xs text-slate-400">Hero Headline</label>
                  <input
                    value={settingsForm.heroTitle}
                    onChange={(e) => setSettingsForm({ ...settingsForm, heroTitle: e.target.value })}
                    className="w-full mt-1 px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-sm text-white"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="text-xs text-slate-400">Hero Subtext</label>
                  <textarea
                    rows={2}
                    value={settingsForm.heroSubtitle}
                    onChange={(e) => setSettingsForm({ ...settingsForm, heroSubtitle: e.target.value })}
                    className="w-full mt-1 px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-sm text-white"
                  />
                </div>
              </div>
            </div>

            <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4">
              <h3 className="text-sm font-bold text-emerald-400 uppercase">Exam Countdown</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs text-slate-400">Countdown Title (leave empty to hide)</label>
                  <input
                    placeholder="e.g. 98 BMA Long Course Exam In"
                    value={settingsForm.countdownTitle}
                    onChange={(e) => setSettingsForm({ ...settingsForm, countdownTitle: e.target.value })}
                    className="w-full mt-1 px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="text-xs text-slate-400">Target Date &amp; Time</label>
                  <input
                    type="datetime-local"
                    value={settingsForm.countdownTarget}
                    onChange={(e) => setSettingsForm({ ...settingsForm, countdownTarget: e.target.value })}
                    className="w-full mt-1 px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-sm text-white"
                  />
                </div>
              </div>
            </div>

            <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4">
              <h3 className="text-sm font-bold text-emerald-400 uppercase">Contact &amp; Community Groups</h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="text-xs text-slate-400">WhatsApp Number (8801...)</label>
                  <input
                    value={settingsForm.whatsappNumber}
                    onChange={(e) => setSettingsForm({ ...settingsForm, whatsappNumber: e.target.value })}
                    className="w-full mt-1 px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="text-xs text-slate-400">Facebook Link</label>
                  <input
                    value={settingsForm.facebookLink}
                    onChange={(e) => setSettingsForm({ ...settingsForm, facebookLink: e.target.value })}
                    className="w-full mt-1 px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="text-xs text-slate-400">YouTube Link</label>
                  <input
                    value={settingsForm.youtubeLink}
                    onChange={(e) => setSettingsForm({ ...settingsForm, youtubeLink: e.target.value })}
                    className="w-full mt-1 px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-sm text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-slate-800">
                <div className="space-y-2">
                  <label className="text-xs font-semibold text-slate-300">WhatsApp Group 1</label>
                  <input
                    placeholder="Group Name"
                    value={settingsForm.whatsappGroup1Name}
                    onChange={(e) => setSettingsForm({ ...settingsForm, whatsappGroup1Name: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-xs text-white"
                  />
                  <input
                    placeholder="https://chat.whatsapp.com/..."
                    value={settingsForm.whatsappGroup1Link}
                    onChange={(e) => setSettingsForm({ ...settingsForm, whatsappGroup1Link: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-xs text-white"
                  />
                  <label className="flex items-center gap-2 text-xs text-slate-300">
                    <input
                      type="checkbox"
                      checked={settingsForm.whatsappGroup1MembersOnly}
                      onChange={(e) =>
                        setSettingsForm({ ...settingsForm, whatsappGroup1MembersOnly: e.target.checked })
                      }
                    />
                    <span>Members only (Enrolled students &amp; Admin)</span>
                  </label>
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-semibold text-slate-300">WhatsApp Group 2</label>
                  <input
                    placeholder="Group Name"
                    value={settingsForm.whatsappGroup2Name}
                    onChange={(e) => setSettingsForm({ ...settingsForm, whatsappGroup2Name: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-xs text-white"
                  />
                  <input
                    placeholder="https://chat.whatsapp.com/..."
                    value={settingsForm.whatsappGroup2Link}
                    onChange={(e) => setSettingsForm({ ...settingsForm, whatsappGroup2Link: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-xs text-white"
                  />
                  <label className="flex items-center gap-2 text-xs text-slate-300">
                    <input
                      type="checkbox"
                      checked={settingsForm.whatsappGroup2MembersOnly}
                      onChange={(e) =>
                        setSettingsForm({ ...settingsForm, whatsappGroup2MembersOnly: e.target.checked })
                      }
                    />
                    <span>Members only (Enrolled students &amp; Admin)</span>
                  </label>
                </div>
              </div>
            </div>

            <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4">
              <h3 className="text-sm font-bold text-emerald-400 uppercase">Founder / Main Instructor</h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="text-xs text-slate-400">Founder Name</label>
                  <input
                    value={settingsForm.founderName}
                    onChange={(e) => setSettingsForm({ ...settingsForm, founderName: e.target.value })}
                    className="w-full mt-1 px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="text-xs text-slate-400">Title / Role</label>
                  <input
                    value={settingsForm.founderTitle}
                    onChange={(e) => setSettingsForm({ ...settingsForm, founderTitle: e.target.value })}
                    className="w-full mt-1 px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="text-xs text-slate-400">Photo URL</label>
                  <input
                    value={settingsForm.founderPhoto}
                    onChange={(e) => setSettingsForm({ ...settingsForm, founderPhoto: e.target.value })}
                    className="w-full mt-1 px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-sm text-white"
                  />
                </div>
                <div className="md:col-span-3">
                  <label className="text-xs text-slate-400">Short Bio</label>
                  <textarea
                    rows={2}
                    value={settingsForm.founderBio}
                    onChange={(e) => setSettingsForm({ ...settingsForm, founderBio: e.target.value })}
                    className="w-full mt-1 px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-sm text-white"
                  />
                </div>
              </div>
            </div>

            <button
              type="submit"
              className="px-5 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold"
            >
              Save All Site Settings
            </button>
          </form>
        )}

        {/* SECURITY DEVICES & ALERTS */}
        {activeTab === 'security' && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <h2 className="text-xl font-bold text-white">Course Security: Devices &amp; Alerts</h2>
                <p className="text-sm text-slate-400">
                  Enforce the 2-device limit on course lessons and manage registered student devices.
                </p>
              </div>
              <button
                onClick={() => {
                  setDeviceForm({
                    userId: students[0]?.id || '',
                    deviceId: '',
                    lastIp: '',
                    userAgent: '',
                    isBlocked: false
                  });
                  setAddDeviceOpen(true);
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold"
              >
                <Plus className="w-4 h-4" />
                <span>+ Add Device</span>
              </button>
            </div>

            <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
              <div className="px-5 py-3.5 border-b border-slate-800 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-500" />
                <h3 className="text-sm font-bold text-white">Security Alerts</h3>
              </div>
              <div className="divide-y divide-slate-800">
                {alerts.map((al) => (
                  <div
                    key={al.id}
                    className="p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <p className="text-sm font-semibold text-white">
                        {al.alertType || 'Alert'} •{' '}
                        <span className="text-xs font-normal text-slate-400">
                          {al.user?.name} ({al.user?.email})
                        </span>
                      </p>
                      <p className="text-xs text-slate-400">{al.detail || 'No detail logged.'}</p>
                      <p className="text-[11px] text-slate-500">
                        {new Date(al.createdAt).toLocaleString()}
                      </p>
                    </div>
                    {al.isResolved ? (
                      <span className="px-2.5 py-1 rounded bg-emerald-500/10 text-emerald-400 text-xs font-semibold">
                        Resolved
                      </span>
                    ) : (
                      <button
                        onClick={async () => {
                          await fetch(`/api/admin/security-alerts/${al.id}/resolve`, {
                            method: 'POST',
                            credentials: 'include'
                          });
                          showToast('success', 'Security alert resolved.');
                          loadSecurity();
                          loadStats();
                        }}
                        className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold"
                      >
                        Resolve Alert
                      </button>
                    )}
                  </div>
                ))}
                {alerts.length === 0 && (
                  <div className="p-6 text-center text-xs text-slate-400">
                    No security alerts logged.
                  </div>
                )}
              </div>
            </div>

            <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-x-auto">
              <div className="px-5 py-3.5 border-b border-slate-800 flex items-center gap-2">
                <MonitorSmartphone className="w-4 h-4 text-emerald-500" />
                <h3 className="text-sm font-bold text-white">Registered Student Devices</h3>
              </div>
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-950/60 text-xs uppercase text-slate-400 border-b border-slate-800">
                  <tr>
                    <th className="px-4 py-3">Student</th>
                    <th className="px-4 py-3">Device / IP</th>
                    <th className="px-4 py-3">Last Seen</th>
                    <th className="px-4 py-3">State</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800">
                  {devices.map((dev) => (
                    <tr key={dev.id} className="hover:bg-slate-800/40">
                      <td className="px-4 py-3">
                        <p className="font-semibold text-white">{dev.user?.name}</p>
                        <p className="text-xs text-slate-400">{dev.user?.email}</p>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-300">
                        <p className="font-mono">{dev.deviceId}</p>
                        <p className="text-slate-500">IP: {dev.lastIp || '—'}</p>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-400">
                        {new Date(dev.lastSeen).toLocaleString()}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`px-2 py-0.5 rounded text-xs font-semibold ${
                            dev.isBlocked
                              ? 'bg-red-500/10 text-red-400'
                              : 'bg-emerald-500/10 text-emerald-400'
                          }`}
                        >
                          {dev.isBlocked ? 'Blocked' : 'Allowed'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={async () => {
                              await fetch(`/api/admin/devices/${dev.id}/toggle-block`, {
                                method: 'POST',
                                credentials: 'include'
                              });
                              showToast('success', 'Device status toggled.');
                              loadSecurity();
                            }}
                            className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 border border-slate-700"
                          >
                            {dev.isBlocked ? 'Unblock' : 'Block'}
                          </button>
                          <button
                            onClick={async () => {
                              await fetch(`/api/admin/devices/${dev.id}`, {
                                method: 'DELETE',
                                credentials: 'include'
                              });
                              showToast('success', 'Device slot cleared.');
                              loadSecurity();
                            }}
                            className="p-1.5 rounded bg-slate-800 hover:bg-red-500/20 text-red-400 border border-slate-700"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {devices.length === 0 && (
                    <tr>
                      <td colSpan={5} className="px-4 py-8 text-center text-xs text-slate-400">
                        No devices registered yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* NOTIFICATIONS & RECEIPTS */}
        {activeTab === 'notifications' && (
          <div className="space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <h2 className="text-xl font-bold text-white">Notifications &amp; Receipts</h2>
                <p className="text-sm text-slate-400">
                  Send announcements and audit per-student read receipts.
                </p>
              </div>
              <div className="flex gap-2">
                {(['compose', 'receipts'] as const).map((sub) => (
                  <button
                    key={sub}
                    onClick={() => setNotifSubTab(sub)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize ${
                      notifSubTab === sub
                        ? 'bg-emerald-600 text-white'
                        : 'bg-slate-900 border border-slate-800 text-slate-300'
                    }`}
                  >
                    {sub === 'compose' ? 'Send Notification' : `Notification Receipts (${adminNotifs.length})`}
                  </button>
                ))}
              </div>
            </div>

            {notifSubTab === 'compose' ? (
              <form
                onSubmit={handleSendNotification}
                className="max-w-2xl bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4"
              >
                <h3 className="text-base font-bold text-white">+ Add / Dispatch Notification</h3>
                <div className="space-y-3">
                  <div>
                    <label className="text-xs font-semibold text-slate-400">Title</label>
                    <input
                      required
                      value={notifForm.title}
                      onChange={(e) => setNotifForm({ ...notifForm, title: e.target.value })}
                      className="w-full mt-1 px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-sm text-white"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-400">Message</label>
                    <textarea
                      required
                      rows={3}
                      value={notifForm.message}
                      onChange={(e) => setNotifForm({ ...notifForm, message: e.target.value })}
                      className="w-full mt-1 px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-sm text-white"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs font-semibold text-slate-400">Level</label>
                      <select
                        value={notifForm.level}
                        onChange={(e) => setNotifForm({ ...notifForm, level: e.target.value })}
                        className="w-full mt-1 px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-sm text-white"
                      >
                        <option value="info">Info</option>
                        <option value="success">Success</option>
                        <option value="warning">Warning</option>
                        <option value="error">Error</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-slate-400">Audience</label>
                      <select
                        value={notifForm.audience}
                        onChange={(e) => setNotifForm({ ...notifForm, audience: e.target.value })}
                        className="w-full mt-1 px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-sm text-white"
                      >
                        <option value="ALL">All Active Users</option>
                        <option value="ROLE">By Role</option>
                        <option value="SPECIFIC">Specific Students</option>
                      </select>
                    </div>
                  </div>
                  {notifForm.audience === 'ROLE' && (
                    <select
                      value={notifForm.role}
                      onChange={(e) => setNotifForm({ ...notifForm, role: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-sm text-white"
                    >
                      <option value="CANDIDATE">Students / Candidates</option>
                      <option value="ADMIN">Administrators</option>
                    </select>
                  )}
                  {notifForm.audience === 'SPECIFIC' && (
                    <div className="max-h-36 overflow-y-auto bg-slate-950 border border-slate-800 rounded-lg p-2 space-y-1">
                      {students.map((st) => (
                        <label key={st.id} className="flex items-center gap-2 text-xs text-slate-300">
                          <input
                            type="checkbox"
                            checked={notifForm.userIds.includes(st.id)}
                            onChange={(e) =>
                              setNotifForm((prev) => ({
                                ...prev,
                                userIds: e.target.checked
                                  ? [...prev.userIds, st.id]
                                  : prev.userIds.filter((x) => x !== st.id)
                              }))
                            }
                          />
                          <span>
                            {st.name} ({st.email})
                          </span>
                        </label>
                      ))}
                    </div>
                  )}
                  <div className="grid grid-cols-2 gap-3">
                    <input
                      placeholder="Action URL (optional)"
                      value={notifForm.actionUrl}
                      onChange={(e) => setNotifForm({ ...notifForm, actionUrl: e.target.value })}
                      className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-xs text-white"
                    />
                    <input
                      placeholder="Action Label"
                      value={notifForm.actionLabel}
                      onChange={(e) => setNotifForm({ ...notifForm, actionLabel: e.target.value })}
                      className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-xs text-white"
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold"
                >
                  Send Notification
                </button>
              </form>
            ) : (
              <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-950/60 text-xs uppercase text-slate-400 border-b border-slate-800">
                    <tr>
                      <th className="px-4 py-3">Recipient</th>
                      <th className="px-4 py-3">Title &amp; Message</th>
                      <th className="px-4 py-3">Receipt</th>
                      <th className="px-4 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800">
                    {adminNotifs.map((n) => (
                      <tr key={n.id} className={n.user?.role === 'ADMIN' && !n.isRead ? 'bg-amber-500/5' : ''}>
                        <td className="px-4 py-3 text-xs">
                          <div className="flex items-center gap-1.5">
                            <p className="font-semibold text-white">{n.user?.name}</p>
                            {n.user?.role === 'ADMIN' && (
                              <span className="px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 text-[10px] font-bold uppercase">
                                Admin
                              </span>
                            )}
                          </div>
                          <p className="text-slate-400">{n.user?.email}</p>
                        </td>
                        <td className="px-4 py-3 text-xs">
                          <p className="font-semibold text-white">{n.title}</p>
                          <p className="text-slate-400">{n.message}</p>
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`px-2 py-0.5 rounded text-xs font-semibold ${
                              n.isRead
                                ? 'bg-emerald-500/10 text-emerald-400'
                                : 'bg-amber-500/10 text-amber-400'
                            }`}
                          >
                            {n.isRead ? 'Read' : 'Unread'}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right whitespace-nowrap">
                          {n.actionUrl?.includes('tab=access') && (
                            <button
                              onClick={() => setActiveTab('access')}
                              className="px-2.5 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold text-white mr-1.5"
                            >
                              Review
                            </button>
                          )}
                          <button
                            onClick={async () => {
                              await fetch(`/api/admin/notifications/${n.id}/toggle-read`, {
                                method: 'POST',
                                credentials: 'include'
                              });
                              loadNotifications();
                              loadStats();
                            }}
                            className="px-2.5 py-1 rounded bg-slate-800 text-xs text-slate-200 mr-1.5"
                          >
                            Toggle Read
                          </button>
                          <button
                            onClick={async () => {
                              await fetch(`/api/admin/notifications/${n.id}`, {
                                method: 'DELETE',
                                credentials: 'include'
                              });
                              loadNotifications();
                              loadStats();
                            }}
                            className="p-1.5 rounded bg-slate-800 text-red-400"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* NOTICE BOARD (ADMIN CONTROLLED + AUTO BROADCAST TO ALL CANDIDATES) */}
        {activeTab === 'notices' && (
          <div className="space-y-6">
            <div>
              <h2 className="text-xl font-bold text-white">Academy Notice Board</h2>
              <p className="text-sm text-slate-400">
                Publish notices here — every published notice appears on /notices and broadcasts immediately to all candidates&apos; dashboards.
              </p>
            </div>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setNoticeSaving(true);
                try {
                  const res = await fetch('/api/admin/notices', {
                    method: 'POST',
                    credentials: 'include',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(noticeForm)
                  });
                  const data = await res.json();
                  if (data.success) {
                    showToast('success', data.message || 'Notice published!');
                    setNoticeForm({ title: '', content: '', category: 'GENERAL', isPinned: false, isPublished: true });
                    loadNotices();
                  } else {
                    showToast('error', data.error || 'Failed to publish notice.');
                  }
                } finally {
                  setNoticeSaving(false);
                }
              }}
              className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4 max-w-2xl"
            >
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="text-xs font-semibold text-slate-400">Notice Title</label>
                  <input
                    required
                    value={noticeForm.title}
                    onChange={(e) => setNoticeForm({ ...noticeForm, title: e.target.value })}
                    placeholder="e.g. 93 BMA Screening Test Schedule"
                    className="w-full mt-1 px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-400">Category</label>
                  <select
                    value={noticeForm.category}
                    onChange={(e) => setNoticeForm({ ...noticeForm, category: e.target.value })}
                    className="w-full mt-1 px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-sm text-white"
                  >
                    <option value="GENERAL">GENERAL</option>
                    <option value="URGENT">URGENT</option>
                    <option value="EXAM">EXAM</option>
                    <option value="ADMISSION">ADMISSION</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-400">Notice Details</label>
                <textarea
                  required
                  rows={4}
                  value={noticeForm.content}
                  onChange={(e) => setNoticeForm({ ...noticeForm, content: e.target.value })}
                  placeholder="Write the official announcement to broadcast to all candidates..."
                  className="w-full mt-1 px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-sm text-white"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-4 text-xs text-slate-300">
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={noticeForm.isPinned}
                      onChange={(e) => setNoticeForm({ ...noticeForm, isPinned: e.target.checked })}
                    />
                    <span>Pin to top</span>
                  </label>
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={noticeForm.isPublished}
                      onChange={(e) => setNoticeForm({ ...noticeForm, isPublished: e.target.checked })}
                    />
                    <span>Publish &amp; Broadcast to All Candidates</span>
                  </label>
                </div>
                <button
                  type="submit"
                  disabled={noticeSaving}
                  className="px-5 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold uppercase tracking-wider disabled:opacity-50"
                >
                  {noticeSaving ? 'Publishing...' : 'Publish & Broadcast'}
                </button>
              </div>
            </form>

            <div className="bg-slate-900 border border-slate-800 rounded-xl divide-y divide-slate-800">
              {noticeList.length === 0 ? (
                <div className="p-6 text-center text-sm text-slate-400">No notices yet.</div>
              ) : (
                noticeList.map((n) => (
                  <div key={n.id} className="p-4 flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="px-2 py-0.5 rounded bg-slate-800 text-amber-400 text-[10px] font-mono font-bold">
                          {n.category}
                        </span>
                        {n.isPinned && (
                          <span className="px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 text-[10px] font-mono font-bold">
                            PINNED
                          </span>
                        )}
                        <h4 className="font-bold text-white text-sm">{n.title}</h4>
                      </div>
                      <p className="text-xs text-slate-300 whitespace-pre-wrap">{n.content}</p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={async () => {
                          await fetch(`/api/admin/notices/${n.id}`, {
                            method: 'PUT',
                            credentials: 'include',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({ isPinned: !n.isPinned })
                          });
                          loadNotices();
                        }}
                        className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-xs text-slate-200 border border-slate-700"
                      >
                        {n.isPinned ? 'Unpin' : 'Pin'}
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          if (!confirm('Delete this notice?')) return;
                          await fetch(`/api/admin/notices/${n.id}`, {
                            method: 'DELETE',
                            credentials: 'include'
                          });
                          loadNotices();
                        }}
                        className="p-1.5 rounded bg-slate-800 text-red-400 hover:bg-red-500/20 border border-slate-700"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* GALLERY MANAGER (ADMIN UPLOAD & CURATE /gallery) */}
        {activeTab === 'gallery' && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-bold text-white">Academy Gallery Manager</h2>
                <p className="text-sm text-slate-400">
                  Upload campus, training, Army, Navy &amp; Air Force photographs directly to the public /gallery page.
                </p>
              </div>
              <Link
                href="/gallery"
                target="_blank"
                className="px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-amber-400 border border-slate-700"
              >
                Open Public /gallery →
              </Link>
            </div>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!galleryForm.imageUrl.trim()) {
                  showToast('error', 'Please upload an image file or provide an image URL first.');
                  return;
                }
                setGallerySaving(true);
                try {
                  const res = await fetch('/api/admin/gallery', {
                    method: 'POST',
                    credentials: 'include',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(galleryForm)
                  });
                  const data = await res.json();
                  if (data.success) {
                    showToast('success', 'Photo published to Gallery!');
                    setGalleryForm({ title: '', caption: '', category: 'ACADEMY', imageUrl: '' });
                    loadGallery();
                  } else {
                    showToast('error', data.error || 'Failed to add gallery photo.');
                  }
                } finally {
                  setGallerySaving(false);
                }
              }}
              className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4 max-w-2xl"
            >
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="text-xs font-semibold text-slate-400">Photo Title</label>
                  <input
                    required
                    value={galleryForm.title}
                    onChange={(e) => setGalleryForm({ ...galleryForm, title: e.target.value })}
                    placeholder="e.g. Farmgate Campus Command Orientation"
                    className="w-full mt-1 px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-400">Category</label>
                  <select
                    value={galleryForm.category}
                    onChange={(e) => setGalleryForm({ ...galleryForm, category: e.target.value })}
                    className="w-full mt-1 px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-sm text-white"
                  >
                    <option value="ACADEMY">ACADEMY</option>
                    <option value="ARMY">ARMY</option>
                    <option value="NAVY">NAVY</option>
                    <option value="AIR_FORCE">AIR_FORCE</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-400">Caption (Optional)</label>
                <input
                  value={galleryForm.caption}
                  onChange={(e) => setGalleryForm({ ...galleryForm, caption: e.target.value })}
                  placeholder="Short description shown under the photo..."
                  className="w-full mt-1 px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-sm text-white"
                />
              </div>

              <div className="space-y-2">
                <label className="text-xs font-semibold text-slate-400 block">
                  Upload Image File (JPG, PNG, WebP · max 15MB)
                </label>
                <div className="flex flex-wrap items-center gap-3">
                  <label className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/40 text-emerald-300 text-xs font-semibold cursor-pointer transition">
                    <Upload className="w-4 h-4" />
                    <span>{galleryUploading ? 'Uploading image...' : 'Choose Image from Device'}</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="hidden"
                      disabled={galleryUploading}
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        setGalleryUploading(true);
                        try {
                          const res = await fetch('/api/admin/gallery/upload', {
                            method: 'POST',
                            credentials: 'include',
                            headers: { 'Content-Type': file.type || 'image/jpeg' },
                            body: file
                          });
                          const data = await res.json();
                          if (data.success && data.imageUrl) {
                            setGalleryForm((prev) => ({ ...prev, imageUrl: data.imageUrl }));
                            showToast('success', 'Image uploaded! Fill title and click Publish.');
                          } else {
                            showToast('error', data.error || 'Upload failed.');
                          }
                        } catch {
                          showToast('error', 'Network error uploading photo.');
                        } finally {
                          setGalleryUploading(false);
                        }
                      }}
                    />
                  </label>
                  <input
                    value={galleryForm.imageUrl}
                    onChange={(e) => setGalleryForm({ ...galleryForm, imageUrl: e.target.value })}
                    placeholder="Or paste /images/... or https://... URL"
                    className="flex-1 min-w-[200px] px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-xs text-white"
                  />
                </div>
                {galleryForm.imageUrl && (
                  <div className="mt-2 rounded-lg overflow-hidden border border-slate-700 bg-black max-w-xs">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={galleryForm.imageUrl} alt="Upload preview" className="w-full h-36 object-cover" />
                  </div>
                )}
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={gallerySaving || galleryUploading}
                  className="px-5 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold uppercase tracking-wider disabled:opacity-50"
                >
                  {gallerySaving ? 'Publishing...' : 'Publish Photo to Gallery'}
                </button>
              </div>
            </form>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {galleryList.length === 0 ? (
                <div className="col-span-full bg-slate-900 border border-slate-800 rounded-xl p-8 text-center text-sm text-slate-400">
                  No gallery items yet. Upload your first photo above.
                </div>
              ) : (
                galleryList.map((item) => (
                  <div key={item.id} className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden flex flex-col">
                    <div className="relative h-44 bg-black">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={item.imageUrl} alt={item.title} className="w-full h-full object-cover" />
                      <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded bg-black/75 text-amber-400 text-[10px] font-mono font-bold uppercase">
                        {item.category}
                      </span>
                      <button
                        type="button"
                        onClick={async () => {
                          if (!confirm('Delete this gallery photo?')) return;
                          await fetch(`/api/admin/gallery/${item.id}`, {
                            method: 'DELETE',
                            credentials: 'include'
                          });
                          loadGallery();
                        }}
                        className="absolute top-2.5 right-2.5 p-1.5 rounded bg-black/75 text-red-400 hover:bg-red-600 hover:text-white transition"
                        title="Delete photo"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="p-3.5 space-y-1">
                      <h3 className="text-sm font-bold text-white truncate">{item.title}</h3>
                      {item.caption && <p className="text-xs text-slate-400 line-clamp-2">{item.caption}</p>}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </main>

      {/* MODALS */}
      {/* Add/Edit User Modal */}
      {userModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveUser}
            className="max-w-md w-full bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-3"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white">
                {editingUser ? 'Edit User' : '+ Add User'}
              </h3>
              <button type="button" onClick={() => setUserModalOpen(false)} className="text-slate-400">
                <X className="w-4 h-4" />
              </button>
            </div>
            <input
              required
              placeholder="Full Name"
              value={userForm.name}
              onChange={(e) => setUserForm({ ...userForm, name: e.target.value })}
              className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-sm text-white"
            />
            {!editingUser && (
              <input
                required
                type="email"
                placeholder="Email"
                value={userForm.email}
                onChange={(e) => setUserForm({ ...userForm, email: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-sm text-white"
              />
            )}
            <input
              required={!editingUser}
              type="password"
              placeholder={editingUser ? 'New password (leave blank to keep)' : 'Password'}
              value={userForm.password}
              onChange={(e) => setUserForm({ ...userForm, password: e.target.value })}
              className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-sm text-white"
            />
            <input
              placeholder="Phone"
              value={userForm.phone}
              onChange={(e) => setUserForm({ ...userForm, phone: e.target.value })}
              className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-sm text-white"
            />
            <input
              placeholder="College / University"
              value={userForm.collegeOrUniversity}
              onChange={(e) => setUserForm({ ...userForm, collegeOrUniversity: e.target.value })}
              className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-sm text-white"
            />
            <div className="grid grid-cols-2 gap-2">
              <select
                value={userForm.role}
                onChange={(e) => setUserForm({ ...userForm, role: e.target.value })}
                className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-xs text-white"
              >
                <option value="CANDIDATE">CANDIDATE</option>
                <option value="STUDENT">STUDENT</option>
                <option value="ADMIN">ADMIN</option>
              </select>
              <label className="flex items-center gap-2 text-xs text-slate-300 px-2">
                <input
                  type="checkbox"
                  checked={userForm.isActive}
                  onChange={(e) => setUserForm({ ...userForm, isActive: e.target.checked })}
                />
                <span>Active</span>
              </label>
            </div>
            <div className="p-3 rounded-lg bg-slate-950 border border-slate-800 space-y-2">
              <div className="text-[11px] font-mono uppercase tracking-wider text-amber-400 font-bold">
                ISSB Course Module Access
              </div>
              <div className="grid grid-cols-3 gap-2 text-xs text-slate-300">
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={userForm.iqAccess}
                    onChange={(e) => setUserForm({ ...userForm, iqAccess: e.target.checked })}
                  />
                  <span>IQ</span>
                </label>
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={userForm.ppdtAccess}
                    onChange={(e) => setUserForm({ ...userForm, ppdtAccess: e.target.checked })}
                  />
                  <span>PPDT</span>
                </label>
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={userForm.psychAccess}
                    onChange={(e) => setUserForm({ ...userForm, psychAccess: e.target.checked })}
                  />
                  <span>Psych</span>
                </label>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setUserModalOpen(false)}
                className="px-4 py-2 rounded-lg bg-slate-800 text-xs text-slate-300"
              >
                Cancel
              </button>
              <button type="submit" className="px-4 py-2 rounded-lg bg-emerald-600 text-xs font-semibold text-white">
                Save User
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Reset Candidate Password Modal */}
      {resetPwdUser && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <form
            onSubmit={handleResetUserPassword}
            className="max-w-md w-full bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[10px] font-mono uppercase tracking-[0.2em] text-amber-400 font-bold">
                  Candidate Access Recovery
                </p>
                <h3 className="text-base font-bold text-white mt-0.5">
                  Update Password — {resetPwdUser.name}
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">{resetPwdUser.email}</p>
              </div>
              <button
                type="button"
                onClick={() => setResetPwdUser(null)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                New Password (min. 6 characters)
              </label>
              <div className="relative">
                <input
                  required
                  minLength={6}
                  type={resetPwdShow ? 'text' : 'password'}
                  placeholder="Enter new candidate password"
                  value={resetPwdValue}
                  onChange={(e) => setResetPwdValue(e.target.value)}
                  className="w-full pl-3 pr-10 py-2.5 rounded-lg bg-slate-950 border border-slate-800 text-sm text-white focus:outline-none focus:border-amber-500"
                />
                <button
                  type="button"
                  onClick={() => setResetPwdShow((v) => !v)}
                  className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-white"
                  aria-label={resetPwdShow ? 'Hide password' : 'Show password'}
                >
                  {resetPwdShow ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setResetPwdUser(null)}
                className="px-4 py-2 rounded-lg bg-slate-800 text-xs text-slate-300 hover:bg-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={resetPwdSaving}
                className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold disabled:opacity-50"
              >
                {resetPwdSaving ? 'Updating...' : 'Update Password'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Group Modal */}
      {groupModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveGroup}
            className="max-w-md w-full bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-3"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white">
                {editingGroup ? 'Edit Group' : '+ Add Group'}
              </h3>
              <button type="button" onClick={() => setGroupModalOpen(false)} className="text-slate-400">
                <X className="w-4 h-4" />
              </button>
            </div>
            <input
              required
              placeholder="Group Name (e.g. 98 BMA Batch)"
              value={groupForm.name}
              onChange={(e) => setGroupForm({ ...groupForm, name: e.target.value })}
              className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-sm text-white"
            />
            <input
              placeholder="Description"
              value={groupForm.description}
              onChange={(e) => setGroupForm({ ...groupForm, description: e.target.value })}
              className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-sm text-white"
            />
            <div>
              <label className="text-xs text-slate-400">Assign Members ({groupForm.memberIds.length})</label>
              <div className="mt-1 max-h-40 overflow-y-auto bg-slate-950 border border-slate-800 rounded-lg p-2 space-y-1">
                {students.map((st) => (
                  <label key={st.id} className="flex items-center gap-2 text-xs text-slate-300">
                    <input
                      type="checkbox"
                      checked={groupForm.memberIds.includes(st.id)}
                      onChange={(e) =>
                        setGroupForm((prev) => ({
                          ...prev,
                          memberIds: e.target.checked
                            ? [...prev.memberIds, st.id]
                            : prev.memberIds.filter((x) => x !== st.id)
                        }))
                      }
                    />
                    <span>
                      {st.name} ({st.email})
                    </span>
                  </label>
                ))}
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setGroupModalOpen(false)}
                className="px-4 py-2 rounded-lg bg-slate-800 text-xs text-slate-300"
              >
                Cancel
              </button>
              <button type="submit" className="px-4 py-2 rounded-lg bg-emerald-600 text-xs font-semibold text-white">
                Save Group
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Grant Course Modal (from Student row or + Add Grant button) */}
      {(grantCourseModalUser || newGrantOpen) && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <form
            onSubmit={handleGrantCourseSubmit}
            className="max-w-md w-full bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white">
                {grantCourseModalUser ? `Grant Course to ${grantCourseModalUser.name}` : '+ Add Course Grant'}
              </h3>
              <button
                type="button"
                onClick={() => {
                  setGrantCourseModalUser(null);
                  setNewGrantOpen(false);
                }}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {!grantCourseModalUser && (
              <div>
                <label className="text-xs font-semibold text-slate-400">Select Student</label>
                <select
                  required
                  value={newGrantUserId}
                  onChange={(e) => setNewGrantUserId(e.target.value)}
                  className="w-full mt-1 px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-sm text-white"
                >
                  {students.map((st) => (
                    <option key={st.id} value={st.id}>
                      {st.name} ({st.email})
                    </option>
                  ))}
                </select>
              </div>
            )}
            <div>
              <label className="text-xs font-semibold text-slate-400">Select Course</label>
              <select
                required
                value={grantCourseId}
                onChange={(e) => setGrantCourseId(e.target.value)}
                className="w-full mt-1 px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-sm text-white"
              >
                {courses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-400">
                Validity Days (leave empty for Lifetime)
              </label>
              <input
                type="number"
                value={grantValidityDays}
                onChange={(e) => setGrantValidityDays(e.target.value)}
                placeholder="e.g. 90"
                className="w-full mt-1 px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-sm text-white"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-400">Admin Note</label>
              <input
                value={grantNote}
                onChange={(e) => setGrantNote(e.target.value)}
                placeholder="Optional note"
                className="w-full mt-1 px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-sm text-white"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setGrantCourseModalUser(null);
                  setNewGrantOpen(false);
                }}
                className="px-4 py-2 rounded-lg bg-slate-800 text-xs font-semibold text-slate-300"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold text-white"
              >
                Grant Access
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Course Create/Edit Modal */}
      {courseModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4 overflow-y-auto">
          <form
            onSubmit={handleSaveCourse}
            className="max-w-lg w-full bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4 my-8"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white">
                {editingCourse ? 'Edit Course' : '+ Add Course'}
              </h3>
              <button type="button" onClick={() => setCourseModalOpen(false)} className="text-slate-400">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="sm:col-span-2">
                <label className="text-xs text-slate-400">Title</label>
                <input
                  required
                  value={courseForm.title}
                  onChange={(e) => setCourseForm({ ...courseForm, title: e.target.value })}
                  className="w-full mt-1 px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-sm text-white"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="text-xs text-slate-400">Description</label>
                <textarea
                  required
                  rows={3}
                  value={courseForm.description}
                  onChange={(e) => setCourseForm({ ...courseForm, description: e.target.value })}
                  className="w-full mt-1 px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-sm text-white"
                />
              </div>
              <div>
                <label className="text-xs text-slate-400">Course Type</label>
                <select
                  value={courseForm.courseType}
                  onChange={(e) => setCourseForm({ ...courseForm, courseType: e.target.value })}
                  className="w-full mt-1 px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-sm text-white"
                >
                  <option value="RECORDED">Recorded</option>
                  <option value="LIVE">Live</option>
                  <option value="OFFLINE">Offline</option>
                  <option value="PERSONAL">Personal Support</option>
                </select>
              </div>
              <div>
                <label className="text-xs text-slate-400">Status</label>
                <select
                  value={courseForm.status}
                  onChange={(e) => setCourseForm({ ...courseForm, status: e.target.value })}
                  className="w-full mt-1 px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-sm text-white"
                >
                  <option value="PUBLISHED">Published</option>
                  <option value="DRAFT">Draft</option>
                </select>
              </div>
              <div>
                <label className="text-xs text-slate-400">Regular Price (BDT)</label>
                <input
                  type="number"
                  value={courseForm.regularPrice}
                  onChange={(e) => setCourseForm({ ...courseForm, regularPrice: e.target.value })}
                  className="w-full mt-1 px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-sm text-white"
                />
              </div>
              <div>
                <label className="text-xs text-slate-400">Discount Price (BDT)</label>
                <input
                  type="number"
                  value={courseForm.discountPrice}
                  onChange={(e) => setCourseForm({ ...courseForm, discountPrice: e.target.value })}
                  className="w-full mt-1 px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-sm text-white"
                />
              </div>
              <div>
                <label className="text-xs text-slate-400">Duration Text</label>
                <input
                  value={courseForm.durationText}
                  onChange={(e) => setCourseForm({ ...courseForm, durationText: e.target.value })}
                  className="w-full mt-1 px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-sm text-white"
                />
              </div>
              <div>
                <label className="text-xs text-slate-400">Enroll Link (Optional)</label>
                <input
                  value={courseForm.enrollLink}
                  onChange={(e) => setCourseForm({ ...courseForm, enrollLink: e.target.value })}
                  className="w-full mt-1 px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-sm text-white"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="flex items-center gap-2 text-xs text-slate-300">
                  <input
                    type="checkbox"
                    checked={courseForm.isFeatured}
                    onChange={(e) => setCourseForm({ ...courseForm, isFeatured: e.target.checked })}
                  />
                  <span>Featured on Homepage</span>
                </label>
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setCourseModalOpen(false)}
                className="px-4 py-2 rounded-lg bg-slate-800 text-xs font-semibold text-slate-300"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold text-white"
              >
                Save Course
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Manage Course Lessons Modal */}
      {lessonsCourse && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4 overflow-y-auto">
          <div className="max-w-2xl w-full bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-5 my-8">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-white">Lessons: {lessonsCourse.title}</h3>
                <p className="text-xs text-slate-400">Add or edit protected video lessons</p>
              </div>
              <button onClick={() => setLessonsCourse(null)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form
              onSubmit={handleSaveLesson}
              className="bg-slate-950 border border-slate-800 rounded-xl p-4 space-y-3"
            >
              <p className="text-xs font-bold uppercase text-emerald-400">
                {lessonForm.id ? 'Edit Lesson' : 'Add New Lesson'}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <div className="sm:col-span-3">
                  <input
                    required
                    placeholder="Lesson Title"
                    value={lessonForm.title}
                    onChange={(e) => setLessonForm({ ...lessonForm, title: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-800 text-xs text-white"
                  />
                </div>
                <div>
                  <input
                    type="number"
                    placeholder="Order"
                    value={lessonForm.order}
                    onChange={(e) => setLessonForm({ ...lessonForm, order: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-800 text-xs text-white"
                  />
                </div>
                <div className="sm:col-span-2">
                  <input
                    placeholder="Video URL"
                    value={lessonForm.videoUrl}
                    onChange={(e) => setLessonForm({ ...lessonForm, videoUrl: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-800 text-xs text-white"
                  />
                </div>
                <div className="sm:col-span-2">
                  <input
                    placeholder="Bunny Video ID (optional)"
                    value={lessonForm.bunnyVideoId}
                    onChange={(e) => setLessonForm({ ...lessonForm, bunnyVideoId: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-800 text-xs text-white"
                  />
                </div>
              </div>
              <div className="flex items-center justify-between">
                <label className="flex items-center gap-2 text-xs text-slate-300">
                  <input
                    type="checkbox"
                    checked={lessonForm.isActive}
                    onChange={(e) => setLessonForm({ ...lessonForm, isActive: e.target.checked })}
                  />
                  <span>Active / Visible</span>
                </label>
                <button
                  type="submit"
                  className="px-3.5 py-1.5 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold"
                >
                  {lessonForm.id ? 'Update Lesson' : 'Add Lesson'}
                </button>
              </div>
            </form>

            <div className="divide-y divide-slate-800 max-h-64 overflow-y-auto border border-slate-800 rounded-xl">
              {(lessonsCourse.lessons || []).map((ls: any) => (
                <div key={ls.id} className="p-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-white truncate">
                      #{ls.order} — {ls.title}
                    </p>
                    <p className="text-[11px] text-slate-400 truncate">
                      {ls.videoUrl || ls.bunnyVideoId || 'No video URL'} •{' '}
                      {ls.isActive ? 'Active' : 'Hidden'}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      onClick={() =>
                        setLessonForm({
                          id: ls.id,
                          courseId: lessonsCourse.id,
                          title: ls.title,
                          order: String(ls.order),
                          videoUrl: ls.videoUrl || '',
                          bunnyVideoId: ls.bunnyVideoId || '',
                          isActive: Boolean(ls.isActive)
                        })
                      }
                      className="p-1.5 rounded bg-slate-800 text-slate-300"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => handleDeleteLesson(ls.id)}
                      className="p-1.5 rounded bg-slate-800 text-red-400"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Quiz Bank Create/Edit Modal */}
      {quizModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveQuiz}
            className="max-w-md w-full bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white">
                {editingQuiz ? 'Edit Question Bank' : '+ Add Question Bank'}
              </h3>
              <button type="button" onClick={() => setQuizModalOpen(false)} className="text-slate-400">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-3">
              <div>
                <label className="text-xs text-slate-400">Name</label>
                <input
                  required
                  value={quizForm.name}
                  onChange={(e) => setQuizForm({ ...quizForm, name: e.target.value })}
                  className="w-full mt-1 px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-sm text-white"
                />
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="text-xs text-slate-400">Type</label>
                  <select
                    value={quizForm.quizType}
                    onChange={(e) => setQuizForm({ ...quizForm, quizType: e.target.value })}
                    className="w-full mt-1 px-2 py-2 rounded-lg bg-slate-950 border border-slate-800 text-xs text-white"
                  >
                    <option value="IQ">IQ</option>
                    <option value="MODEL">MODEL</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs text-slate-400">Minutes</label>
                  <input
                    type="number"
                    value={quizForm.durationMinutes}
                    onChange={(e) => setQuizForm({ ...quizForm, durationMinutes: e.target.value })}
                    className="w-full mt-1 px-2 py-2 rounded-lg bg-slate-950 border border-slate-800 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="text-xs text-slate-400">Order</label>
                  <input
                    type="number"
                    value={quizForm.order}
                    onChange={(e) => setQuizForm({ ...quizForm, order: e.target.value })}
                    className="w-full mt-1 px-2 py-2 rounded-lg bg-slate-950 border border-slate-800 text-xs text-white"
                  />
                </div>
              </div>
              <div className="flex flex-wrap gap-4 pt-1 text-xs text-slate-300">
                <label className="flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={quizForm.isFree}
                    onChange={(e) => setQuizForm({ ...quizForm, isFree: e.target.checked })}
                  />
                  <span>Free Test</span>
                </label>
                <label className="flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={quizForm.isRestricted}
                    onChange={(e) => setQuizForm({ ...quizForm, isRestricted: e.target.checked })}
                  />
                  <span>Restricted</span>
                </label>
                <label className="flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={quizForm.isActive}
                    onChange={(e) => setQuizForm({ ...quizForm, isActive: e.target.checked })}
                  />
                  <span>Active</span>
                </label>
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setQuizModalOpen(false)}
                className="px-4 py-2 rounded-lg bg-slate-800 text-xs font-semibold text-slate-300"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-emerald-600 text-xs font-semibold text-white"
              >
                Save Bank
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Allowed Students Modal */}
      {allowedModalQuiz && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <div className="max-w-md w-full bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white">
                Whitelist: {allowedModalQuiz.name}
              </h3>
              <button onClick={() => setAllowedModalQuiz(null)} className="text-slate-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleAddAllowedStudent} className="flex gap-2">
              <select
                required
                value={allowedUserId}
                onChange={(e) => setAllowedUserId(e.target.value)}
                className="flex-1 px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-xs text-white"
              >
                <option value="">Select student to add...</option>
                {students.map((st) => (
                  <option key={st.id} value={st.id}>
                    {st.name} ({st.email})
                  </option>
                ))}
              </select>
              <button type="submit" className="px-3 py-2 rounded-lg bg-emerald-600 text-xs font-semibold text-white">
                Add
              </button>
            </form>
            <div className="divide-y divide-slate-800 max-h-56 overflow-y-auto">
              {(allowedModalQuiz.allowedStudents || []).map((as: any) => (
                <div key={as.id} className="py-2 flex items-center justify-between text-xs">
                  <span className="text-slate-200">
                    {as.user?.name} ({as.user?.email})
                  </span>
                  <button
                    onClick={() => handleRemoveAllowedStudent(allowedModalQuiz.id, as.userId)}
                    className="text-red-400 hover:text-red-300"
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Question Add/Edit Modal */}
      {questionModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4 overflow-y-auto">
          <form
            onSubmit={handleSaveQuestion}
            className="max-w-xl w-full bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-3 my-8"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white">
                {editingQuestion ? 'Edit Question' : '+ Add Question'}
              </h3>
              <button type="button" onClick={() => setQuestionModalOpen(false)} className="text-slate-400">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div>
              <label className="text-xs text-slate-400">Question Bank</label>
              <select
                required
                value={questionForm.categoryId}
                onChange={(e) => setQuestionForm({ ...questionForm, categoryId: e.target.value })}
                className="w-full mt-1 px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-xs text-white"
              >
                {quizzes.map((qz) => (
                  <option key={qz.id} value={qz.id}>
                    {qz.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs text-slate-400">Question Text</label>
              <textarea
                required
                rows={2}
                value={questionForm.questionText}
                onChange={(e) => setQuestionForm({ ...questionForm, questionText: e.target.value })}
                className="w-full mt-1 px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-xs text-white"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              {(['A', 'B', 'C', 'D'] as const).map((k) => {
                const field = `opt${k}` as 'optA' | 'optB' | 'optC' | 'optD';
                return (
                  <div key={k}>
                    <label className="text-xs text-slate-400">Option {k}</label>
                    <input
                      required
                      value={questionForm[field]}
                      onChange={(e) => setQuestionForm({ ...questionForm, [field]: e.target.value })}
                      className="w-full mt-1 px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-xs text-white"
                    />
                  </div>
                );
              })}
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="text-xs text-slate-400">Correct Option</label>
                <select
                  value={questionForm.correctAnswer}
                  onChange={(e) => setQuestionForm({ ...questionForm, correctAnswer: e.target.value })}
                  className="w-full mt-1 px-2 py-2 rounded-lg bg-slate-950 border border-slate-800 text-xs text-white"
                >
                  <option value="A">A</option>
                  <option value="B">B</option>
                  <option value="C">C</option>
                  <option value="D">D</option>
                </select>
              </div>
              <div>
                <label className="text-xs text-slate-400">Section</label>
                <select
                  value={questionForm.iqSection}
                  onChange={(e) => setQuestionForm({ ...questionForm, iqSection: e.target.value })}
                  className="w-full mt-1 px-2 py-2 rounded-lg bg-slate-950 border border-slate-800 text-xs text-white"
                >
                  <option value="VERBAL">VERBAL</option>
                  <option value="NON_VERBAL">NON_VERBAL</option>
                </select>
              </div>
              <div>
                <label className="text-xs text-slate-400">Difficulty</label>
                <select
                  value={questionForm.difficulty}
                  onChange={(e) => setQuestionForm({ ...questionForm, difficulty: e.target.value })}
                  className="w-full mt-1 px-2 py-2 rounded-lg bg-slate-950 border border-slate-800 text-xs text-white"
                >
                  <option value="EASY">EASY</option>
                  <option value="MEDIUM">MEDIUM</option>
                  <option value="HARD">HARD</option>
                </select>
              </div>
            </div>
            <div>
              <label className="text-xs text-slate-400">Explanation (optional)</label>
              <input
                value={questionForm.explanation}
                onChange={(e) => setQuestionForm({ ...questionForm, explanation: e.target.value })}
                className="w-full mt-1 px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-xs text-white"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setQuestionModalOpen(false)}
                className="px-4 py-2 rounded-lg bg-slate-800 text-xs font-semibold text-slate-300"
              >
                Cancel
              </button>
              <button type="submit" className="px-4 py-2 rounded-lg bg-emerald-600 text-xs font-semibold text-white">
                Save Question
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Add Device Modal */}
      {addDeviceOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <form
            onSubmit={handleAddDevice}
            className="max-w-md w-full bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-3"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white">+ Add Device</h3>
              <button type="button" onClick={() => setAddDeviceOpen(false)} className="text-slate-400">
                <X className="w-4 h-4" />
              </button>
            </div>
            <select
              required
              value={deviceForm.userId}
              onChange={(e) => setDeviceForm({ ...deviceForm, userId: e.target.value })}
              className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-sm text-white"
            >
              {students.map((st) => (
                <option key={st.id} value={st.id}>
                  {st.name} ({st.email})
                </option>
              ))}
            </select>
            <input
              required
              placeholder="Device ID"
              value={deviceForm.deviceId}
              onChange={(e) => setDeviceForm({ ...deviceForm, deviceId: e.target.value })}
              className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-sm text-white"
            />
            <input
              placeholder="IP Address (optional)"
              value={deviceForm.lastIp}
              onChange={(e) => setDeviceForm({ ...deviceForm, lastIp: e.target.value })}
              className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-sm text-white"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setAddDeviceOpen(false)}
                className="px-4 py-2 rounded-lg bg-slate-800 text-xs text-slate-300"
              >
                Cancel
              </button>
              <button type="submit" className="px-4 py-2 rounded-lg bg-emerald-600 text-xs font-semibold text-white">
                Add Device
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
