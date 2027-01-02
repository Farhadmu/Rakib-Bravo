import express, { Router, Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import prisma, { containsInsensitive } from '../lib/prisma';
import { extractAuthUser, hashPassword } from '../lib/auth';
import crypto from 'crypto';

const GALLERY_UPLOAD_DIR = path.join(process.cwd(), 'uploads', 'gallery');
fs.mkdirSync(GALLERY_UPLOAD_DIR, { recursive: true });

const router = Router();

function requireAdmin(req: Request, res: Response) {
  const auth = extractAuthUser(req);
  if (!auth || auth.role !== 'ADMIN') {
    res.status(403).json({ success: false, error: 'Admin authorization required.' });
    return null;
  }
  return auth;
}

// ========================================================
// 1. OVERVIEW STATS
// ========================================================
router.get('/stats', async (req: Request, res: Response) => {
  try {
    const auth = requireAdmin(req, res);
    if (!auth) return;

    const [
      totalStudents,
      activeStudents,
      totalCourses,
      activeGrants,
      pendingRegistrations,
      unreadAdminNotifs,
      totalQuizzes,
      totalQuestions,
      openDoubts,
      unresolvedAlerts,
      totalAttempts,
      totalBranches,
      totalPastPapers,
      totalFeatures,
      recentPayments,
      recentQuizzes,
      recentCourses,
      recentDoubts
    ] = await Promise.all([
      prisma.user.count({ where: { role: { not: 'ADMIN' } } }),
      prisma.user.count({ where: { role: { not: 'ADMIN' }, isActive: true } }),
      prisma.course.count(),
      prisma.enrollment.count({
        where: {
          status: 'ACTIVE',
          OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }]
        }
      }),
      prisma.payment.count({ where: { status: 'PENDING_APPROVAL' } }),
      prisma.notification.count({ where: { userId: auth.userId, isRead: false } }),
      prisma.examCategory.count(),
      prisma.question.count(),
      prisma.questionDoubt.count({ where: { isResolved: false } }),
      prisma.securityAlert.count({ where: { isResolved: false } }),
      prisma.examAttempt.count({ where: { isSubmitted: true } }),
      prisma.branch.count(),
      prisma.pastPaper.count(),
      prisma.feature.count(),
      prisma.payment.findMany({
        where: { status: 'PENDING_APPROVAL' },
        include: {
          user: { select: { name: true, email: true } },
          course: { select: { title: true } }
        },
        orderBy: { createdAt: 'desc' },
        take: 5
      }),
      prisma.examCategory.findMany({
        orderBy: [{ order: 'desc' }, { name: 'asc' }],
        take: 10,
        select: { id: true, name: true, order: true }
      }),
      prisma.course.findMany({
        orderBy: { updatedAt: 'desc' },
        take: 4,
        select: { id: true, title: true, updatedAt: true }
      }),
      prisma.questionDoubt.findMany({
        orderBy: { createdAt: 'desc' },
        take: 4,
        select: { id: true, message: true, createdAt: true }
      })
    ]);

    return res.json({
      success: true,
      stats: {
        totalStudents,
        activeStudents,
        totalCourses,
        activeGrants,
        pendingRegistrations,
        unreadAdminNotifs,
        totalQuizzes,
        totalQuestions,
        openDoubts,
        unresolvedAlerts,
        totalAttempts,
        totalBranches,
        totalPastPapers,
        totalFeatures
      },
      recentActions: [
        ...recentPayments.map((p) => ({
          type: 'Registration',
          id: p.id,
          label: `${p.user?.name || 'Candidate'} → ${p.course?.title || 'Course'} (bKash ৳${p.amount})`
        })),
        ...recentQuizzes.map((q) => ({ type: 'Quiz', id: q.id, label: q.name })),
        ...recentCourses.map((c) => ({ type: 'Course', id: c.id, label: c.title })),
        ...recentDoubts.map((d) => ({ type: 'Doubt', id: d.id, label: d.message.slice(0, 48) }))
      ]
    });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

// ========================================================
// 2. USERS / STUDENTS MANAGEMENT (from accounts/admin.py)
// ========================================================
router.get('/students', async (req: Request, res: Response) => {
  try {
    const auth = requireAdmin(req, res);
    if (!auth) return;

    const { q, status } = req.query;
    const where: any = {};
    if (status === 'ACTIVE') where.isActive = true;
    if (status === 'BANNED') where.isActive = false;

    if (q) {
      const s = String(q).trim();
      where.OR = [
        { name: containsInsensitive(s) },
        { email: containsInsensitive(s) },
        { phone: containsInsensitive(s) }
      ];
    }

    const users = await prisma.user.findMany({
      where,
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        role: true,
        isActive: true,
        createdAt: true,
        lastLoginAt: true,
        targetForce: true,
        avatarUrl: true,
        iqAccess: true,
        ppdtAccess: true,
        psychAccess: true,
        activeSessions: {
          select: { id: true, deviceName: true, ipAddress: true, lastSeenAt: true },
          orderBy: { lastSeenAt: 'desc' }
        },
        studentProfile: {
          select: {
            collegeOrUniversity: true,
            studentRoll: true,
            batchNumber: true
          }
        },
        enrollments: {
          include: {
            course: { select: { id: true, title: true, slug: true } }
          },
          orderBy: { enrolledAt: 'desc' }
        },
        quizGrants: {
          include: {
            category: { select: { id: true, name: true } }
          }
        },
        _count: {
          select: {
            examAttempts: { where: { isSubmitted: true } },
            devices: true,
            questionDoubts: true
          }
        }
      },
      orderBy: { createdAt: 'desc' }
    });

    return res.json({ success: true, students: users, users });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

// Add user directly from Admin (+ Add User)
router.post('/students', async (req: Request, res: Response) => {
  try {
    const auth = requireAdmin(req, res);
    if (!auth) return;

    const { name, email, password, phone, role, targetForce, isActive, iqAccess, ppdtAccess, psychAccess } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ success: false, error: 'Name, email, and password are required.' });
    }
    const normalizedEmail = String(email).trim().toLowerCase();
    const existing = await prisma.user.findUnique({ where: { email: normalizedEmail } });
    if (existing) {
      return res.status(409).json({ success: false, error: 'Email already exists.' });
    }

    const passwordHash = await hashPassword(String(password));
    const created = await prisma.user.create({
      data: {
        name: String(name).trim(),
        email: normalizedEmail,
        passwordHash,
        phone: phone || null,
        role: role || 'CANDIDATE',
        targetForce: targetForce || 'ARMY',
        iqAccess: Boolean(iqAccess),
        ppdtAccess: Boolean(ppdtAccess),
        psychAccess: Boolean(psychAccess),
        isActive: isActive !== undefined ? Boolean(isActive) : true
      },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        role: true,
        isActive: true,
        iqAccess: true,
        ppdtAccess: true,
        psychAccess: true,
        createdAt: true
      }
    });

    return res.status(201).json({ success: true, message: `Created account for ${created.name}.`, user: created });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

// Edit user (+ Change User)
router.put('/students/:id', async (req: Request, res: Response) => {
  try {
    const auth = requireAdmin(req, res);
    if (!auth) return;

    const { name, phone, role, targetForce, isActive, password, collegeOrUniversity, iqAccess, ppdtAccess, psychAccess } = req.body;
    const data: any = {
      name: name ? String(name).trim() : undefined,
      phone: phone !== undefined ? phone || null : undefined,
      role: role || undefined,
      targetForce: targetForce || undefined,
      isActive: isActive !== undefined ? Boolean(isActive) : undefined,
      iqAccess: iqAccess !== undefined ? Boolean(iqAccess) : undefined,
      ppdtAccess: ppdtAccess !== undefined ? Boolean(ppdtAccess) : undefined,
      psychAccess: psychAccess !== undefined ? Boolean(psychAccess) : undefined
    };
    if (password !== undefined && String(password).trim() !== '') {
      if (String(password).trim().length < 6) {
        return res.status(400).json({ success: false, error: 'Password must be at least 6 characters.' });
      }
      data.passwordHash = await hashPassword(String(password).trim());
    }
    if (collegeOrUniversity !== undefined) {
      const cleanCollege = String(collegeOrUniversity).trim() || null;
      data.studentProfile = {
        upsert: {
          create: { collegeOrUniversity: cleanCollege },
          update: { collegeOrUniversity: cleanCollege }
        }
      };
    }

    const updated = await prisma.user.update({
      where: { id: req.params.id },
      data,
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        role: true,
        isActive: true,
        targetForce: true,
        avatarUrl: true,
        iqAccess: true,
        ppdtAccess: true,
        psychAccess: true,
        activeSessions: {
          select: { id: true, deviceName: true, ipAddress: true, lastSeenAt: true },
          orderBy: { lastSeenAt: 'desc' }
        },
        studentProfile: { select: { collegeOrUniversity: true } }
      }
    });

    return res.json({ success: true, message: `Updated ${updated.name}.`, user: updated });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

// Reset candidate password directly from Admin Command Desk
router.post('/students/:id/reset-password', async (req: Request, res: Response) => {
  try {
    const auth = requireAdmin(req, res);
    if (!auth) return;

    const { newPassword } = req.body || {};
    const clean = typeof newPassword === 'string' ? newPassword.trim() : '';
    if (clean.length < 6) {
      return res.status(400).json({
        success: false,
        error: 'New password must be at least 6 characters.'
      });
    }

    const existing = await prisma.user.findUnique({
      where: { id: req.params.id },
      select: { id: true, name: true, email: true }
    });
    if (!existing) {
      return res.status(404).json({ success: false, error: 'Candidate account not found.' });
    }

    const passwordHash = await hashPassword(clean);
    await prisma.user.update({
      where: { id: req.params.id },
      data: { passwordHash }
    });

    return res.json({
      success: true,
      message: `Password updated for ${existing.name} (${existing.email}).`
    });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

// Grant / Revoke granular ISSB Course permissions (IQ / PPDT / Psychology Test)
router.post('/students/:id/issb-access', async (req: Request, res: Response) => {
  try {
    const auth = requireAdmin(req, res);
    if (!auth) return;

    const existing = await prisma.user.findUnique({
      where: { id: req.params.id },
      select: { id: true, name: true, email: true, iqAccess: true, ppdtAccess: true, psychAccess: true }
    });
    if (!existing) {
      return res.status(404).json({ success: false, error: 'Candidate account not found.' });
    }

    const { iqAccess, ppdtAccess, psychAccess, grantAll, revokeAll } = req.body || {};
    let nextIq = iqAccess !== undefined ? Boolean(iqAccess) : existing.iqAccess;
    let nextPpdt = ppdtAccess !== undefined ? Boolean(ppdtAccess) : existing.ppdtAccess;
    let nextPsych = psychAccess !== undefined ? Boolean(psychAccess) : existing.psychAccess;

    if (grantAll === true) {
      nextIq = true;
      nextPpdt = true;
      nextPsych = true;
    } else if (revokeAll === true) {
      nextIq = false;
      nextPpdt = false;
      nextPsych = false;
    }

    const updated = await prisma.user.update({
      where: { id: req.params.id },
      data: {
        iqAccess: nextIq,
        ppdtAccess: nextPpdt,
        psychAccess: nextPsych
      },
      select: {
        id: true,
        name: true,
        email: true,
        iqAccess: true,
        ppdtAccess: true,
        psychAccess: true
      }
    });

    const unlockedNames: string[] = [];
    if (nextIq) unlockedNames.push('IQ (Verbal & Non-Verbal)');
    if (nextPpdt) unlockedNames.push('PPDT Studio');
    if (nextPsych) unlockedNames.push('Psychology Test');

    await prisma.notification.create({
      data: {
        userId: updated.id,
        title: unlockedNames.length > 0 ? 'ISSB Course Access Updated' : 'ISSB Course Access Revoked',
        message:
          unlockedNames.length > 0
            ? `Admin HQ has enabled the following modules on your portal: ${unlockedNames.join(', ')}.`
            : 'Your ISSB Course module access has been locked by Admin HQ.',
        type: 'INFO',
        level: unlockedNames.length > 0 ? 'success' : 'warning',
        actionUrl: '/dashboard',
        actionLabel: 'Open Dashboard'
      }
    });

    return res.json({
      success: true,
      message:
        unlockedNames.length > 0
          ? `ISSB Access for ${updated.name}: ${unlockedNames.join(', ')}`
          : `All ISSB Course modules locked for ${updated.name}.`,
      user: updated
    });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

// Ban user (block login — never self)
router.post('/students/:id/ban', async (req: Request, res: Response) => {
  try {
    const auth = requireAdmin(req, res);
    if (!auth) return;

    if (req.params.id === auth.userId) {
      return res.status(400).json({ success: false, error: 'You cannot ban your own account.' });
    }

    const user = await prisma.user.update({
      where: { id: req.params.id },
      data: { isActive: false }
    });

    return res.json({ success: true, message: `Banned ${user.name}.`, user });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

// Unban user (restore login)
router.post('/students/:id/unban', async (req: Request, res: Response) => {
  try {
    const auth = requireAdmin(req, res);
    if (!auth) return;

    const user = await prisma.user.update({
      where: { id: req.params.id },
      data: { isActive: true }
    });

    return res.json({ success: true, message: `Unbanned ${user.name}.`, user });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

// Grant access to ALL active quizzes
router.post('/students/:id/grant-all-quizzes', async (req: Request, res: Response) => {
  try {
    const auth = requireAdmin(req, res);
    if (!auth) return;

    const quizzes = await prisma.examCategory.findMany({
      where: { isActive: true },
      select: { id: true }
    });

    const existingGrants = await prisma.quizAccessGrant.findMany({
      where: { userId: req.params.id },
      select: { categoryId: true }
    });
    const grantedSet = new Set(existingGrants.map((g) => g.categoryId));
    const missingQuizzes = quizzes.filter((q) => !grantedSet.has(q.id));

    if (missingQuizzes.length > 0) {
      await prisma.quizAccessGrant.createMany({
        data: missingQuizzes.map((q) => ({
          userId: req.params.id,
          categoryId: q.id
        }))
      });
    }

    return res.json({
      success: true,
      message: `Granted access to all ${quizzes.length} active question banks.`
    });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

// Revoke ALL course access for a user
router.post('/students/:id/revoke-all-courses', async (req: Request, res: Response) => {
  try {
    const auth = requireAdmin(req, res);
    if (!auth) return;

    const result = await prisma.enrollment.updateMany({
      where: { userId: req.params.id, status: 'ACTIVE' },
      data: { status: 'SUSPENDED', revokedAt: new Date() }
    });

    return res.json({
      success: true,
      message: `Revoked ${result.count} active course grant(s).`
    });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

// Grant course directly to a user (supports unlimited or expiry days)
router.post('/students/:id/grant-course', async (req: Request, res: Response) => {
  try {
    const auth = requireAdmin(req, res);
    if (!auth) return;

    const { id: userId } = req.params;
    const { courseId, validityDays, note } = req.body;

    const course = await prisma.course.findUnique({ where: { id: courseId } });
    if (!course) {
      return res.status(404).json({ success: false, error: 'Course not found.' });
    }

    let expiresAt: Date | null = null;
    if (validityDays !== null && validityDays !== undefined && String(validityDays).trim() !== '' && Number(validityDays) > 0) {
      expiresAt = new Date();
      expiresAt.setDate(expiresAt.getDate() + Number(validityDays));
    }

    const existing = await prisma.enrollment.findFirst({
      where: { userId, courseId }
    });

    const enrollment = existing
      ? await prisma.enrollment.update({
          where: { id: existing.id },
          data: {
            status: 'ACTIVE',
            expiresAt,
            revokedAt: null,
            grantedBy: auth.name || auth.email,
            note: note || existing.note
          }
        })
      : await prisma.enrollment.create({
          data: {
            userId,
            courseId,
            status: 'ACTIVE',
            expiresAt,
            grantedBy: auth.name || auth.email,
            note: note || null
          }
        });

    await prisma.notification.create({
      data: {
        userId,
        title: `Course Access Granted: ${course.title}`,
        message: `You now have access to "${course.title}". Start learning from your dashboard.`,
        type: 'ENROLLMENT',
        level: 'success',
        actionUrl: `/learn/${course.slug}`,
        actionLabel: 'Open Course'
      }
    });

    return res.json({ success: true, enrollment });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

router.delete('/students/:id', async (req: Request, res: Response) => {
  try {
    const auth = requireAdmin(req, res);
    if (!auth) return;

    if (req.params.id === auth.userId) {
      return res.status(400).json({ success: false, error: 'You cannot delete your own account.' });
    }

    const target = await prisma.user.findUnique({
      where: { id: req.params.id },
      select: { id: true, name: true, email: true }
    });
    if (!target) {
      return res.status(404).json({ success: false, error: 'Candidate account not found.' });
    }

    // Clean up non-FK group memberships before deleting User (other relations cascade automatically)
    await prisma.userGroupMember.deleteMany({ where: { userId: req.params.id } });
    await prisma.user.delete({ where: { id: req.params.id } });

    return res.json({
      success: true,
      message: `Deleted candidate account ${target.name} (${target.email}).`
    });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

// ========================================================
// 3. COURSE ACCESS GRANTS (CourseAccessAdmin)
// ========================================================
router.get('/course-access', async (req: Request, res: Response) => {
  try {
    const auth = requireAdmin(req, res);
    if (!auth) return;

    const [grants, registrations] = await Promise.all([
      prisma.enrollment.findMany({
        include: {
          user: { select: { id: true, name: true, email: true, phone: true } },
          course: { select: { id: true, title: true, slug: true } }
        },
        orderBy: { enrolledAt: 'desc' }
      }),
      prisma.payment.findMany({
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
              phone: true,
              iqAccess: true,
              ppdtAccess: true,
              psychAccess: true
            }
          },
          course: {
            select: {
              id: true,
              title: true,
              slug: true,
              category: true,
              discountPrice: true,
              validityDays: true
            }
          }
        },
        orderBy: { createdAt: 'desc' }
      })
    ]);

    return res.json({ success: true, grants, registrations });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

router.post('/course-registrations/:paymentId/approve', async (req: Request, res: Response) => {
  try {
    const auth = requireAdmin(req, res);
    if (!auth) return;

    const payment = await prisma.payment.findUnique({
      where: { id: req.params.paymentId },
      include: {
        user: { select: { id: true, name: true, email: true } },
        course: true
      }
    });
    if (!payment) {
      return res.status(404).json({ success: false, error: 'Course registration payment not found.' });
    }

    const { iqAccess, ppdtAccess, psychAccess, adminRemark } = req.body || {};
    const unlockAllByDefault = payment.course?.category !== 'IQ_ONLY';
    const nextIq = iqAccess !== undefined ? Boolean(iqAccess) : true;
    const nextPpdt = ppdtAccess !== undefined ? Boolean(ppdtAccess) : unlockAllByDefault;
    const nextPsych = psychAccess !== undefined ? Boolean(psychAccess) : unlockAllByDefault;

    await prisma.payment.update({
      where: { id: payment.id },
      data: {
        status: 'COMPLETED',
        verifiedAt: new Date(),
        adminRemark: adminRemark ? String(adminRemark) : `Approved by ${auth.name || auth.email}`
      }
    });

    const expiresAt =
      payment.course?.validityDays && payment.course.validityDays > 0
        ? new Date(Date.now() + payment.course.validityDays * 86400000)
        : null;

    const existingEnrollment = await prisma.enrollment.findFirst({
      where: {
        OR: [{ paymentId: payment.id }, { userId: payment.userId, courseId: payment.courseId }]
      }
    });

    if (existingEnrollment) {
      await prisma.enrollment.update({
        where: { id: existingEnrollment.id },
        data: {
          status: 'ACTIVE',
          revokedAt: null,
          expiresAt,
          grantedBy: auth.name || auth.email,
          paymentId: payment.id,
          note: `bKash Approved · TrxID: ${payment.transactionId || payment.invoiceNumber}`
        }
      });
    } else {
      await prisma.enrollment.create({
        data: {
          userId: payment.userId,
          courseId: payment.courseId,
          status: 'ACTIVE',
          expiresAt,
          grantedBy: auth.name || auth.email,
          paymentId: payment.id,
          note: `bKash Approved · TrxID: ${payment.transactionId || payment.invoiceNumber}`
        }
      });
    }

    await prisma.user.update({
      where: { id: payment.userId },
      data: {
        iqAccess: nextIq || undefined,
        ppdtAccess: nextPpdt || undefined,
        psychAccess: nextPsych || undefined
      }
    });

    await prisma.notification.create({
      data: {
        userId: payment.userId,
        title: `Course Registration Approved: ${payment.course?.title || 'ISSB Course'}`,
        message: `Your bKash payment (TrxID: ${payment.transactionId}) has been verified and your course modules are now unlocked in your Dashboard.`,
        type: 'ENROLLMENT',
        level: 'success',
        actionUrl: '/dashboard',
        actionLabel: 'Open Dashboard'
      }
    });

    return res.json({
      success: true,
      message: `Approved bKash registration for ${payment.user?.name || 'candidate'}.`
    });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

router.post('/course-registrations/:paymentId/reject', async (req: Request, res: Response) => {
  try {
    const auth = requireAdmin(req, res);
    if (!auth) return;

    const payment = await prisma.payment.findUnique({
      where: { id: req.params.paymentId },
      include: {
        user: { select: { id: true, name: true, email: true } },
        course: true
      }
    });
    if (!payment) {
      return res.status(404).json({ success: false, error: 'Course registration payment not found.' });
    }

    const { adminRemark } = req.body || {};

    await prisma.payment.update({
      where: { id: payment.id },
      data: {
        status: 'REJECTED',
        adminRemark: adminRemark ? String(adminRemark) : `Rejected by ${auth.name || auth.email}`
      }
    });

    await prisma.enrollment.updateMany({
      where: {
        userId: payment.userId,
        status: 'PENDING',
        OR: [{ paymentId: payment.id }, { courseId: payment.courseId }]
      },
      data: {
        status: 'CANCELLED',
        revokedAt: new Date()
      }
    });

    await prisma.notification.create({
      data: {
        userId: payment.userId,
        title: `Course Payment Needs Attention: ${payment.course?.title || 'ISSB Course'}`,
        message: `Your bKash submission (TrxID: ${payment.transactionId}) could not be verified.${
          adminRemark ? ` Reason: ${adminRemark}` : ''
        } Contact Command Desk or resubmit accurate payment details.`,
        type: 'PAYMENT',
        level: 'warning',
        actionUrl: `/checkout?courseId=${payment.courseId}`,
        actionLabel: 'Check Registration'
      }
    });

    return res.json({
      success: true,
      message: `Rejected bKash registration for ${payment.user?.name || 'candidate'}.`
    });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

router.post('/course-access/:id/revoke', async (req: Request, res: Response) => {
  try {
    const auth = requireAdmin(req, res);
    if (!auth) return;

    const grant = await prisma.enrollment.update({
      where: { id: req.params.id },
      data: { status: 'SUSPENDED', revokedAt: new Date() }
    });
    return res.json({ success: true, grant });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

router.post('/course-access/:id/reactivate', async (req: Request, res: Response) => {
  try {
    const auth = requireAdmin(req, res);
    if (!auth) return;

    const grant = await prisma.enrollment.update({
      where: { id: req.params.id },
      data: { status: 'ACTIVE', revokedAt: null }
    });
    return res.json({ success: true, grant });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

router.put('/course-access/:id', async (req: Request, res: Response) => {
  try {
    const auth = requireAdmin(req, res);
    if (!auth) return;

    const { status, expiresAt, note } = req.body;
    const grant = await prisma.enrollment.update({
      where: { id: req.params.id },
      data: {
        status: status || undefined,
        expiresAt: expiresAt === null || expiresAt === '' ? null : expiresAt ? new Date(expiresAt) : undefined,
        note: note !== undefined ? note : undefined
      }
    });
    return res.json({ success: true, grant });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

// ========================================================
// 4. LESSONS CRUD (Standalone + Inside Course)
// ========================================================
router.get('/lessons', async (req: Request, res: Response) => {
  try {
    const auth = requireAdmin(req, res);
    if (!auth) return;

    const { courseId } = req.query;
    const lessons = await prisma.lesson.findMany({
      where: courseId ? { courseId: String(courseId) } : {},
      include: { course: { select: { id: true, title: true, slug: true } } },
      orderBy: [{ course: { title: 'asc' } }, { order: 'asc' }]
    });
    return res.json({ success: true, lessons });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});
router.post('/courses/:courseId/lessons', async (req: Request, res: Response) => {
  try {
    const auth = requireAdmin(req, res);
    if (!auth) return;

    const { title, order, isActive, videoUrl, bunnyVideoId } = req.body;
    if (!title) {
      return res.status(400).json({ success: false, error: 'Lesson title is required.' });
    }

    const lesson = await prisma.lesson.create({
      data: {
        courseId: req.params.courseId,
        title: String(title).trim(),
        order: Number(order) || 0,
        isActive: isActive !== undefined ? Boolean(isActive) : true,
        videoUrl: videoUrl || null,
        bunnyVideoId: bunnyVideoId || null
      }
    });

    return res.status(201).json({ success: true, lesson });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

router.put('/lessons/:id', async (req: Request, res: Response) => {
  try {
    const auth = requireAdmin(req, res);
    if (!auth) return;

    const { title, order, isActive, videoUrl, bunnyVideoId } = req.body;
    const lesson = await prisma.lesson.update({
      where: { id: req.params.id },
      data: {
        title: title ? String(title).trim() : undefined,
        order: order !== undefined ? Number(order) : undefined,
        isActive: isActive !== undefined ? Boolean(isActive) : undefined,
        videoUrl: videoUrl !== undefined ? videoUrl : undefined,
        bunnyVideoId: bunnyVideoId !== undefined ? bunnyVideoId : undefined
      }
    });

    return res.json({ success: true, lesson });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

router.delete('/lessons/:id', async (req: Request, res: Response) => {
  try {
    const auth = requireAdmin(req, res);
    if (!auth) return;

    await prisma.lesson.delete({ where: { id: req.params.id } });
    return res.json({ success: true });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

// ========================================================
// 5. QUIZZES / 10 QUESTION BANKS & ATTEMPTS (QuizAdmin)
// ========================================================
router.get('/quizzes', async (req: Request, res: Response) => {
  try {
    const auth = requireAdmin(req, res);
    if (!auth) return;

    const quizzes = await prisma.examCategory.findMany({
      include: {
        _count: { select: { questions: true, allowedStudents: true, attempts: true } },
        allowedStudents: {
          include: { user: { select: { id: true, name: true, email: true } } }
        }
      },
      orderBy: [{ order: 'asc' }, { name: 'asc' }]
    });

    const sorted = [...quizzes].sort((a, b) => {
      if (a.order !== b.order) return a.order - b.order;
      return a.name.localeCompare(b.name, undefined, { numeric: true });
    });

    return res.json({ success: true, quizzes: sorted });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

router.post('/quizzes', async (req: Request, res: Response) => {
  try {
    const auth = requireAdmin(req, res);
    if (!auth) return;

    const { name, description, quizType, durationMinutes, isFree, isRestricted, isActive, order } = req.body;
    if (!name) {
      return res.status(400).json({ success: false, error: 'Quiz title is required.' });
    }
    const slug = String(name).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') + '-' + Date.now().toString().slice(-4);

    const quiz = await prisma.examCategory.create({
      data: {
        name: String(name).trim(),
        slug,
        description: description || '',
        quizType: quizType || 'IQ',
        durationMinutes: Number(durationMinutes) || 30,
        isFree: Boolean(isFree),
        isRestricted: Boolean(isRestricted),
        isActive: isActive !== undefined ? Boolean(isActive) : true,
        order: Number(order) || 0
      }
    });

    return res.status(201).json({ success: true, quiz });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

router.put('/quizzes/:id', async (req: Request, res: Response) => {
  try {
    const auth = requireAdmin(req, res);
    if (!auth) return;

    const { name, description, quizType, durationMinutes, isFree, isRestricted, isActive, order } = req.body;
    const quiz = await prisma.examCategory.update({
      where: { id: req.params.id },
      data: {
        name: name ? String(name).trim() : undefined,
        description: description !== undefined ? description : undefined,
        quizType: quizType || undefined,
        durationMinutes: durationMinutes !== undefined ? Number(durationMinutes) : undefined,
        isFree: isFree !== undefined ? Boolean(isFree) : undefined,
        isRestricted: isRestricted !== undefined ? Boolean(isRestricted) : undefined,
        isActive: isActive !== undefined ? Boolean(isActive) : undefined,
        order: order !== undefined ? Number(order) : undefined
      }
    });

    return res.json({ success: true, quiz });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

router.delete('/quizzes/:id', async (req: Request, res: Response) => {
  try {
    const auth = requireAdmin(req, res);
    if (!auth) return;

    await prisma.examCategory.delete({ where: { id: req.params.id } });
    return res.json({ success: true });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

router.post('/quizzes/:id/allowed-students', async (req: Request, res: Response) => {
  try {
    const auth = requireAdmin(req, res);
    if (!auth) return;

    const { userId } = req.body;
    if (!userId) return res.status(400).json({ success: false, error: 'userId required.' });

    await prisma.quizAccessGrant.upsert({
      where: { userId_categoryId: { userId, categoryId: req.params.id } },
      update: {},
      create: { userId, categoryId: req.params.id }
    });

    return res.json({ success: true });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

router.delete('/quizzes/:id/allowed-students/:userId', async (req: Request, res: Response) => {
  try {
    const auth = requireAdmin(req, res);
    if (!auth) return;

    await prisma.quizAccessGrant.deleteMany({
      where: { categoryId: req.params.id, userId: req.params.userId }
    });
    return res.json({ success: true });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

router.get('/attempts', async (req: Request, res: Response) => {
  try {
    const auth = requireAdmin(req, res);
    if (!auth) return;

    const attempts = await prisma.examAttempt.findMany({
      where: { isSubmitted: true },
      include: {
        user: { select: { id: true, name: true, email: true } },
        category: { select: { id: true, name: true } }
      },
      orderBy: { completedAt: 'desc' },
      take: 100
    });

    return res.json({ success: true, attempts });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

// ========================================================
// 6. QUESTION DOUBTS (QuestionDoubtAdmin)
// ========================================================
router.get('/doubts', async (req: Request, res: Response) => {
  try {
    const auth = requireAdmin(req, res);
    if (!auth) return;

    const { status } = req.query;
    const where: any = {};
    if (status === 'OPEN') where.isResolved = false;
    if (status === 'RESOLVED') where.isResolved = true;

    const doubts = await prisma.questionDoubt.findMany({
      where,
      include: {
        user: { select: { id: true, name: true, email: true } },
        question: {
          include: {
            category: { select: { id: true, name: true } },
            options: { orderBy: { key: 'asc' } }
          }
        }
      },
      orderBy: [{ isResolved: 'asc' }, { createdAt: 'desc' }]
    });

    return res.json({ success: true, doubts });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

router.post('/doubts/:id/reply', async (req: Request, res: Response) => {
  try {
    const auth = requireAdmin(req, res);
    if (!auth) return;

    const reply = String(req.body?.adminReply || '').trim();
    if (!reply) {
      return res.status(400).json({ success: false, error: 'Reply cannot be empty.' });
    }

    const doubt = await prisma.questionDoubt.update({
      where: { id: req.params.id },
      data: {
        adminReply: reply,
        repliedBy: auth.name || auth.email,
        repliedAt: new Date(),
        isResolved: true
      }
    });

    await prisma.notification.create({
      data: {
        userId: doubt.userId,
        title: 'Reply to your question doubt',
        message: reply,
        type: 'INFO',
        level: 'info',
        actionUrl: '/dashboard?tab=doubts',
        actionLabel: 'View Reply'
      }
    });

    return res.json({ success: true, doubt });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

router.post('/doubts/:id/resolve', async (req: Request, res: Response) => {
  try {
    const auth = requireAdmin(req, res);
    if (!auth) return;

    const optionalReply = String(req.body?.adminReply || '').trim();
    const doubt = await prisma.questionDoubt.update({
      where: { id: req.params.id },
      data: {
        isResolved: true,
        ...(optionalReply
          ? {
              adminReply: optionalReply,
              repliedBy: auth.name || auth.email,
              repliedAt: new Date()
            }
          : {})
      }
    });

    await prisma.notification.create({
      data: {
        userId: doubt.userId,
        title: 'Your doubt has been marked resolved',
        message: optionalReply || doubt.adminReply || 'An instructor has reviewed and resolved your doubt.',
        type: 'INFO',
        level: 'info',
        actionUrl: '/dashboard?tab=doubts',
        actionLabel: 'View Doubts'
      }
    });

    return res.json({ success: true, doubt });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

// ========================================================
// 7. NOTIFICATIONS COMPOSER (NotificationAdmin)
// ========================================================
router.get('/notifications', async (req: Request, res: Response) => {
  try {
    const auth = requireAdmin(req, res);
    if (!auth) return;

    const notifications = await prisma.notification.findMany({
      include: {
        user: { select: { id: true, name: true, email: true, role: true } }
      },
      orderBy: { createdAt: 'desc' },
      take: 80
    });

    return res.json({ success: true, notifications });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

router.post('/notifications/send', async (req: Request, res: Response) => {
  try {
    const auth = requireAdmin(req, res);
    if (!auth) return;

    const { title, message, level, audience, role, userIds, actionUrl, actionLabel } = req.body;
    if (!title || !message) {
      return res.status(400).json({ success: false, error: 'Title and message are required.' });
    }

    let targets: { id: string }[] = [];
    if (audience === 'SPECIFIC' && Array.isArray(userIds) && userIds.length > 0) {
      targets = await prisma.user.findMany({
        where: { id: { in: userIds }, isActive: true },
        select: { id: true }
      });
    } else if (audience === 'ROLE' && role) {
      targets = await prisma.user.findMany({
        where: { role: String(role), isActive: true },
        select: { id: true }
      });
    } else {
      targets = await prisma.user.findMany({
        where: { isActive: true },
        select: { id: true }
      });
    }

    if (targets.length > 0) {
      await prisma.notification.createMany({
        data: targets.map((t) => ({
          userId: t.id,
          title: String(title).trim(),
          message: String(message).trim(),
          type: String(level || 'info').toUpperCase(),
          level: level || 'info',
          actionUrl: actionUrl || null,
          actionLabel: actionLabel || null
        }))
      });
    }

    return res.json({ success: true, count: targets.length });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

// ========================================================
// 8. SECURITY DEVICES & ALERTS (security/admin.py)
// ========================================================
router.get('/security', async (req: Request, res: Response) => {
  try {
    const auth = requireAdmin(req, res);
    if (!auth) return;

    const [devices, alerts] = await Promise.all([
      prisma.device.findMany({
        include: { user: { select: { id: true, name: true, email: true } } },
        orderBy: { lastSeen: 'desc' }
      }),
      prisma.securityAlert.findMany({
        include: { user: { select: { id: true, name: true, email: true } } },
        orderBy: [{ isResolved: 'asc' }, { createdAt: 'desc' }]
      })
    ]);

    return res.json({ success: true, devices, alerts });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

router.post('/devices/:id/toggle-block', async (req: Request, res: Response) => {
  try {
    const auth = requireAdmin(req, res);
    if (!auth) return;

    const existing = await prisma.device.findUnique({ where: { id: req.params.id } });
    if (!existing) return res.status(404).json({ success: false, error: 'Device not found.' });

    const updated = await prisma.device.update({
      where: { id: existing.id },
      data: { isBlocked: !existing.isBlocked }
    });
    return res.json({ success: true, device: updated });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

router.post('/notifications/:id/toggle-read', async (req: Request, res: Response) => {
  try {
    const auth = requireAdmin(req, res);
    if (!auth) return;

    const existing = await prisma.notification.findUnique({ where: { id: req.params.id } });
    if (!existing) return res.status(404).json({ success: false, error: 'Notification not found.' });

    const notification = await prisma.notification.update({
      where: { id: existing.id },
      data: { isRead: !existing.isRead }
    });
    return res.json({ success: true, notification });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

router.delete('/notifications/:id', async (req: Request, res: Response) => {
  try {
    const auth = requireAdmin(req, res);
    if (!auth) return;

    await prisma.notification.delete({ where: { id: req.params.id } });
    return res.json({ success: true });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

router.post('/devices', async (req: Request, res: Response) => {
  try {
    const auth = requireAdmin(req, res);
    if (!auth) return;

    const { userId, deviceId, lastIp, userAgent, isBlocked } = req.body;
    if (!userId || !deviceId) {
      return res.status(400).json({ success: false, error: 'userId and deviceId are required.' });
    }
    const device = await prisma.device.upsert({
      where: { userId_deviceId: { userId, deviceId: String(deviceId).trim() } },
      update: { lastIp: lastIp || undefined, userAgent: userAgent || undefined, isBlocked: Boolean(isBlocked) },
      create: {
        userId,
        deviceId: String(deviceId).trim(),
        lastIp: lastIp || null,
        userAgent: userAgent || 'Admin Assigned',
        isBlocked: Boolean(isBlocked)
      }
    });
    return res.status(201).json({ success: true, device });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

router.delete('/devices/:id', async (req: Request, res: Response) => {
  try {
    const auth = requireAdmin(req, res);
    if (!auth) return;

    await prisma.device.delete({ where: { id: req.params.id } });
    return res.json({ success: true });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

router.post('/security-alerts/:id/resolve', async (req: Request, res: Response) => {
  try {
    const auth = requireAdmin(req, res);
    if (!auth) return;

    const alert = await prisma.securityAlert.update({
      where: { id: req.params.id },
      data: {
        isResolved: true,
        resolvedBy: auth.name || auth.email,
        resolvedAt: new Date()
      }
    });
    return res.json({ success: true, alert });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

// ========================================================
// 9. SITE CONTENT & CMS (SiteSettings, Testimonials, FAQs, Features, Branches, PastPapers)
// ========================================================
router.get('/cms', async (req: Request, res: Response) => {
  try {
    const [content, testimonials, faqs, features, branches, pastPapers] = await Promise.all([
      prisma.homepageContent.findUnique({ where: { id: 'default-homepage' } }),
      prisma.testimonial.findMany({ orderBy: { createdAt: 'desc' } }),
      prisma.faqItem.findMany({ orderBy: { orderIndex: 'asc' } }),
      prisma.feature.findMany({ orderBy: { order: 'asc' } }),
      prisma.branch.findMany({ include: { _count: { select: { papers: true } } }, orderBy: [{ order: 'asc' }, { name: 'asc' }] }),
      prisma.pastPaper.findMany({ include: { branch: { select: { id: true, name: true, slug: true } } }, orderBy: [{ year: 'desc' }, { order: 'asc' }] })
    ]);
    return res.json({ success: true, content, testimonials, faqs, features, branches, pastPapers });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

router.put('/cms', async (req: Request, res: Response) => {
  try {
    const auth = requireAdmin(req, res);
    if (!auth) return;

    const body = req.body;
    const parsedTarget =
      body.countdownTarget && String(body.countdownTarget).trim() !== ''
        ? new Date(body.countdownTarget)
        : null;

    const dataFields = {
      siteName: body.siteName ?? 'Bravo Academy',
      motto: body.motto ?? 'BANGLADESH DEFENSE FORCES · SELECTION ACADEMY',
      heroTitle: body.heroTitle ?? 'YOUR DEFENSE JOURNEY STARTS HERE',
      heroSubtitle: body.heroSubtitle ?? 'Complete ISSB Preparation for Army, Navy & Air Force Officer Candidates.',
      primaryCtaText: body.primaryCtaText ?? 'START IQ PRACTICE',
      primaryCtaLink: body.primaryCtaLink ?? '/exam/iq',
      secondaryCtaText: body.secondaryCtaText ?? 'EXPLORE COURSES',
      secondaryCtaLink: body.secondaryCtaLink ?? '/courses',
      announcementText: body.announcementText ?? '',
      countdownTitle: body.countdownTitle || null,
      countdownTarget: parsedTarget,
      whatsappNumber: body.whatsappNumber || null,
      whatsappGroup1Name: body.whatsappGroup1Name ?? 'Preliminary Group',
      whatsappGroup1Link: body.whatsappGroup1Link || null,
      whatsappGroup1MembersOnly: Boolean(body.whatsappGroup1MembersOnly),
      whatsappGroup2Name: body.whatsappGroup2Name ?? 'Bravo Academy ISSB Community',
      whatsappGroup2Link: body.whatsappGroup2Link || null,
      whatsappGroup2MembersOnly: Boolean(body.whatsappGroup2MembersOnly),
      facebookLink: body.facebookLink || null,
      youtubeLink: body.youtubeLink || null,
      founderName: body.founderName || null,
      founderTitle: body.founderTitle ?? 'Founder & Main Instructor',
      founderPhoto: body.founderPhoto || null,
      founderBio: body.founderBio || null
    };

    const updated = await prisma.homepageContent.upsert({
      where: { id: 'default-homepage' },
      update: dataFields,
      create: {
        id: 'default-homepage',
        ...dataFields
      }
    });

    return res.json({ success: true, content: updated });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

// Testimonials CRUD
router.post('/testimonials', async (req: Request, res: Response) => {
  try {
    const auth = requireAdmin(req, res);
    if (!auth) return;
    const { candidateName, forceSelected, cadetCourse, reviewText, rating, isFeatured, isActive } = req.body;
    const item = await prisma.testimonial.create({
      data: {
        candidateName,
        forceSelected: forceSelected || 'Bangladesh Army',
        cadetCourse: cadetCourse || '',
        reviewText: reviewText || '',
        rating: Number(rating) || 5,
        isFeatured: isFeatured !== undefined ? Boolean(isFeatured) : true,
        isActive: isActive !== undefined ? Boolean(isActive) : true
      }
    });
    return res.status(201).json({ success: true, item });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

router.put('/testimonials/:id', async (req: Request, res: Response) => {
  try {
    const auth = requireAdmin(req, res);
    if (!auth) return;
    const { candidateName, forceSelected, cadetCourse, reviewText, rating, isFeatured, isActive } = req.body;
    const item = await prisma.testimonial.update({
      where: { id: req.params.id },
      data: {
        candidateName: candidateName ?? undefined,
        forceSelected: forceSelected ?? undefined,
        cadetCourse: cadetCourse ?? undefined,
        reviewText: reviewText ?? undefined,
        rating: rating !== undefined ? Number(rating) : undefined,
        isFeatured: isFeatured !== undefined ? Boolean(isFeatured) : undefined,
        isActive: isActive !== undefined ? Boolean(isActive) : undefined
      }
    });
    return res.json({ success: true, item });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

router.delete('/testimonials/:id', async (req: Request, res: Response) => {
  try {
    const auth = requireAdmin(req, res);
    if (!auth) return;
    await prisma.testimonial.delete({ where: { id: req.params.id } });
    return res.json({ success: true });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

// FAQs CRUD
router.post('/faqs', async (req: Request, res: Response) => {
  try {
    const auth = requireAdmin(req, res);
    if (!auth) return;
    const { question, answer, orderIndex, isActive } = req.body;
    const item = await prisma.faqItem.create({
      data: {
        question,
        answer,
        orderIndex: Number(orderIndex) || 0,
        isActive: isActive !== undefined ? Boolean(isActive) : true
      }
    });
    return res.status(201).json({ success: true, item });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

router.put('/faqs/:id', async (req: Request, res: Response) => {
  try {
    const auth = requireAdmin(req, res);
    if (!auth) return;
    const { question, answer, orderIndex, isActive } = req.body;
    const item = await prisma.faqItem.update({
      where: { id: req.params.id },
      data: {
        question: question ?? undefined,
        answer: answer ?? undefined,
        orderIndex: orderIndex !== undefined ? Number(orderIndex) : undefined,
        isActive: isActive !== undefined ? Boolean(isActive) : undefined
      }
    });
    return res.json({ success: true, item });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

router.delete('/faqs/:id', async (req: Request, res: Response) => {
  try {
    const auth = requireAdmin(req, res);
    if (!auth) return;
    await prisma.faqItem.delete({ where: { id: req.params.id } });
    return res.json({ success: true });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

// Features CRUD (Why Bravo Academy)
router.get('/features', async (req: Request, res: Response) => {
  try {
    const auth = requireAdmin(req, res);
    if (!auth) return;
    const features = await prisma.feature.findMany({ orderBy: { order: 'asc' } });
    return res.json({ success: true, features });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

router.post('/features', async (req: Request, res: Response) => {
  try {
    const auth = requireAdmin(req, res);
    if (!auth) return;
    const { icon, title, description, isActive, order } = req.body;
    if (!title || !description) {
      return res.status(400).json({ success: false, error: 'Title and description are required.' });
    }
    const feature = await prisma.feature.create({
      data: {
        icon: icon || '★',
        title: String(title).trim(),
        description: String(description).trim(),
        isActive: isActive !== undefined ? Boolean(isActive) : true,
        order: Number(order) || 0
      }
    });
    return res.status(201).json({ success: true, feature });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

router.put('/features/:id', async (req: Request, res: Response) => {
  try {
    const auth = requireAdmin(req, res);
    if (!auth) return;
    const { icon, title, description, isActive, order } = req.body;
    const feature = await prisma.feature.update({
      where: { id: req.params.id },
      data: {
        icon: icon ?? undefined,
        title: title ? String(title).trim() : undefined,
        description: description ? String(description).trim() : undefined,
        isActive: isActive !== undefined ? Boolean(isActive) : undefined,
        order: order !== undefined ? Number(order) : undefined
      }
    });
    return res.json({ success: true, feature });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

router.delete('/features/:id', async (req: Request, res: Response) => {
  try {
    const auth = requireAdmin(req, res);
    if (!auth) return;
    await prisma.feature.delete({ where: { id: req.params.id } });
    return res.json({ success: true });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

// Branches CRUD (Army / Navy / Air Force Past Paper Branches)
router.get('/branches', async (req: Request, res: Response) => {
  try {
    const auth = requireAdmin(req, res);
    if (!auth) return;
    const branches = await prisma.branch.findMany({
      include: { _count: { select: { papers: true } } },
      orderBy: [{ order: 'asc' }, { name: 'asc' }]
    });
    return res.json({ success: true, branches });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

router.post('/branches', async (req: Request, res: Response) => {
  try {
    const auth = requireAdmin(req, res);
    if (!auth) return;
    const { name, nameBn, slug, order } = req.body;
    if (!name) return res.status(400).json({ success: false, error: 'Branch name is required.' });
    const finalSlug = slug || String(name).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    const branch = await prisma.branch.create({
      data: {
        name: String(name).trim(),
        nameBn: nameBn || null,
        slug: finalSlug,
        order: Number(order) || 0
      }
    });
    return res.status(201).json({ success: true, branch });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

router.put('/branches/:id', async (req: Request, res: Response) => {
  try {
    const auth = requireAdmin(req, res);
    if (!auth) return;
    const { name, nameBn, slug, order } = req.body;
    const branch = await prisma.branch.update({
      where: { id: req.params.id },
      data: {
        name: name ? String(name).trim() : undefined,
        nameBn: nameBn !== undefined ? nameBn : undefined,
        slug: slug || undefined,
        order: order !== undefined ? Number(order) : undefined
      }
    });
    return res.json({ success: true, branch });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

router.delete('/branches/:id', async (req: Request, res: Response) => {
  try {
    const auth = requireAdmin(req, res);
    if (!auth) return;
    await prisma.branch.delete({ where: { id: req.params.id } });
    return res.json({ success: true });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

// Past Papers CRUD
router.get('/past-papers', async (req: Request, res: Response) => {
  try {
    const auth = requireAdmin(req, res);
    if (!auth) return;
    const { branchId } = req.query;
    const papers = await prisma.pastPaper.findMany({
      where: branchId ? { branchId: String(branchId) } : {},
      include: { branch: { select: { id: true, name: true, slug: true } } },
      orderBy: [{ year: 'desc' }, { order: 'asc' }]
    });
    return res.json({ success: true, papers });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

router.post('/past-papers', async (req: Request, res: Response) => {
  try {
    const auth = requireAdmin(req, res);
    if (!auth) return;
    const { branchId, title, year, pdfUrl, order } = req.body;
    if (!branchId || !title || !pdfUrl) {
      return res.status(400).json({ success: false, error: 'Branch, title, and PDF URL are required.' });
    }
    const paper = await prisma.pastPaper.create({
      data: {
        branchId,
        title: String(title).trim(),
        year: Number(year) || new Date().getFullYear(),
        pdfUrl: String(pdfUrl).trim(),
        order: Number(order) || 0
      },
      include: { branch: { select: { id: true, name: true, slug: true } } }
    });
    return res.status(201).json({ success: true, paper });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

router.put('/past-papers/:id', async (req: Request, res: Response) => {
  try {
    const auth = requireAdmin(req, res);
    if (!auth) return;
    const { branchId, title, year, pdfUrl, order } = req.body;
    const paper = await prisma.pastPaper.update({
      where: { id: req.params.id },
      data: {
        branchId: branchId || undefined,
        title: title ? String(title).trim() : undefined,
        year: year !== undefined ? Number(year) : undefined,
        pdfUrl: pdfUrl ? String(pdfUrl).trim() : undefined,
        order: order !== undefined ? Number(order) : undefined
      },
      include: { branch: { select: { id: true, name: true, slug: true } } }
    });
    return res.json({ success: true, paper });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

router.delete('/past-papers/:id', async (req: Request, res: Response) => {
  try {
    const auth = requireAdmin(req, res);
    if (!auth) return;
    await prisma.pastPaper.delete({ where: { id: req.params.id } });
    return res.json({ success: true });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

// Auth Groups CRUD (Authentication & Authorization -> Groups)
router.get('/groups', async (req: Request, res: Response) => {
  try {
    const auth = requireAdmin(req, res);
    if (!auth) return;
    const groups = await prisma.authGroup.findMany({
      include: { members: true },
      orderBy: { name: 'asc' }
    });
    return res.json({ success: true, groups });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

router.post('/groups', async (req: Request, res: Response) => {
  try {
    const auth = requireAdmin(req, res);
    if (!auth) return;
    const { name, description, permissionsJson, memberIds } = req.body;
    if (!name) return res.status(400).json({ success: false, error: 'Group name is required.' });
    const group = await prisma.authGroup.create({
      data: {
        name: String(name).trim(),
        description: description || null,
        permissionsJson: typeof permissionsJson === 'string' ? permissionsJson : JSON.stringify(permissionsJson || []),
        members: Array.isArray(memberIds)
          ? { create: memberIds.map((uid: string) => ({ userId: uid })) }
          : undefined
      },
      include: { members: true }
    });
    return res.status(201).json({ success: true, group });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

router.put('/groups/:id', async (req: Request, res: Response) => {
  try {
    const auth = requireAdmin(req, res);
    if (!auth) return;
    const { name, description, permissionsJson, memberIds } = req.body;
    if (Array.isArray(memberIds)) {
      await prisma.userGroupMember.deleteMany({ where: { groupId: req.params.id } });
      const uniqueMemberIds = [...new Set(memberIds.map((uid: unknown) => String(uid)).filter(Boolean))];
      if (uniqueMemberIds.length > 0) {
        await prisma.userGroupMember.createMany({
          data: uniqueMemberIds.map((uid) => ({ groupId: req.params.id, userId: uid }))
        });
      }
    }
    const group = await prisma.authGroup.update({
      where: { id: req.params.id },
      data: {
        name: name ? String(name).trim() : undefined,
        description: description !== undefined ? description : undefined,
        permissionsJson:
          permissionsJson !== undefined
            ? typeof permissionsJson === 'string'
              ? permissionsJson
              : JSON.stringify(permissionsJson)
            : undefined
      },
      include: { members: true }
    });
    return res.json({ success: true, group });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

router.delete('/groups/:id', async (req: Request, res: Response) => {
  try {
    const auth = requireAdmin(req, res);
    if (!auth) return;
    await prisma.authGroup.delete({ where: { id: req.params.id } });
    return res.json({ success: true });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

// Terminate all active device sessions for a candidate
router.post('/students/:id/logout-all', async (req: Request, res: Response) => {
  try {
    const auth = requireAdmin(req, res);
    if (!auth) return;
    const deleted = await prisma.activeSession.deleteMany({ where: { userId: req.params.id } });
    return res.json({
      success: true,
      message: `Cleared ${deleted.count} active device session(s).`
    });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

// ========================================================
// NOTICE BOARD ADMIN CRUD (Broadcasts to ALL candidates)
// ========================================================
router.get('/notices', async (req: Request, res: Response) => {
  try {
    const auth = requireAdmin(req, res);
    if (!auth) return;
    const notices = await prisma.notice.findMany({
      orderBy: [{ isPinned: 'desc' }, { createdAt: 'desc' }]
    });
    return res.json({ success: true, notices });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

router.post('/notices', async (req: Request, res: Response) => {
  try {
    const auth = requireAdmin(req, res);
    if (!auth) return;

    const { title, content, category, isPinned, isPublished } = req.body || {};
    if (!title || !String(title).trim() || !content || !String(content).trim()) {
      return res.status(400).json({ success: false, error: 'Notice title and content are required.' });
    }

    const published = isPublished !== undefined ? Boolean(isPublished) : true;
    const normCategory = ['URGENT', 'EXAM', 'ADMISSION', 'GENERAL'].includes(String(category || '').toUpperCase())
      ? String(category).toUpperCase()
      : 'GENERAL';

    const notice = await prisma.notice.create({
      data: {
        title: String(title).trim(),
        content: String(content).trim(),
        category: normCategory,
        isPinned: Boolean(isPinned),
        isPublished: published,
        createdBy: auth.name
      }
    });

    let notifiedCount = 0;
    if (published) {
      const candidates = await prisma.user.findMany({
        where: { role: { not: 'ADMIN' }, isActive: true },
        select: { id: true }
      });
      if (candidates.length > 0) {
        const createdNotifs = await prisma.notification.createMany({
          data: candidates.map((c) => ({
            userId: c.id,
            title: `[${normCategory}] ${notice.title}`,
            message: notice.content,
            type: normCategory === 'EXAM' ? 'EXAM' : normCategory === 'URGENT' ? 'WARNING' : 'INFO',
            level: normCategory === 'URGENT' ? 'alert' : 'info',
            actionUrl: '/notices',
            actionLabel: 'Read Notice'
          }))
        });
        notifiedCount = createdNotifs.count;
      }
    }

    return res.status(201).json({
      success: true,
      notice,
      notifiedCount,
      message: published
        ? `Notice published & broadcasted to ${notifiedCount} candidate(s).`
        : 'Draft notice saved.'
    });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

router.put('/notices/:id', async (req: Request, res: Response) => {
  try {
    const auth = requireAdmin(req, res);
    if (!auth) return;
    const { title, content, category, isPinned, isPublished } = req.body || {};
    const notice = await prisma.notice.update({
      where: { id: req.params.id },
      data: {
        ...(title !== undefined ? { title: String(title).trim() } : {}),
        ...(content !== undefined ? { content: String(content).trim() } : {}),
        ...(category !== undefined ? { category: String(category).toUpperCase() } : {}),
        ...(isPinned !== undefined ? { isPinned: Boolean(isPinned) } : {}),
        ...(isPublished !== undefined ? { isPublished: Boolean(isPublished) } : {})
      }
    });
    return res.json({ success: true, notice });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

router.delete('/notices/:id', async (req: Request, res: Response) => {
  try {
    const auth = requireAdmin(req, res);
    if (!auth) return;
    await prisma.notice.delete({ where: { id: req.params.id } });
    return res.json({ success: true, message: 'Notice deleted.' });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

// ========================================================
// GALLERY ADMIN CRUD + DIRECT IMAGE FILE UPLOAD
// ========================================================
const GALLERY_MIME_EXT: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

router.post(
  '/gallery/upload',
  express.raw({ type: ['image/*'], limit: '15mb' }),
  async (req: Request, res: Response) => {
    try {
      const auth = requireAdmin(req, res);
      if (!auth) return;

      const rawMime = String(req.headers['content-type'] || '')
        .split(';')[0]
        .trim()
        .toLowerCase();
      const ext = GALLERY_MIME_EXT[rawMime];
      if (!ext) {
        return res.status(400).json({
          success: false,
          error: 'Unsupported image format. Please upload JPG, PNG, or WebP (max 15MB).'
        });
      }

      const buf = req.body as Buffer;
      if (!Buffer.isBuffer(buf) || buf.length === 0) {
        return res.status(400).json({ success: false, error: 'Empty image file.' });
      }

      const fileName = `${crypto.randomUUID()}.${ext}`;
      const fullPath = path.join(GALLERY_UPLOAD_DIR, fileName);
      await fs.promises.writeFile(fullPath, buf);

      return res.status(201).json({
        success: true,
        imageUrl: `/api/uploads/gallery/${fileName}`
      });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err.message });
    }
  }
);

router.get('/gallery', async (req: Request, res: Response) => {
  try {
    const auth = requireAdmin(req, res);
    if (!auth) return;
    const items = await prisma.galleryItem.findMany({
      orderBy: [{ orderIndex: 'asc' }, { createdAt: 'desc' }]
    });
    return res.json({ success: true, items });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

router.post('/gallery', async (req: Request, res: Response) => {
  try {
    const auth = requireAdmin(req, res);
    if (!auth) return;
    const { title, caption, category, imageUrl, orderIndex } = req.body || {};
    if (!title || !imageUrl) {
      return res.status(400).json({ success: false, error: 'Title and imageUrl are required.' });
    }
    const item = await prisma.galleryItem.create({
      data: {
        title: String(title).trim(),
        caption: caption ? String(caption).trim() : null,
        category: category ? String(category).toUpperCase() : 'ACADEMY',
        imageUrl: String(imageUrl).trim(),
        orderIndex: Number(orderIndex) || 0,
        isPublished: true
      }
    });
    return res.status(201).json({ success: true, item });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

router.delete('/gallery/:id', async (req: Request, res: Response) => {
  try {
    const auth = requireAdmin(req, res);
    if (!auth) return;
    await prisma.galleryItem.delete({ where: { id: req.params.id } });
    return res.json({ success: true, message: 'Gallery photo deleted.' });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

export default router;
