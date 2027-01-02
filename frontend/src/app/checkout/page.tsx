'use client';

import React, { Suspense, useState, useEffect } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  Shield,
  ShieldCheck,
  Lock,
  CheckCircle2,
  ArrowRight,
  AlertCircle,
  Phone,
  Copy,
  Check,
  Upload,
  User,
  GraduationCap,
  Hash,
  FileCheck,
  Clock,
} from 'lucide-react';
import { tacticalAudio } from '@/lib/audio';
import { useI18n } from '@/lib/i18n';

function CheckoutContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const courseId = searchParams.get('courseId');
  const { t } = useI18n();

  const [course, setCourse] = useState<any | null>(null);
  const [currentUser, setCurrentUser] = useState<any | null>(null);
  const [regEligibility, setRegEligibility] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const paymentMethod = 'BKASH' as const;
  const [copiedNumber, setCopiedNumber] = useState(false);

  const [senderNumber, setSenderNumber] = useState('');
  const [transactionId, setTransactionId] = useState('');
  const [candidatePhone, setCandidatePhone] = useState('');
  const [collegeOrUniversity, setCollegeOrUniversity] = useState('');
  const [studentRoll, setStudentRoll] = useState('');
  const [studentPhotoUrl, setStudentPhotoUrl] = useState('');
  const [notes, setNotes] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [submittedSuccess, setSubmittedSuccess] = useState(false);
  const [submittedData, setSubmittedData] = useState<any | null>(null);

  const OFFICIAL_BKASH_NUMBER = '01979-486096';

  useEffect(() => {
    fetch('/api/auth/me', { credentials: 'include' })
      .then((res) => res.json())
      .then((data) => {
        if (data.success && data.user) {
          setCurrentUser(data.user);
          if (data.user.phone) setCandidatePhone(data.user.phone);
          if (data.user.studentProfile) {
            if (data.user.studentProfile.collegeOrUniversity) {
              setCollegeOrUniversity(data.user.studentProfile.collegeOrUniversity);
            }
            if (data.user.studentProfile.studentRoll) {
              setStudentRoll(data.user.studentProfile.studentRoll);
            }
          }
          fetch('/api/payments/my-status', { credentials: 'include' })
            .then((r) => r.json())
            .then((st) => {
              if (st.success) setRegEligibility(st);
            })
            .catch(() => {});
        }
      })
      .catch(() => {});

    if (!courseId) {
      router.push('/courses');
      return;
    }

    fetch(`/api/courses/${courseId}`, { credentials: 'include' })
      .then((res) => res.json())
      .then((data) => {
        if (data.success) setCourse(data.course);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [courseId, router]);

  const handleCopyNumber = () => {
    navigator.clipboard.writeText(OFFICIAL_BKASH_NUMBER.replace(/[^0-9]/g, ''));
    setCopiedNumber(true);
    tacticalAudio.playInterfaceClick();
    setTimeout(() => setCopiedNumber(false), 2000);
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 3 * 1024 * 1024) {
      setError('Candidate photo size must be less than 3MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setStudentPhotoUrl(reader.result as string);
    reader.readAsDataURL(file);
  };

  const handleSubmitProof = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!currentUser) {
      setError(t('checkout.loginNeeded'));
      return;
    }

    if (!senderNumber || !transactionId || !collegeOrUniversity || !studentRoll) {
      setError('Please fill in all required fields (Sender number, TrxID, College/University & Roll).');
      return;
    }

    setSubmitting(true);
    tacticalAudio.playInterfaceClick();

    try {
      const res = await fetch('/api/payments/manual-submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          courseId,
          paymentMethod,
          amount: course.discountPrice,
          senderNumber,
          transactionId,
          collegeOrUniversity,
          studentRoll,
          candidatePhone: candidatePhone || currentUser.phone || senderNumber,
          studentPhotoUrl,
          notes,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        setError(data.error || 'Failed to submit payment details.');
        setSubmitting(false);
        return;
      }

      tacticalAudio.playRadarPing();
      setSubmittedSuccess(true);
      setSubmittedData(data.payment);
    } catch {
      setError('Network connection error during payment submission.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-canvas flex items-center justify-center text-accent-gold font-mono text-xs uppercase">
        {t('common.loading')}
      </div>
    );
  }

  if (!course) {
    return (
      <div className="min-h-screen bg-canvas flex flex-col items-center justify-center text-ink space-y-4">
        <p className="font-mono text-sm">{t('courses.detail.notFound')}</p>
        <Link href="/courses" className="px-4 py-2 bg-forest text-white font-bold rounded-lg text-xs">
          {t('checkout.backCourses')}
        </Link>
      </div>
    );
  }

  if (submittedSuccess) {
    return (
      <div className="min-h-screen bg-canvas pt-28 pb-20 px-4 sm:px-6 lg:px-8 bg-military-grid">
        <div className="max-w-2xl mx-auto rounded-xl p-8 sm:p-10 bg-surface border border-line-strong space-y-6 text-center shadow-lg">
          <div className="w-16 h-16 rounded-full bg-forest-soft border border-accent-emerald mx-auto flex items-center justify-center text-accent-emerald">
            <CheckCircle2 className="w-9 h-9" />
          </div>

          <div className="space-y-2">
            <span className="text-xs font-mono font-bold text-accent-gold bg-elevated border border-line px-3 py-1 rounded-full uppercase">
              Verification Pending
            </span>
            <h2 className="text-2xl sm:text-3xl font-black uppercase text-ink font-military">
              {t('checkout.successTitle')}
            </h2>
            <p className="text-xs sm:text-sm text-ink-secondary">{t('checkout.successSub')}</p>
          </div>

          <div className="bg-elevated/60 rounded-xl p-5 border border-line text-left space-y-2.5 font-mono text-xs text-ink-secondary">
            <div className="flex justify-between border-b border-line pb-2">
              <span className="text-ink-muted">COURSE:</span>
              <span className="font-bold text-ink">{course.title}</span>
            </div>
            <div className="flex justify-between border-b border-line pb-2">
              <span className="text-ink-muted">AMOUNT PAID:</span>
              <span className="font-bold text-accent-emerald">৳{course.discountPrice} BDT</span>
            </div>
            <div className="flex justify-between border-b border-line pb-2">
              <span className="text-ink-muted">METHOD:</span>
              <span className="font-bold text-accent-gold">{paymentMethod}</span>
            </div>
            <div className="flex justify-between border-b border-line pb-2">
              <span className="text-ink-muted">TRX ID:</span>
              <span className="font-bold text-accent-gold">{submittedData?.transactionId || transactionId}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-ink-muted">INSTITUTION & ROLL:</span>
              <span className="font-bold text-ink">{collegeOrUniversity} ({studentRoll})</span>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-elevated border border-line text-ink-secondary text-xs text-left flex items-start gap-3">
            <Clock className="w-5 h-5 shrink-0 text-accent-gold mt-0.5" />
            <div>
              <p className="font-bold text-ink mb-1">HQ Verification (15–30 mins)</p>
              <p className="text-[11px] leading-relaxed">
                Admin will verify the transaction ID and activate your enrolled modules automatically in your dashboard.
              </p>
            </div>
          </div>

          <Link
            href="/dashboard"
            className="inline-flex items-center justify-center gap-2 w-full py-3.5 rounded-lg bg-forest hover:opacity-95 text-white font-bold text-xs uppercase tracking-widest transition"
          >
            <span>{t('common.backDashboard')}</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-canvas pt-24 pb-20 px-4 sm:px-6 lg:px-8 bg-military-grid">
      <div className="max-w-5xl mx-auto space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-line pb-6">
          <div className="space-y-2">
            <Link href="/courses" className="text-xs font-semibold text-accent-gold hover:underline">
              {t('checkout.backCourses')}
            </Link>
            <h1 className="text-3xl sm:text-4xl font-black uppercase text-ink font-military">
              {t('checkout.title')}
            </h1>
            <p className="text-xs sm:text-sm text-ink-secondary">{t('checkout.subtitle')}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left 5 Cols */}
          <div className="lg:col-span-5 space-y-6">
            <div className="rounded-xl p-6 bg-surface border border-line space-y-4 shadow-sm">
              <div className="flex items-center justify-between border-b border-line pb-3">
                <span className="text-[11px] font-mono text-accent-emerald font-bold uppercase">
                  Selected Course
                </span>
                <span className="text-[11px] font-mono bg-elevated border border-line text-ink px-2.5 py-0.5 rounded font-bold">
                  {course.targetForce}
                </span>
              </div>
              <div>
                <h3 className="text-lg font-black uppercase text-ink font-military">{course.title}</h3>
                <p className="text-xs text-ink-muted mt-1 line-clamp-2">{course.description}</p>
              </div>
              <div className="space-y-2 pt-3 border-t border-line text-xs">
                <div className="flex justify-between text-ink-muted">
                  <span>Regular Fee</span>
                  <span className="line-through">৳{Number(course.regularPrice || 0).toLocaleString()}</span>
                </div>
                <div className="flex justify-between items-baseline pt-2 border-t border-line">
                  <span className="text-ink font-bold">Total Payable</span>
                  <span className="text-2xl font-black text-accent-gold font-military">
                    ৳{Number(course.discountPrice || 0).toLocaleString()} BDT
                  </span>
                </div>
              </div>
            </div>

            <div className="rounded-xl p-6 bg-surface border border-line space-y-5 shadow-sm">
              <div className="flex items-center justify-between border-b border-line pb-3">
                <span className="text-xs font-mono text-accent-gold font-bold uppercase">
                  {t('checkout.payWith')}
                </span>
              </div>

              <div className="p-3.5 rounded-lg border bg-forest text-white border-forest flex items-center justify-between">
                <div>
                  <div className="text-sm font-bold">bKash Only</div>
                  <div className="text-[11px] font-mono opacity-85">Send Money · Official Academy Number</div>
                </div>
                <span className="px-2.5 py-1 rounded bg-white/15 text-[10px] font-mono uppercase tracking-wider font-bold">
                  Verified Channel
                </span>
              </div>

              <div className="p-4 rounded-lg bg-elevated border border-line space-y-2">
                <div className="text-[11px] font-mono text-ink-muted uppercase">
                  {t('checkout.sendMoneyTo')} (bKash)
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xl font-mono font-black text-accent-gold tracking-wider">
                    {OFFICIAL_BKASH_NUMBER}
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyNumber}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-forest text-white text-xs font-bold transition"
                  >
                    {copiedNumber ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedNumber ? t('checkout.copied') : t('checkout.copyNumber')}</span>
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Right 7 Cols */}
          <div className="lg:col-span-7">
            {!currentUser ? (
              <div className="rounded-xl p-8 bg-surface border border-line-strong space-y-5 text-center shadow-sm">
                <div className="w-14 h-14 rounded-full bg-elevated border border-line mx-auto flex items-center justify-center text-accent-gold">
                  <Lock className="w-7 h-7" />
                </div>
                <h3 className="text-xl font-black uppercase text-ink font-military">
                  {t('dashboard.signInRequired')}
                </h3>
                <p className="text-xs sm:text-sm text-ink-secondary max-w-md mx-auto">
                  {t('checkout.loginNeeded')}
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                  <Link
                    href={`/login?redirect=/checkout?courseId=${courseId}`}
                    className="py-3 px-4 rounded-lg bg-forest text-white font-bold text-xs uppercase flex items-center justify-center gap-2"
                  >
                    <span>{t('common.signIn')}</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                  <Link
                    href={`/register?redirect=/checkout?courseId=${courseId}`}
                    className="py-3 px-4 rounded-lg bg-elevated border border-line text-ink font-bold text-xs uppercase flex items-center justify-center gap-2"
                  >
                    <span>{t('common.register')}</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
              </div>
            ) : regEligibility && !regEligibility.canRegisterCourse ? (
              <div className="rounded-xl p-8 bg-surface border border-line-strong space-y-5 text-center shadow-sm">
                <div className="w-14 h-14 rounded-full bg-elevated border border-line mx-auto flex items-center justify-center text-accent-gold">
                  {regEligibility.blockReason === 'ADMIN_ACCESS_GRANTED' ? (
                    <ShieldCheck className="w-7 h-7" />
                  ) : (
                    <AlertCircle className="w-7 h-7" />
                  )}
                </div>
                <h3 className="text-xl font-black uppercase text-ink font-military">
                  {regEligibility.blockReason === 'ADMIN_ACCESS_GRANTED'
                    ? 'Admin Access Already Active'
                    : 'Course Registration Already Submitted'}
                </h3>
                <p className="text-xs sm:text-sm text-ink-secondary max-w-md mx-auto leading-relaxed">
                  {regEligibility.blockReason === 'ADMIN_ACCESS_GRANTED'
                    ? `Admin has already granted you portal access${
                        regEligibility.activeEnrollment?.course?.title
                          ? ` (${regEligibility.activeEnrollment.course.title})`
                          : ''
                      }. Students with Admin access cannot register for another course.`
                    : `You have already submitted a bKash course registration${
                        regEligibility.pendingPayment?.course?.title
                          ? ` for "${regEligibility.pendingPayment.course.title}"`
                          : ''
                      }${
                        regEligibility.pendingPayment?.transactionId
                          ? ` (TrxID: ${regEligibility.pendingPayment.transactionId})`
                          : ''
                      } awaiting Admin approval. Only one course registration is allowed per student.`}
                </p>
                <div className="pt-2">
                  <Link
                    href="/dashboard"
                    className="inline-flex items-center justify-center gap-2 py-3 px-6 rounded-lg bg-forest text-white font-bold text-xs uppercase"
                  >
                    <span>Open Candidate Dashboard</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
              </div>
            ) : (
              <div className="rounded-xl p-6 sm:p-8 bg-surface border border-line space-y-5 shadow-sm">
                <div className="border-b border-line pb-3 flex items-center justify-between">
                  <div>
                    <h3 className="text-lg font-black uppercase text-ink font-military">
                      Verification Form
                    </h3>
                    <p className="text-xs text-ink-muted">Provide accurate details for prompt activation.</p>
                  </div>
                  <FileCheck className="w-6 h-6 text-accent-gold" />
                </div>

                {error && (
                  <div className="p-3 rounded-lg bg-accent-crimson/10 border border-accent-crimson/40 text-accent-crimson text-xs flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{error}</span>
                  </div>
                )}

                <form onSubmit={handleSubmitProof} className="space-y-4 text-xs">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-ink-secondary font-bold uppercase mb-1.5">
                        {t('checkout.senderNumber')} *
                      </label>
                      <div className="relative">
                        <Phone className="w-4 h-4 text-ink-muted absolute left-3 top-2.5" />
                        <input
                          type="text"
                          required
                          placeholder="017XXXXXXXX"
                          value={senderNumber}
                          onChange={(e) => setSenderNumber(e.target.value)}
                          className="w-full pl-9 pr-3 py-2.5 bg-canvas border border-line rounded-lg text-ink focus:outline-none focus:border-line-strong"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-ink-secondary font-bold uppercase mb-1.5">
                        {t('checkout.trxId')} *
                      </label>
                      <div className="relative">
                        <Hash className="w-4 h-4 text-ink-muted absolute left-3 top-2.5" />
                        <input
                          type="text"
                          required
                          placeholder="BL92KA819M"
                          value={transactionId}
                          onChange={(e) => setTransactionId(e.target.value.toUpperCase())}
                          className="w-full pl-9 pr-3 py-2.5 bg-canvas border border-line rounded-lg text-accent-gold font-bold uppercase focus:outline-none focus:border-line-strong"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-ink-secondary font-bold uppercase mb-1.5">
                        {t('checkout.college')} *
                      </label>
                      <div className="relative">
                        <GraduationCap className="w-4 h-4 text-ink-muted absolute left-3 top-2.5" />
                        <input
                          type="text"
                          required
                          placeholder="College / University"
                          value={collegeOrUniversity}
                          onChange={(e) => setCollegeOrUniversity(e.target.value)}
                          className="w-full pl-9 pr-3 py-2.5 bg-canvas border border-line rounded-lg text-ink focus:outline-none focus:border-line-strong"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-ink-secondary font-bold uppercase mb-1.5">
                        {t('checkout.roll')} *
                      </label>
                      <div className="relative">
                        <User className="w-4 h-4 text-ink-muted absolute left-3 top-2.5" />
                        <input
                          type="text"
                          required
                          placeholder="Roll / ID"
                          value={studentRoll}
                          onChange={(e) => setStudentRoll(e.target.value)}
                          className="w-full pl-9 pr-3 py-2.5 bg-canvas border border-line rounded-lg text-ink focus:outline-none focus:border-line-strong"
                        />
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="block text-ink-secondary font-bold uppercase mb-1.5">
                      {t('checkout.phone')}
                    </label>
                    <input
                      type="text"
                      placeholder="018XXXXXXXX"
                      value={candidatePhone}
                      onChange={(e) => setCandidatePhone(e.target.value)}
                      className="w-full px-3 py-2.5 bg-canvas border border-line rounded-lg text-ink focus:outline-none focus:border-line-strong"
                    />
                  </div>

                  <div>
                    <label className="block text-ink-secondary font-bold uppercase mb-1.5">
                      Candidate Photo (Optional)
                    </label>
                    <div className="p-4 rounded-lg bg-elevated/50 border border-dashed border-line flex items-center gap-4">
                      {studentPhotoUrl ? (
                        /* eslint-disable-next-line @next/next/no-img-element */
                        <img src={studentPhotoUrl} alt="Preview" className="w-16 h-16 rounded-lg object-cover border border-line" />
                      ) : (
                        <div className="w-16 h-16 rounded-lg bg-canvas border border-line flex items-center justify-center text-ink-muted">
                          <Upload className="w-5 h-5" />
                        </div>
                      )}
                      <div>
                        <input type="file" accept="image/*" id="candidate-photo" onChange={handlePhotoUpload} className="hidden" />
                        <label
                          htmlFor="candidate-photo"
                          className="cursor-pointer inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-surface border border-line text-ink font-semibold"
                        >
                          <Upload className="w-3.5 h-3.5 text-accent-gold" />
                          <span>Choose Photo</span>
                        </label>
                      </div>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full py-3.5 px-6 rounded-lg bg-forest hover:opacity-95 text-white font-bold text-xs uppercase tracking-widest transition flex items-center justify-center gap-2 disabled:opacity-50"
                  >
                    <Lock className="w-4 h-4" />
                    <span>{submitting ? t('checkout.submitting') : t('checkout.submitProof')}</span>
                  </button>
                </form>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function CheckoutPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-canvas flex items-center justify-center text-ink-muted text-sm">Loading...</div>}>
      <CheckoutContent />
    </Suspense>
  );
}
