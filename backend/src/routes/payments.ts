import { Router, Request, Response } from 'express';
import prisma from '../lib/prisma';
import { validateAuthSession } from '../lib/auth';

const router = Router();

async function getCandidateRegistrationState(userId: string) {
  const [user, enrollments, payments, quizGrantCount] = await Promise.all([
    prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        isActive: true,
        iqAccess: true,
        ppdtAccess: true,
        psychAccess: true,
      },
    }),
    prisma.enrollment.findMany({
      where: { userId },
      include: { course: true },
      orderBy: { enrolledAt: 'desc' },
    }),
    prisma.payment.findMany({
      where: { userId },
      include: { course: true },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.quizAccessGrant.count({ where: { userId } }),
  ]);

  const now = new Date();
  const activeEnrollment = enrollments.find(
    (e) => e.status === 'ACTIVE' && (!e.expiresAt || new Date(e.expiresAt) > now)
  );
  const completedPayment = payments.find((p) => p.status === 'COMPLETED');
  const pendingPayment = payments.find((p) => p.status === 'PENDING_APPROVAL');
  const pendingEnrollment = enrollments.find((e) => e.status === 'PENDING');
  const hasAdminGrantedEnrollment = enrollments.some(
    (e) => Boolean(e.grantedBy) || e.status === 'ACTIVE'
  );

  const hasAdminAccess = Boolean(
    user &&
      (user.role === 'ADMIN' ||
        user.iqAccess ||
        user.ppdtAccess ||
        user.psychAccess ||
        quizGrantCount > 0 ||
        activeEnrollment ||
        completedPayment ||
        hasAdminGrantedEnrollment)
  );

  const hasPendingRegistration = Boolean(pendingPayment || pendingEnrollment);
  const canRegisterCourse = !hasAdminAccess && !hasPendingRegistration;

  const blockReason = hasAdminAccess
    ? 'ADMIN_ACCESS_GRANTED'
    : hasPendingRegistration
    ? 'ALREADY_PENDING'
    : null;

  return {
    user,
    enrollments,
    payments,
    activeEnrollment: activeEnrollment || null,
    pendingPayment: pendingPayment || null,
    pendingEnrollment: pendingEnrollment || null,
    hasAdminAccess,
    hasPendingRegistration,
    canRegisterCourse,
    blockReason,
  };
}

// POST /api/payments/manual-submit (Primary Manual bKash-Only Admission Flow)
router.post('/manual-submit', async (req: Request, res: Response) => {
  try {
    const { auth } = await validateAuthSession(req);
    if (!auth) {
      return res.status(401).json({ success: false, error: 'Authentication required. Please sign in first.' });
    }

    const {
      courseId,
      paymentMethod,
      amount,
      senderNumber,
      transactionId,
      collegeOrUniversity,
      studentRoll,
      studentPhotoUrl,
      candidatePhone,
      notes,
    } = req.body;

    if (!courseId || !senderNumber || !transactionId) {
      return res.status(400).json({
        success: false,
        error: 'Course, Sender bKash Number, and Transaction ID are required.'
      });
    }

    const normalizedMethod = String(paymentMethod || 'BKASH').trim().toUpperCase();
    if (normalizedMethod !== 'BKASH') {
      return res.status(400).json({
        success: false,
        error: 'Only bKash payments are accepted for course registration.'
      });
    }

    const regState = await getCandidateRegistrationState(auth.userId);
    if (!regState.user) {
      return res.status(404).json({ success: false, error: 'Candidate account not found.' });
    }
    if (regState.hasAdminAccess) {
      return res.status(403).json({
        success: false,
        code: 'ADMIN_ACCESS_GRANTED',
        error:
          'You already have course or module access granted by Admin. Additional course registrations are not allowed.'
      });
    }
    if (regState.hasPendingRegistration) {
      return res.status(409).json({
        success: false,
        code: 'ALREADY_PENDING',
        error:
          'You have already submitted a course registration awaiting Admin verification. One student cannot register for multiple courses.'
      });
    }

    const course = await prisma.course.findUnique({
      where: { id: courseId }
    });

    if (!course) {
      return res.status(404).json({ success: false, error: 'Target course not found.' });
    }

    // Check if duplicate transactionId already used
    const existingTx = await prisma.payment.findUnique({
      where: { transactionId: String(transactionId).trim() }
    });
    if (existingTx) {
      return res.status(400).json({
        success: false,
        error: 'This Transaction ID (TrxID) has already been submitted. Please check your transaction details.'
      });
    }

    const invoiceNumber = `INV-${Date.now().toString().slice(-6)}-${Math.floor(100 + Math.random() * 900)}`;

    // Create payment in PENDING_APPROVAL status (bKash only)
    const payment = await prisma.payment.create({
      data: {
        userId: auth.userId,
        courseId: course.id,
        amount: Number(amount) || course.discountPrice,
        currency: 'BDT',
        paymentMethod: 'BKASH',
        transactionId: String(transactionId).trim(),
        invoiceNumber,
        status: 'PENDING_APPROVAL',
        senderNumber: String(senderNumber).trim(),
        collegeOrUniversity: collegeOrUniversity ? String(collegeOrUniversity).trim() : null,
        studentRoll: studentRoll ? String(studentRoll).trim() : null,
        studentPhotoUrl: studentPhotoUrl || null,
        notes: notes ? String(notes).trim() : null,
      }
    });

    // Create pending enrollment
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + course.validityDays);

    await prisma.enrollment.create({
      data: {
        userId: auth.userId,
        courseId: course.id,
        status: 'PENDING',
        expiresAt,
        paymentId: payment.id,
      }
    });

    // Update user's profile and phone/avatar if provided
    if (collegeOrUniversity || studentRoll || studentPhotoUrl || candidatePhone) {
      await prisma.user.update({
        where: { id: auth.userId },
        data: {
          phone: candidatePhone || undefined,
          avatarUrl: studentPhotoUrl || undefined,
        }
      });

      await prisma.studentProfile.upsert({
        where: { userId: auth.userId },
        update: {
          collegeOrUniversity: collegeOrUniversity || undefined,
          studentRoll: studentRoll || undefined,
          studentPhotoUrl: studentPhotoUrl || undefined,
        },
        create: {
          userId: auth.userId,
          collegeOrUniversity: collegeOrUniversity || null,
          studentRoll: studentRoll || null,
          studentPhotoUrl: studentPhotoUrl || null,
          preparationGoal: `Preparing for Bangladesh ${course.targetForce || 'Armed Forces'} Officer Commission`,
        }
      });
    }

    // Create notification for candidate
    await prisma.notification.create({
      data: {
        userId: auth.userId,
        title: `bKash Registration Submitted: ${course.title}`,
        message: `Your bKash payment of ৳${payment.amount} (TrxID: ${payment.transactionId}) has been received and is awaiting Admin verification.`,
        type: 'PAYMENT',
        level: 'info',
        actionUrl: '/dashboard',
        actionLabel: 'View Dashboard',
      }
    });

    // Notify all active Admins in real time in Admin Dashboard
    const admins = await prisma.user.findMany({
      where: { role: 'ADMIN', isActive: true },
      select: { id: true },
    });
    if (admins.length > 0) {
      await prisma.notification.createMany({
        data: admins.map((adm) => ({
          userId: adm.id,
          title: `New bKash Course Registration: ${course.title}`,
          message: `${regState.user!.name} (${regState.user!.email}) submitted ৳${payment.amount} via bKash · Sender: ${payment.senderNumber} · TrxID: ${payment.transactionId}`,
          type: 'PAYMENT',
          level: 'warning',
          actionUrl: '/admin?tab=access',
          actionLabel: 'Review Payment',
        })),
      });
    }

    return res.status(201).json({
      success: true,
      message: 'bKash registration submitted successfully. Awaiting Admin approval.',
      payment: {
        id: payment.id,
        invoiceNumber: payment.invoiceNumber,
        amount: payment.amount,
        status: payment.status,
        paymentMethod: payment.paymentMethod,
        courseTitle: course.title,
        transactionId: payment.transactionId
      }
    });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

// GET /api/payments/my-status (Candidate Status & Eligibility Check)
router.get('/my-status', async (req: Request, res: Response) => {
  try {
    const { auth } = await validateAuthSession(req);
    if (!auth) {
      return res.status(401).json({ success: false, error: 'Unauthorized' });
    }

    const regState = await getCandidateRegistrationState(auth.userId);

    return res.json({
      success: true,
      hasActiveCourse: Boolean(regState.activeEnrollment),
      hasAdminAccess: regState.hasAdminAccess,
      hasPendingRegistration: regState.hasPendingRegistration,
      canRegisterCourse: regState.canRegisterCourse,
      blockReason: regState.blockReason,
      activeEnrollment: regState.activeEnrollment,
      pendingPayment: regState.pendingPayment,
      pendingEnrollment: regState.pendingEnrollment,
      allPayments: regState.payments,
      allEnrollments: regState.enrollments
    });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

// POST /api/payments/initiate (Legacy sandbox initiation - enforces bKash-only & single-course eligibility)
router.post('/initiate', async (req: Request, res: Response) => {
  try {
    const { auth } = await validateAuthSession(req);
    if (!auth) {
      return res.status(401).json({ success: false, error: 'Please login to enroll in this course.' });
    }

    const { courseId, paymentMethod, customerPhone } = req.body;
    if (!courseId) {
      return res.status(400).json({ success: false, error: 'Course is required.' });
    }
    const normalizedMethod = String(paymentMethod || 'BKASH').trim().toUpperCase();
    if (normalizedMethod !== 'BKASH') {
      return res.status(400).json({ success: false, error: 'Only bKash payment is supported.' });
    }

    const regState = await getCandidateRegistrationState(auth.userId);
    if (regState.hasAdminAccess) {
      return res.status(403).json({
        success: false,
        code: 'ADMIN_ACCESS_GRANTED',
        error: 'You already have course or module access granted by Admin. Additional registrations are not allowed.'
      });
    }
    if (regState.hasPendingRegistration) {
      return res.status(409).json({
        success: false,
        code: 'ALREADY_PENDING',
        error: 'You already have a pending course registration awaiting Admin approval.'
      });
    }

    const course = await prisma.course.findUnique({
      where: { id: courseId }
    });

    if (!course) {
      return res.status(404).json({ success: false, error: 'Course does not exist.' });
    }

    const invoiceNumber = `INV-${Date.now().toString().slice(-6)}-${Math.floor(100 + Math.random() * 900)}`;

    const payment = await prisma.payment.create({
      data: {
        userId: auth.userId,
        courseId: course.id,
        amount: course.discountPrice,
        currency: 'BDT',
        paymentMethod: 'BKASH',
        invoiceNumber,
        status: 'PENDING',
        senderNumber: customerPhone || null
      }
    });

    return res.json({
      success: true,
      paymentId: payment.id,
      invoiceNumber,
      amount: course.discountPrice,
      courseTitle: course.title,
      paymentMethod: 'BKASH',
      gatewayUrl: `/checkout?courseId=${course.id}`,
    });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

export default router;
