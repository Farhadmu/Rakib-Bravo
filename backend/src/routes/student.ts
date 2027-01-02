import { Router, Request, Response } from 'express';
import prisma from '../lib/prisma';
import { extractAuthUser, validateAuthSession } from '../lib/auth';

const router = Router();

const MAX_ACTIVE_DEVICES = 2;
const VERBAL_DURATION_CHOICES = [22, 15];
const NONVERBAL_DURATION_CHOICES = [20, 25];
const DEFAULT_VERBAL_DURATION = 22;
const DEFAULT_NONVERBAL_DURATION = 20;

// Helper: calculate sequential progression rows for a list of ExamCategory quizzes
async function buildProgressionRows(userId: string | null, isAdmin: boolean, hasIqAccess: boolean) {
  const quizzes = await prisma.examCategory.findMany({
    where: { isActive: true },
    include: {
      _count: { select: { questions: true } }
    },
    orderBy: [{ level: 'asc' }, { order: 'asc' }, { name: 'asc' }]
  });

  // Sort by level first, then order, then numeric name
  const sortedQuizzes = [...quizzes].sort((a, b) => {
    const la = a.level || 1;
    const lb = b.level || 1;
    if (la !== lb) return la - lb;
    if (a.order !== b.order) return a.order - b.order;
    return a.name.localeCompare(b.name, undefined, { numeric: true });
  });

  const statsByQuiz = new Map<string, { best: number; bestTotal: number; attempts: number; lastId: string }>();
  const grantedIds = new Set<string>();

  if (userId) {
    const [attempts, grants] = await Promise.all([
      prisma.examAttempt.findMany({
        where: { userId, isSubmitted: true, categoryId: { not: null } },
        orderBy: { completedAt: 'desc' }
      }),
      prisma.quizAccessGrant.findMany({
        where: { userId },
        select: { categoryId: true }
      })
    ]);

    for (const g of grants) {
      grantedIds.add(g.categoryId);
    }

    for (const a of attempts) {
      if (!a.categoryId) continue;
      const existing = statsByQuiz.get(a.categoryId);
      if (!existing) {
        statsByQuiz.set(a.categoryId, {
          best: a.correctCount,
          bestTotal: a.totalQuestions,
          attempts: 1,
          lastId: a.id
        });
      } else {
        existing.attempts += 1;
        if (a.correctCount > existing.best) {
          existing.best = a.correctCount;
          existing.bestTotal = a.totalQuestions;
        }
      }
    }
  }

  // Compute Level 1 completion progress per quizType before assigning lock states
  const level1TotalByType: Record<string, number> = { IQ: 0, IQ_NONVERBAL: 0, MODEL: 0 };
  const level1DoneByType: Record<string, number> = { IQ: 0, IQ_NONVERBAL: 0, MODEL: 0 };
  for (const quiz of sortedQuizzes) {
    const qType = level1TotalByType[quiz.quizType] !== undefined ? quiz.quizType : 'IQ';
    if ((quiz.level || 1) === 1) {
      level1TotalByType[qType] += 1;
      if (statsByQuiz.has(quiz.id)) {
        level1DoneByType[qType] += 1;
      }
    }
  }

  // Group by quizType so progression applies per quizType (IQ, IQ_NONVERBAL, MODEL)
  const grouped: Record<string, any[]> = { IQ: [], IQ_NONVERBAL: [], MODEL: [] };
  const prevCompletedByType: Record<string, boolean> = { IQ: true, IQ_NONVERBAL: true, MODEL: true };
  const stepByType: Record<string, number> = { IQ: 0, IQ_NONVERBAL: 0, MODEL: 0 };
  const stepByTypeAndLevel: Record<string, number> = {};

  for (const quiz of sortedQuizzes) {
    const qType = grouped[quiz.quizType] ? quiz.quizType : 'IQ';
    const quizLevel = quiz.level || 1;
    stepByType[qType] += 1;
    const levelKey = `${qType}_${quizLevel}`;
    stepByTypeAndLevel[levelKey] = (stepByTypeAndLevel[levelKey] || 0) + 1;

    const stats = statsByQuiz.get(quiz.id);
    const isCompleted = Boolean(stats);
    const isGranted = grantedIds.has(quiz.id);
    const prevDone = prevCompletedByType[qType];

    const l1Total = level1TotalByType[qType] || 0;
    const l1Done = level1DoneByType[qType] || 0;
    const level1Completed = l1Total === 0 || l1Done >= l1Total;
    const requiresLevel1 = quizLevel > 1 && !level1Completed;

    let isUnlocked = false;
    if (isAdmin) {
      isUnlocked = true;
    } else if (!hasIqAccess) {
      isUnlocked = false;
    } else if (requiresLevel1) {
      isUnlocked = false;
    } else if (quiz.isFree) {
      isUnlocked = true;
    } else if (quiz.isRestricted) {
      isUnlocked = isGranted;
    } else {
      isUnlocked = isGranted || prevDone;
    }

    let lockReason: 'LOGIN_REQUIRED' | 'ADMIN_APPROVAL_REQUIRED' | 'FINISH_LEVEL_1' | 'ENROLLED_ONLY' | 'FINISH_PREV' | null = null;
    if (!isUnlocked) {
      if (!userId) {
        lockReason = 'LOGIN_REQUIRED';
      } else if (!hasIqAccess) {
        lockReason = 'ADMIN_APPROVAL_REQUIRED';
      } else if (requiresLevel1) {
        lockReason = 'FINISH_LEVEL_1';
      } else if (quiz.isRestricted) {
        lockReason = 'ENROLLED_ONLY';
      } else {
        lockReason = 'FINISH_PREV';
      }
    }

    const displayTitle = quiz.name.replace(/^Level\s+\d+\s*[·\-–:]\s*/i, '').trim() || quiz.name;

    grouped[qType].push({
      step: stepByTypeAndLevel[levelKey],
      overallStep: stepByType[qType],
      level: quizLevel,
      level1Done: l1Done,
      level1Total: l1Total,
      level1Completed,
      lockReason,
      id: quiz.id,
      title: displayTitle,
      fullTitle: quiz.name,
      slug: quiz.slug,
      description: quiz.description,
      quizType: quiz.quizType,
      durationMinutes: quiz.durationMinutes,
      questionCount: quiz._count.questions,
      isFree: quiz.isFree,
      isRestricted: quiz.isRestricted,
      isGranted,
      isUnlocked,
      isCompleted,
      bestScore: stats ? stats.best : null,
      bestTotal: stats ? stats.bestTotal : null,
      attempts: stats ? stats.attempts : 0,
      lastAttemptId: stats ? stats.lastId : null
    });

    prevCompletedByType[qType] = isCompleted;
  }

  return grouped;
}

// Helper: finalize an attempt cleanly (idempotent)
async function finalizeAttempt(attemptId: string) {
  const attempt = await prisma.examAttempt.findUnique({
    where: { id: attemptId },
    include: {
      category: { include: { _count: { select: { questions: true } } } },
      answers: {
        include: { question: { select: { correctAnswer: true } } }
      }
    }
  });
  if (!attempt) return null;
  if (attempt.isSubmitted) return attempt;

  let correctCount = 0;
  for (const ans of attempt.answers) {
    const isCorr = Boolean(ans.chosenAnswer && ans.chosenAnswer === ans.question.correctAnswer);
    if (isCorr) correctCount++;
    if (ans.isCorrect !== isCorr) {
      await prisma.examAnswer.update({
        where: { id: ans.id },
        data: { isCorrect: isCorr }
      });
    }
  }

  const totalQuestions = attempt.totalQuestions || attempt.category?._count.questions || 100;
  const percent = totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 100) : 0;
  const now = new Date();
  const timeSpentSec = Math.max(0, Math.floor((now.getTime() - new Date(attempt.startedAt).getTime()) / 1000));

  return prisma.examAttempt.update({
    where: { id: attempt.id },
    data: {
      correctCount,
      totalQuestions,
      score: percent,
      totalScore: 100,
      isPassed: percent >= 60,
      isSubmitted: true,
      completedAt: now,
      timeSpentSec,
      status: 'COMPLETED'
    }
  });
}

// GET /api/student/dashboard (Exact Student Profile Dashboard)
router.get('/dashboard', async (req: Request, res: Response) => {
  try {
    const sessionCheck = await validateAuthSession(req);
    if (!sessionCheck.auth) {
      if (sessionCheck.reason === 'SESSION_REVOKED') res.clearCookie('bravo_token', { path: '/' });
      return res.status(401).json({
        success: false,
        code: sessionCheck.reason,
        error:
          sessionCheck.reason === 'SESSION_REVOKED'
            ? 'Session ended on another device. Please sign in again.'
            : 'Authentication required.'
      });
    }
    const auth = sessionCheck.auth;

    const [user, grants, rawAttempts, rawPracticeSessions, devices, unreadCount, doubtsCount, siteSettings, branches] = await Promise.all([
      prisma.user.findUnique({
        where: { id: auth.userId },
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
            select: { id: true, deviceName: true, ipAddress: true, lastSeenAt: true, createdAt: true },
            orderBy: { lastSeenAt: 'desc' }
          },
          studentProfile: {
            select: {
              collegeOrUniversity: true,
              studentRoll: true,
              studentPhotoUrl: true,
              batchNumber: true,
              hscResult: true,
              sscResult: true,
              preparationGoal: true,
              bio: true
            }
          }
        }
      }),
      prisma.enrollment.findMany({
        where: { userId: auth.userId, status: 'ACTIVE' },
        include: {
          course: {
            include: { _count: { select: { lessons: { where: { isActive: true } } } } }
          }
        },
        orderBy: { enrolledAt: 'desc' }
      }),
      prisma.examAttempt.findMany({
        where: { userId: auth.userId, isSubmitted: true },
        include: {
          category: { select: { id: true, name: true, slug: true } },
          exam: { select: { id: true, title: true } }
        },
        orderBy: { completedAt: 'desc' }
      }),
      prisma.practiceSession.findMany({
        where: { userId: auth.userId },
        orderBy: { completedAt: 'desc' },
        take: 60
      }),
      prisma.device.findMany({
        where: { userId: auth.userId },
        orderBy: { lastSeen: 'desc' },
        take: 5
      }),
      prisma.notification.count({
        where: { userId: auth.userId, isRead: false }
      }),
      prisma.questionDoubt.count({
        where: { userId: auth.userId }
      }),
      prisma.homepageContent.findUnique({
        where: { id: 'default-homepage' }
      }),
      prisma.branch.findMany({
        include: { _count: { select: { papers: true } } },
        orderBy: [{ order: 'asc' }, { name: 'asc' }]
      })
    ]);

    if (!user || !user.isActive) {
      return res.status(403).json({ success: false, error: 'Account inactive.' });
    }

    const now = new Date();
    const courses = grants.map((g) => ({
      grantId: g.id,
      course: g.course,
      lessonCount: g.course._count.lessons,
      active: !g.expiresAt || new Date(g.expiresAt) > now,
      grantedAt: g.enrolledAt,
      expiresAt: g.expiresAt
    }));

    const attempts = rawAttempts.map((a) => {
      const total = a.totalQuestions || 100;
      const correct = a.correctCount;
      const percent = total > 0 ? Math.round((correct / total) * 100) : Math.round(a.score || 0);
      return {
        id: a.id,
        quizTitle: a.category?.name || a.exam?.title || 'IQ Practice Test',
        categoryId: a.categoryId,
        score: correct,
        total,
        percent,
        completedAt: a.completedAt || a.startedAt
      };
    });

    const percents = attempts.map((a) => a.percent);
    const avgPercent = percents.length > 0 ? Math.round(percents.reduce((s, p) => s + p, 0) / percents.length) : 0;
    const bestPercent = percents.length > 0 ? Math.max(...percents) : 0;

    // Build Recent Activity feed (quizzes, practice modules, devices, sign-in)
    const activity: { when: string; kind: string; text: string }[] = [];
    for (const a of attempts.slice(0, 8)) {
      activity.push({
        when: new Date(a.completedAt).toISOString(),
        kind: 'quiz',
        text: `Completed "${a.quizTitle}" — scored ${a.percent}%`
      });
    }
    for (const ps of rawPracticeSessions.slice(0, 10)) {
      activity.push({
        when: new Date(ps.completedAt).toISOString(),
        kind: ps.moduleType.toLowerCase(),
        text: `${ps.moduleType}: ${ps.sessionTitle} — ${ps.resultLabel}`
      });
    }
    for (const d of devices) {
      activity.push({
        when: new Date(d.lastSeen).toISOString(),
        kind: 'device',
        text: `Course access from ${d.lastCity || d.lastIp || d.userAgent?.slice(0, 32) || 'Browser Device'}`
      });
    }
    if (user.lastLoginAt) {
      activity.push({
        when: new Date(user.lastLoginAt).toISOString(),
        kind: 'login',
        text: 'Signed in'
      });
    }
    activity.sort((a, b) => new Date(b.when).getTime() - new Date(a.when).getTime());

    const hasActiveCourse = courses.some((c) => c.active);
    const isMember = user.role === 'ADMIN' || hasActiveCourse;
    const whatsappGroups = siteSettings
      ? [
          {
            name: siteSettings.whatsappGroup1Name,
            link: siteSettings.whatsappGroup1Link,
            membersOnly: siteSettings.whatsappGroup1MembersOnly
          },
          {
            name: siteSettings.whatsappGroup2Name,
            link: siteSettings.whatsappGroup2Link,
            membersOnly: siteSettings.whatsappGroup2MembersOnly
          }
        ].filter((g) => g.link && (!g.membersOnly || isMember))
      : [];

    const normalizedUser = {
      ...user,
      iqAccess: user.role === 'ADMIN' || Boolean(user.iqAccess),
      ppdtAccess: user.role === 'ADMIN' || Boolean(user.ppdtAccess),
      psychAccess: user.role === 'ADMIN' || Boolean(user.psychAccess)
    };

    return res.json({
      success: true,
      currentSessionId: auth.sessionId || null,
      user: normalizedUser,
      stats: {
        coursesCount: courses.length,
        testsTaken: attempts.length,
        practiceCount: rawPracticeSessions.length,
        avgPercent,
        bestPercent,
        unreadNotifications: unreadCount,
        doubtsCount
      },
      courses,
      attempts,
      practiceSessions: rawPracticeSessions,
      activity: activity.slice(0, 12),
      lastActive: activity[0]?.when || user.lastLoginAt || user.createdAt,
      whatsappGroups,
      whatsappNumber: siteSettings?.whatsappNumber || null,
      branches
    });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

// GET /api/student/practice (Question Banks with sequential + admin permission status)
router.get('/practice', async (req: Request, res: Response) => {
  try {
    const auth = extractAuthUser(req);
    const isAdmin = auth?.role === 'ADMIN';
    let hasIqAccess = isAdmin;
    if (auth && !isAdmin) {
      const dbUser = await prisma.user.findUnique({
        where: { id: auth.userId },
        select: { iqAccess: true, isActive: true }
      });
      hasIqAccess = Boolean(dbUser?.isActive && dbUser?.iqAccess);
    }

    const grouped = await buildProgressionRows(auth?.userId || null, isAdmin, hasIqAccess);

    return res.json({
      success: true,
      verbalRows: grouped.IQ,
      nonVerbalRows: grouped.IQ_NONVERBAL,
      modelRows: grouped.MODEL,
      isAuthenticated: Boolean(auth),
      hasIqAccess
    });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

// POST /api/student/quizzes/:categoryId/start (Start or resume an exam sitting)
router.post('/quizzes/:categoryId/start', async (req: Request, res: Response) => {
  try {
    const auth = extractAuthUser(req);
    if (!auth) {
      return res.status(401).json({ success: false, locked: true, error: 'Please sign in and get Admin approval to access ISSB IQ sets.' });
    }

    const { categoryId } = req.params;
    const requestedDuration = Number(req.body?.duration);

    const quiz = await prisma.examCategory.findUnique({
      where: { id: categoryId },
      include: { _count: { select: { questions: { where: { isPublished: true } } } } }
    });

    if (!quiz || !quiz.isActive) {
      return res.status(404).json({ success: false, error: 'Question bank not found or inactive.' });
    }

    const isNonVerbal = quiz.quizType === 'IQ_NONVERBAL';
    const allowedChoices = isNonVerbal ? NONVERBAL_DURATION_CHOICES : VERBAL_DURATION_CHOICES;
    const defaultDuration = isNonVerbal ? DEFAULT_NONVERBAL_DURATION : DEFAULT_VERBAL_DURATION;
    const durationMinutes = allowedChoices.includes(requestedDuration)
      ? requestedDuration
      : defaultDuration;

    const isAdmin = auth.role === 'ADMIN';
    const dbUser = isAdmin
      ? { iqAccess: true, isActive: true }
      : await prisma.user.findUnique({
          where: { id: auth.userId },
          select: { iqAccess: true, isActive: true }
        });

    if (!dbUser || !dbUser.isActive) {
      return res.status(403).json({ success: false, locked: true, error: 'Account inactive.' });
    }

    const hasIqAccess = isAdmin || Boolean(dbUser.iqAccess);
    if (!hasIqAccess) {
      return res.status(403).json({
        success: false,
        locked: true,
        requiredModule: 'IQ',
        error: 'IQ Course access has not been granted by Admin yet.'
      });
    }

    const grouped = await buildProgressionRows(auth.userId, isAdmin, hasIqAccess);
    const allRows = [...grouped.IQ, ...grouped.IQ_NONVERBAL, ...grouped.MODEL];
    const row = allRows.find((r) => r.id === quiz.id);

    if (row && !row.isUnlocked) {
      return res.status(403).json({
        success: false,
        error:
          row.lockReason === 'FINISH_LEVEL_1'
            ? 'Complete all Level 1 sets first to unlock Level 2.'
            : row.isRestricted
            ? 'This test is for enrolled/authorized students only.'
            : 'Finish the previous test first — practice tests unlock in order.'
      });
    }

    // Check if an unsubmitted sitting already exists
    const existing = await prisma.examAttempt.findFirst({
      where: { userId: auth.userId, categoryId: quiz.id, isSubmitted: false },
      orderBy: { startedAt: 'desc' }
    });

    if (existing) {
      const deadline = existing.deadlineAt || new Date(existing.startedAt.getTime() + existing.durationMinutes * 60000);
      if (new Date() >= deadline) {
        await finalizeAttempt(existing.id);
      } else {
        return res.json({
          success: true,
          attemptId: existing.id,
          resumed: true
        });
      }
    }

    const now = new Date();
    const deadlineAt = new Date(now.getTime() + durationMinutes * 60000);
    const totalQuestions = quiz._count.questions;

    const attempt = await prisma.examAttempt.create({
      data: {
        userId: auth.userId,
        categoryId: quiz.id,
        durationMinutes,
        totalQuestions,
        startedAt: now,
        deadlineAt,
        status: 'IN_PROGRESS'
      }
    });

    return res.json({
      success: true,
      attemptId: attempt.id,
      resumed: false
    });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

// GET /api/student/attempts/:attemptId (Load active exam sitting)
router.get('/attempts/:attemptId', async (req: Request, res: Response) => {
  try {
    const auth = extractAuthUser(req);
    if (!auth) {
      return res.status(401).json({ success: false, error: 'Authentication required.' });
    }

    const attempt = await prisma.examAttempt.findUnique({
      where: { id: req.params.attemptId },
      include: {
        category: true,
        answers: true,
        doubts: true
      }
    });

    if (!attempt || (attempt.userId !== auth.userId && auth.role !== 'ADMIN')) {
      return res.status(404).json({ success: false, error: 'Attempt not found.' });
    }

    if (attempt.isSubmitted) {
      return res.json({ success: true, expired: true, submitted: true, attemptId: attempt.id });
    }

    const deadline = attempt.deadlineAt || new Date(attempt.startedAt.getTime() + attempt.durationMinutes * 60000);
    const secondsRemaining = Math.max(0, Math.floor((deadline.getTime() - Date.now()) / 1000));

    if (secondsRemaining <= 0) {
      await finalizeAttempt(attempt.id);
      return res.json({ success: true, expired: true, submitted: true, attemptId: attempt.id });
    }

    const questions = await prisma.question.findMany({
      where: { categoryId: attempt.categoryId || undefined, isPublished: true },
      include: { options: { orderBy: { key: 'asc' } } },
      orderBy: [{ order: 'asc' }, { createdAt: 'asc' }]
    });

    const savedMap = new Map(attempt.answers.map((a) => [a.questionId, a]));
    const doubtsByQ = new Map<string, any[]>();
    for (const d of attempt.doubts) {
      if (!d.questionId) continue;
      const list = doubtsByQ.get(d.questionId) || [];
      list.push(d);
      doubtsByQ.set(d.questionId, list);
    }

    const examQuestions = questions.map((q, idx) => {
      const saved = savedMap.get(q.id);
      return {
        number: idx + 1,
        id: q.id,
        questionText: q.questionText,
        imageUrl: q.imageUrl,
        options: q.options.map((o) => ({ id: o.id, key: o.key, text: o.text })),
        pickedKey: saved?.chosenAnswer || null,
        flagged: saved?.isFlagged || false,
        doubts: doubtsByQ.get(q.id) || []
      };
    });

    const answeredCount = attempt.answers.filter((a) => Boolean(a.chosenAnswer)).length;

    return res.json({
      success: true,
      attempt: {
        id: attempt.id,
        quizTitle: attempt.category?.name || 'IQ Practice Test',
        categoryId: attempt.categoryId,
        durationMinutes: attempt.durationMinutes,
        secondsRemaining,
        totalQuestions: examQuestions.length,
        answeredCount
      },
      examQuestions
    });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

// POST /api/student/attempts/:attemptId/answer (Autosave single question answer / flag)
router.post('/attempts/:attemptId/answer', async (req: Request, res: Response) => {
  try {
    const auth = extractAuthUser(req);
    if (!auth) {
      return res.status(401).json({ success: false, error: 'Authentication required.' });
    }

    const attempt = await prisma.examAttempt.findUnique({
      where: { id: req.params.attemptId }
    });

    if (!attempt || attempt.userId !== auth.userId || attempt.isSubmitted) {
      return res.status(404).json({ success: false, error: 'Active exam sitting not found.' });
    }

    const deadline = attempt.deadlineAt || new Date(attempt.startedAt.getTime() + attempt.durationMinutes * 60000);
    if (Date.now() >= deadline.getTime()) {
      await finalizeAttempt(attempt.id);
      return res.status(409).json({ success: false, expired: true });
    }

    const { questionId, chosenAnswer, isFlagged } = req.body;
    if (!questionId) {
      return res.status(400).json({ success: false, error: 'questionId required.' });
    }

    const flagged = Boolean(isFlagged);
    const chosen = chosenAnswer ? String(chosenAnswer) : null;

    if (!chosen && !flagged) {
      await prisma.examAnswer.deleteMany({
        where: { attemptId: attempt.id, questionId }
      });
    } else {
      await prisma.examAnswer.upsert({
        where: {
          attemptId_questionId: { attemptId: attempt.id, questionId }
        },
        update: {
          chosenAnswer: chosen,
          isFlagged: flagged
        },
        create: {
          attemptId: attempt.id,
          questionId,
          chosenAnswer: chosen,
          isFlagged: flagged
        }
      });
    }

    const answeredCount = await prisma.examAnswer.count({
      where: { attemptId: attempt.id, chosenAnswer: { not: null } }
    });

    return res.json({
      success: true,
      total: attempt.totalQuestions,
      answered: answeredCount,
      left: Math.max(0, attempt.totalQuestions - answeredCount),
      flagged
    });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

// POST /api/student/attempts/:attemptId/doubt (Raise question doubt during exam)
router.post('/attempts/:attemptId/doubt', async (req: Request, res: Response) => {
  try {
    const auth = extractAuthUser(req);
    if (!auth) {
      return res.status(401).json({ success: false, error: 'Authentication required.' });
    }

    const { questionId, message } = req.body;
    const trimmed = String(message || '').trim();
    if (!questionId || !trimmed) {
      return res.status(400).json({ success: false, error: 'Question ID and doubt message are required.' });
    }

    const [attempt, question, user] = await Promise.all([
      prisma.examAttempt.findUnique({ where: { id: req.params.attemptId } }),
      prisma.question.findUnique({ where: { id: questionId }, include: { category: true } }),
      prisma.user.findUnique({ where: { id: auth.userId }, select: { name: true, email: true } })
    ]);

    if (!attempt || attempt.userId !== auth.userId || !question) {
      return res.status(404).json({ success: false, error: 'Exam or question not found.' });
    }

    const doubt = await prisma.questionDoubt.create({
      data: {
        questionId: question.id,
        userId: auth.userId,
        attemptId: attempt.id,
        message: trimmed
      }
    });

    // Notify all active admins
    const admins = await prisma.user.findMany({
      where: { role: 'ADMIN', isActive: true },
      select: { id: true }
    });
    if (admins.length > 0) {
      await prisma.notification.createMany({
        data: admins.map((adm) => ({
          userId: adm.id,
          title: '🚩 New Question Doubt',
          message: `${user?.name || user?.email} flagged a question in "${question.category?.name}": ${trimmed.slice(0, 160)}`,
          type: 'WARNING',
          level: 'warning',
          actionUrl: '/admin?tab=DOUBTS',
          actionLabel: 'Review Doubt'
        }))
      });
    }

    return res.status(201).json({ success: true, doubt });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

// POST /api/student/attempts/:attemptId/submit (Finalize & score exam)
router.post('/attempts/:attemptId/submit', async (req: Request, res: Response) => {
  try {
    const auth = extractAuthUser(req);
    if (!auth) {
      return res.status(401).json({ success: false, error: 'Authentication required.' });
    }

    const existing = await prisma.examAttempt.findUnique({ where: { id: req.params.attemptId } });
    if (!existing || existing.userId !== auth.userId) {
      return res.status(404).json({ success: false, error: 'Attempt not found.' });
    }

    const finalized = await finalizeAttempt(existing.id);
    return res.json({ success: true, attempt: finalized });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

// GET /api/student/attempts/:attemptId/result (Result + Breakdown + Merit List)
router.get('/attempts/:attemptId/result', async (req: Request, res: Response) => {
  try {
    const auth = extractAuthUser(req);
    if (!auth) {
      return res.status(401).json({ success: false, error: 'Authentication required.' });
    }

    let attempt = await prisma.examAttempt.findUnique({
      where: { id: req.params.attemptId },
      include: {
        category: true,
        answers: true
      }
    });

    if (!attempt || (attempt.userId !== auth.userId && auth.role !== 'ADMIN')) {
      return res.status(404).json({ success: false, error: 'Attempt not found.' });
    }

    if (!attempt.isSubmitted) {
      await finalizeAttempt(attempt.id);
      attempt = await prisma.examAttempt.findUnique({
        where: { id: req.params.attemptId },
        include: { category: true, answers: true }
      });
    }

    if (!attempt) {
      return res.status(404).json({ success: false, error: 'Attempt not found.' });
    }

    const total = attempt.totalQuestions || 100;
    const correctCount = attempt.correctCount;
    const answeredCount = attempt.answers.filter((a) => Boolean(a.chosenAnswer)).length;
    const percent = total > 0 ? Math.round((correctCount / total) * 100) : 0;

    // Merit list for this quiz (best score per student, tie broken by earliest completedAt)
    const allSubmitted = attempt.categoryId
      ? await prisma.examAttempt.findMany({
          where: { categoryId: attempt.categoryId, isSubmitted: true },
          include: { user: { select: { id: true, name: true } } },
          orderBy: { completedAt: 'asc' }
        })
      : [];

    const bestByStudent = new Map<string, { userId: string; name: string; score: number; total: number; completedAt: Date }>();
    for (const row of allSubmitted) {
      const cur = bestByStudent.get(row.userId);
      const compAt = row.completedAt || row.startedAt;
      if (!cur || row.correctCount > cur.score) {
        bestByStudent.set(row.userId, {
          userId: row.userId,
          name: row.user.name,
          score: row.correctCount,
          total: row.totalQuestions || total,
          completedAt: compAt
        });
      }
    }

    const ranked = Array.from(bestByStudent.values()).sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      return new Date(a.completedAt).getTime() - new Date(b.completedAt).getTime();
    });

    let place = 0;
    let prevScore = -1;
    const meritRows = ranked.map((entry, idx) => {
      if (entry.score !== prevScore) {
        place = idx + 1;
        prevScore = entry.score;
      }
      return {
        rank: place,
        name: entry.name,
        score: entry.score,
        total: entry.total,
        isMe: entry.userId === auth.userId
      };
    });

    const top10 = meritRows.slice(0, 10);
    const myRow = meritRows.find((r) => r.isMe) || null;
    const myInTop = Boolean(myRow && top10.some((r) => r.isMe));

    // Find next quiz in order
    let nextQuiz = null;
    if (attempt.category) {
      nextQuiz = await prisma.examCategory.findFirst({
        where: {
          isActive: true,
          quizType: attempt.category.quizType,
          order: { gt: attempt.category.order }
        },
        orderBy: [{ order: 'asc' }, { name: 'asc' }],
        select: { id: true, name: true }
      });
    }

    return res.json({
      success: true,
      result: {
        attemptId: attempt.id,
        quizId: attempt.categoryId,
        quizTitle: attempt.category?.name || 'IQ Practice Test',
        score: correctCount,
        total,
        percent,
        correctCount,
        incorrectCount: Math.max(0, answeredCount - correctCount),
        skippedCount: Math.max(0, total - answeredCount),
        answeredCount,
        timeTakenSec: attempt.timeSpentSec,
        nextQuiz
      },
      merit: {
        top: top10,
        myRow,
        myInTop,
        players: meritRows.length
      }
    });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

// GET /api/student/attempts/:attemptId/review (Question-by-question answer review)
router.get('/attempts/:attemptId/review', async (req: Request, res: Response) => {
  try {
    const auth = extractAuthUser(req);
    if (!auth) {
      return res.status(401).json({ success: false, error: 'Authentication required.' });
    }

    const attempt = await prisma.examAttempt.findUnique({
      where: { id: req.params.attemptId },
      include: { category: true, answers: true }
    });

    if (!attempt || (attempt.userId !== auth.userId && auth.role !== 'ADMIN')) {
      return res.status(404).json({ success: false, error: 'Attempt not found.' });
    }

    const questions = await prisma.question.findMany({
      where: { categoryId: attempt.categoryId || undefined, isPublished: true },
      include: { options: { orderBy: { key: 'asc' } } },
      orderBy: [{ order: 'asc' }, { createdAt: 'asc' }]
    });

    const pickedMap = new Map(attempt.answers.map((a) => [a.questionId, a.chosenAnswer]));

    const review = questions.map((q, idx) => ({
      number: idx + 1,
      id: q.id,
      questionText: q.questionText,
      imageUrl: q.imageUrl,
      explanation: q.explanation,
      correctAnswer: q.correctAnswer,
      pickedKey: pickedMap.get(q.id) || null,
      options: q.options
    }));

    return res.json({
      success: true,
      attempt: {
        id: attempt.id,
        quizId: attempt.categoryId,
        quizTitle: attempt.category?.name || 'IQ Practice Test',
        score: attempt.correctCount,
        total: attempt.totalQuestions
      },
      review
    });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

// POST /api/student/doubts (Standalone doubt submitted from Candidate Dashboard)
router.post('/doubts', async (req: Request, res: Response) => {
  try {
    const auth = extractAuthUser(req);
    if (!auth) {
      return res.status(401).json({ success: false, error: 'Authentication required.' });
    }

    const category = String(req.body?.category || 'GENERAL').trim().slice(0, 60) || 'GENERAL';
    const subject = String(req.body?.subject || '').trim().slice(0, 160);
    const message = String(req.body?.message || '').trim();

    if (!subject || !message) {
      return res.status(400).json({
        success: false,
        error: 'Topic/subject and doubt description are required.'
      });
    }

    const doubt = await prisma.questionDoubt.create({
      data: {
        userId: auth.userId,
        category,
        subject,
        message
      },
      include: {
        question: {
          include: { category: { select: { name: true } } }
        }
      }
    });

    return res.status(201).json({ success: true, doubt });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

// GET /api/student/doubts
router.get('/doubts', async (req: Request, res: Response) => {
  try {
    const auth = extractAuthUser(req);
    if (!auth) {
      return res.status(401).json({ success: false, error: 'Authentication required.' });
    }

    const doubts = await prisma.questionDoubt.findMany({
      where: { userId: auth.userId },
      include: {
        question: {
          include: { category: { select: { name: true } } }
        }
      },
      orderBy: { createdAt: 'desc' }
    });

    return res.json({ success: true, doubts });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

// GET /api/student/notifications
router.get('/notifications', async (req: Request, res: Response) => {
  try {
    const auth = extractAuthUser(req);
    if (!auth) {
      return res.status(401).json({ success: false, error: 'Authentication required.' });
    }

    const [notifications, unreadCount] = await Promise.all([
      prisma.notification.findMany({
        where: { userId: auth.userId },
        orderBy: { createdAt: 'desc' },
        take: 50
      }),
      prisma.notification.count({
        where: { userId: auth.userId, isRead: false }
      })
    ]);

    return res.json({ success: true, notifications, unreadCount });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

// POST /api/student/notifications/read-all
router.post('/notifications/read-all', async (req: Request, res: Response) => {
  try {
    const auth = extractAuthUser(req);
    if (!auth) {
      return res.status(401).json({ success: false, error: 'Authentication required.' });
    }

    await prisma.notification.updateMany({
      where: { userId: auth.userId, isRead: false },
      data: { isRead: true }
    });

    return res.json({ success: true });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

// POST /api/student/notifications/:id/read
router.post('/notifications/:id/read', async (req: Request, res: Response) => {
  try {
    const auth = extractAuthUser(req);
    if (!auth) {
      return res.status(401).json({ success: false, error: 'Authentication required.' });
    }

    await prisma.notification.updateMany({
      where: { id: req.params.id, userId: auth.userId },
      data: { isRead: true }
    });

    return res.json({ success: true });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

// GET /api/student/learn/:slug (Secure Course Learning Space + Device Protection)
router.get('/learn/:slug', async (req: Request, res: Response) => {
  try {
    const auth = extractAuthUser(req);
    if (!auth) {
      return res.status(401).json({ success: false, error: 'Authentication required.' });
    }

    const course = await prisma.course.findUnique({
      where: { slug: req.params.slug },
      include: {
        lessons: {
          where: { isActive: true },
          orderBy: [{ order: 'asc' }, { createdAt: 'asc' }]
        }
      }
    });

    if (!course) {
      return res.status(404).json({ success: false, error: 'Course not found.' });
    }

    const isAdmin = auth.role === 'ADMIN';
    const now = new Date();
    const activeGrant = isAdmin
      ? { id: 'admin-bypass' }
      : await prisma.enrollment.findFirst({
          where: {
            userId: auth.userId,
            courseId: course.id,
            status: 'ACTIVE',
            OR: [{ expiresAt: null }, { expiresAt: { gt: now } }]
          }
        });

    if (!activeGrant) {
      return res.json({
        success: true,
        course: { id: course.id, title: course.title, slug: course.slug },
        hasCourseAccess: false
      });
    }

    // Device tracking / limit protection (max 2 devices per student)
    const deviceId = String(req.headers['x-device-id'] || req.query.deviceId || 'default-browser').slice(0, 64);
    const userAgent = String(req.headers['user-agent'] || '').slice(0, 300);
    const ip = String(req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',')[0].trim();

    let deviceBlocked = false;
    let deviceLimitReached = false;

    if (!isAdmin) {
      const existingDevice = await prisma.device.findUnique({
        where: { userId_deviceId: { userId: auth.userId, deviceId } }
      });

      if (existingDevice) {
        if (existingDevice.isBlocked) {
          deviceBlocked = true;
        } else {
          await prisma.device.update({
            where: { id: existingDevice.id },
            data: { lastSeen: now, lastIp: ip || existingDevice.lastIp, userAgent: userAgent || existingDevice.userAgent }
          });
        }
      } else {
        const activeDeviceCount = await prisma.device.count({
          where: { userId: auth.userId, isBlocked: false }
        });

        if (activeDeviceCount >= MAX_ACTIVE_DEVICES) {
          deviceLimitReached = true;
          // Create security alert & notify admins
          await prisma.securityAlert.create({
            data: {
              userId: auth.userId,
              alertType: 'device_limit',
              detail: `Attempted playback from a 3rd device (${deviceId.slice(0, 10)}) at IP ${ip || 'unknown'}.`
            }
          });
          const admins = await prisma.user.findMany({ where: { role: 'ADMIN', isActive: true }, select: { id: true } });
          if (admins.length > 0) {
            await prisma.notification.createMany({
              data: admins.map((adm) => ({
                userId: adm.id,
                title: '⚠️ Device Limit Exceeded',
                message: `Student ${auth.name} attempted to watch "${course.title}" beyond the ${MAX_ACTIVE_DEVICES}-device limit.`,
                type: 'WARNING',
                level: 'alert',
                actionUrl: '/admin?tab=SECURITY',
                actionLabel: 'Inspect Devices'
              }))
            });
          }
        } else {
          await prisma.device.create({
            data: {
              userId: auth.userId,
              deviceId,
              userAgent,
              lastIp: ip || null,
              lastSeen: now
            }
          });
        }
      }
    }

    return res.json({
      success: true,
      hasCourseAccess: true,
      deviceBlocked,
      deviceLimitReached,
      maxDevices: MAX_ACTIVE_DEVICES,
      course: {
        id: course.id,
        title: course.title,
        slug: course.slug,
        description: course.description
      },
      lessons: deviceBlocked || deviceLimitReached ? [] : course.lessons
    });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

// GET /api/student/practice-sessions (History of PPDT, WAT, TAT, SRT, SCT sessions)
router.get('/practice-sessions', async (req: Request, res: Response) => {
  try {
    const auth = extractAuthUser(req);
    if (!auth) {
      return res.status(401).json({ success: false, error: 'Authentication required.' });
    }
    const { moduleType } = req.query;
    const where: any = { userId: auth.userId };
    if (moduleType && String(moduleType).toUpperCase() !== 'ALL') {
      where.moduleType = String(moduleType).toUpperCase();
    }
    const sessions = await prisma.practiceSession.findMany({
      where,
      orderBy: { completedAt: 'desc' },
      take: 100
    });
    return res.json({ success: true, sessions });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

// POST /api/student/practice-sessions (Save completed PPDT / WAT / TAT / SRT / SCT drill)
router.post('/practice-sessions', async (req: Request, res: Response) => {
  try {
    const auth = extractAuthUser(req);
    if (!auth) {
      return res.status(401).json({ success: false, error: 'Authentication required.' });
    }
    const {
      moduleType,
      sessionTitle,
      setNumber,
      completedCount,
      totalItems,
      scorePercent,
      resultLabel,
      summaryJson,
      durationSec
    } = req.body || {};

    if (!moduleType || !sessionTitle || !resultLabel) {
      return res.status(400).json({
        success: false,
        error: 'moduleType, sessionTitle, and resultLabel are required.'
      });
    }

    const normModule = String(moduleType).toUpperCase();
    if (auth.role !== 'ADMIN') {
      const dbUser = await prisma.user.findUnique({
        where: { id: auth.userId },
        select: { isActive: true, ppdtAccess: true, psychAccess: true }
      });
      const allowed =
        dbUser?.isActive &&
        (normModule === 'PPDT' ? dbUser.ppdtAccess : dbUser.psychAccess);
      if (!allowed) {
        return res.status(403).json({
          success: false,
          locked: true,
          error: 'Module access has not been granted by Admin.'
        });
      }
    }

    const session = await prisma.practiceSession.create({
      data: {
        userId: auth.userId,
        moduleType: String(moduleType).toUpperCase(),
        sessionTitle: String(sessionTitle),
        setNumber: setNumber !== undefined && setNumber !== null ? Number(setNumber) : null,
        completedCount: Number(completedCount) || 0,
        totalItems: Number(totalItems) || 0,
        scorePercent:
          scorePercent !== undefined && scorePercent !== null ? Number(scorePercent) : null,
        resultLabel: String(resultLabel),
        summaryJson:
          summaryJson && typeof summaryJson !== 'string'
            ? JSON.stringify(summaryJson)
            : summaryJson || null,
        durationSec: Math.max(0, Number(durationSec) || 0)
      }
    });

    return res.status(201).json({ success: true, session });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

// GET /api/student/profile
router.get('/profile', async (req: Request, res: Response) => {
  try {
    const auth = extractAuthUser(req);
    if (!auth) {
      return res.status(401).json({ success: false, error: 'Authentication required.' });
    }

    const user = await prisma.user.findUnique({
      where: { id: auth.userId },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        role: true,
        targetForce: true,
        avatarUrl: true,
        studentProfile: {
          select: {
            collegeOrUniversity: true,
            studentRoll: true,
            studentPhotoUrl: true,
            batchNumber: true,
            hscResult: true,
            sscResult: true,
            preparationGoal: true,
            bio: true
          }
        }
      }
    });

    if (!user) {
      return res.status(404).json({ success: false, error: 'User not found.' });
    }

    return res.json({ success: true, user });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

// PUT /api/student/profile (Update candidate name, phone, targetForce, college/university & avatar photo)
router.put('/profile', async (req: Request, res: Response) => {
  try {
    const auth = extractAuthUser(req);
    if (!auth) {
      return res.status(401).json({ success: false, error: 'Authentication required.' });
    }

    const {
      name,
      phone,
      targetForce,
      collegeOrUniversity,
      studentRoll,
      batchNumber,
      hscResult,
      sscResult,
      preparationGoal,
      bio,
      avatarUrl
    } = req.body || {};

    const validForces = ['ARMY', 'NAVY', 'AIR_FORCE'];
    const safeForce =
      targetForce && validForces.includes(String(targetForce).toUpperCase())
        ? String(targetForce).toUpperCase()
        : undefined;

    let validatedAvatar: string | null | undefined = undefined;
    if (avatarUrl !== undefined) {
      if (avatarUrl === null || avatarUrl === '') {
        validatedAvatar = null;
      } else {
        const raw = String(avatarUrl).trim();
        const isValidDataUrl = /^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(raw);
        const isSafePathOrUrl = raw.startsWith('/api/') || raw.startsWith('/images/') || /^https?:\/\//.test(raw);
        if (!isValidDataUrl && !isSafePathOrUrl) {
          return res.status(400).json({
            success: false,
            error: 'Invalid profile picture format. Please upload a JPG, PNG, or WebP image.'
          });
        }
        // Keep payload lightweight (max ~2MB string)
        if (raw.length > 2_000_000) {
          return res.status(400).json({
            success: false,
            error: 'Profile picture is too large. Please upload an image under 1.5 MB.'
          });
        }
        validatedAvatar = raw;
      }
    }

    if (name !== undefined && !String(name).trim()) {
      return res.status(400).json({ success: false, error: 'Full name cannot be empty.' });
    }

    const cleanCollege =
      collegeOrUniversity !== undefined ? String(collegeOrUniversity).trim() || null : undefined;

    const updatedUser = await prisma.user.update({
      where: { id: auth.userId },
      data: {
        ...(name !== undefined ? { name: String(name).trim() } : {}),
        ...(phone !== undefined ? { phone: String(phone).trim() || null } : {}),
        ...(safeForce !== undefined ? { targetForce: safeForce } : {}),
        ...(validatedAvatar !== undefined ? { avatarUrl: validatedAvatar } : {}),
        studentProfile: {
          upsert: {
            create: {
              collegeOrUniversity: cleanCollege ?? null,
              studentRoll: studentRoll !== undefined ? String(studentRoll).trim() || null : null,
              batchNumber: batchNumber !== undefined ? String(batchNumber).trim() || null : null,
              hscResult: hscResult !== undefined ? String(hscResult).trim() || null : null,
              sscResult: sscResult !== undefined ? String(sscResult).trim() || null : null,
              preparationGoal:
                preparationGoal !== undefined ? String(preparationGoal).trim() || null : null,
              bio: bio !== undefined ? String(bio).trim() || null : null,
              studentPhotoUrl: validatedAvatar ?? null
            },
            update: {
              ...(cleanCollege !== undefined ? { collegeOrUniversity: cleanCollege } : {}),
              ...(studentRoll !== undefined
                ? { studentRoll: String(studentRoll).trim() || null }
                : {}),
              ...(batchNumber !== undefined
                ? { batchNumber: String(batchNumber).trim() || null }
                : {}),
              ...(hscResult !== undefined ? { hscResult: String(hscResult).trim() || null } : {}),
              ...(sscResult !== undefined ? { sscResult: String(sscResult).trim() || null } : {}),
              ...(preparationGoal !== undefined
                ? { preparationGoal: String(preparationGoal).trim() || null }
                : {}),
              ...(bio !== undefined ? { bio: String(bio).trim() || null } : {}),
              ...(validatedAvatar !== undefined ? { studentPhotoUrl: validatedAvatar } : {})
            }
          }
        }
      },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        role: true,
        targetForce: true,
        avatarUrl: true,
        studentProfile: {
          select: {
            collegeOrUniversity: true,
            studentRoll: true,
            studentPhotoUrl: true,
            batchNumber: true,
            hscResult: true,
            sscResult: true,
            preparationGoal: true,
            bio: true
          }
        }
      }
    });

    return res.json({
      success: true,
      message: 'Profile updated successfully.',
      user: updatedUser
    });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

// GET /api/student/sessions (Active logged-in devices, max 2 for candidates)
router.get('/sessions', async (req: Request, res: Response) => {
  try {
    const sessionCheck = await validateAuthSession(req);
    if (!sessionCheck.auth) {
      return res.status(401).json({ success: false, code: sessionCheck.reason, error: 'Authentication required.' });
    }
    const sessions = await prisma.activeSession.findMany({
      where: { userId: sessionCheck.auth.userId },
      select: { id: true, deviceName: true, ipAddress: true, lastSeenAt: true, createdAt: true },
      orderBy: { lastSeenAt: 'desc' }
    });
    return res.json({
      success: true,
      maxDevices: 2,
      currentSessionId: sessionCheck.auth.sessionId || null,
      sessions
    });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

// DELETE /api/student/sessions/:sessionId (Log out an active device session)
router.delete('/sessions/:sessionId', async (req: Request, res: Response) => {
  try {
    const sessionCheck = await validateAuthSession(req);
    if (!sessionCheck.auth) {
      return res.status(401).json({ success: false, code: sessionCheck.reason, error: 'Authentication required.' });
    }
    const target = await prisma.activeSession.findUnique({ where: { id: req.params.sessionId } });
    if (!target || target.userId !== sessionCheck.auth.userId) {
      return res.status(404).json({ success: false, error: 'Device session not found.' });
    }
    await prisma.activeSession.delete({ where: { id: target.id } });
    if (sessionCheck.auth.sessionId === target.id) {
      res.clearCookie('bravo_token', { path: '/' });
    }
    return res.json({
      success: true,
      loggedOutCurrent: sessionCheck.auth.sessionId === target.id,
      message: 'Device session logged out.'
    });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

export default router;
