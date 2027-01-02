import { Router, Request, Response } from 'express';
import crypto from 'crypto';
import prisma from '../lib/prisma';
import {
  hashPassword,
  comparePassword,
  signJwtToken,
  extractAuthUser,
  validateAuthSession,
  parseDeviceName,
  extractClientIp
} from '../lib/auth';

const router = Router();

// POST /api/auth/register
router.post('/register', async (req: Request, res: Response) => {
  try {
    const { name, email, password, phone, targetForce } = req.body;

    if (!name || !String(name).trim() || !email || !String(email).trim() || !password || !phone || !String(phone).trim()) {
      return res.status(400).json({
        success: false,
        error: 'Full name, WhatsApp number, email, and password are all required.'
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const existing = await prisma.user.findUnique({
      where: { email: normalizedEmail }
    });

    if (existing) {
      return res.status(409).json({ success: false, error: 'An account with this email already exists.' });
    }

    const passwordHash = await hashPassword(password);

    const user = await prisma.user.create({
      data: {
        name: name.trim(),
        email: normalizedEmail,
        passwordHash,
        phone: phone ? phone.trim() : null,
        role: 'STUDENT',
        targetForce: targetForce || 'ARMY',
        iqAccess: false,
        ppdtAccess: false,
        psychAccess: false,
        studentProfile: {
          create: {
            preparationGoal: `Preparing for Bangladesh ${targetForce || 'Army'} Officer Commission`
          }
        }
      }
    });

    const deviceKeyRaw = req.body?.deviceId || req.headers['x-device-id'];
    const deviceKey = deviceKeyRaw ? String(deviceKeyRaw).trim().slice(0, 120) : null;
    const deviceName = parseDeviceName(req, req.body?.deviceName);
    const ipAddress = extractClientIp(req);

    const activeSession = await prisma.activeSession.create({
      data: {
        userId: user.id,
        deviceKey,
        deviceName,
        userAgent: String(req.headers['user-agent'] || '').slice(0, 250) || null,
        ipAddress
      }
    });

    const token = signJwtToken({
      userId: user.id,
      email: user.email,
      role: 'STUDENT',
      name: user.name,
      sessionId: activeSession.id
    });

    res.cookie('bravo_token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 7 * 24 * 60 * 60 * 1000 // 7 days
    });

    return res.status(201).json({
      success: true,
      message: 'Cadet registered successfully.',
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        targetForce: user.targetForce,
        iqAccess: false,
        ppdtAccess: false,
        psychAccess: false,
        enrollments: []
      },
      token
    });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message || 'Registration failed.' });
  }
});

// POST /api/auth/login
router.post('/login', async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ success: false, error: 'Email and password are required.' });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const user = await prisma.user.findUnique({
      where: { email: normalizedEmail },
      include: {
        studentProfile: true,
        enrollments: {
          where: {
            status: 'ACTIVE',
            OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }]
          },
          include: { course: true }
        },
        payments: {
          where: { status: 'PENDING_APPROVAL' },
          include: { course: true },
          take: 1
        }
      }
    });

    if (!user) {
      return res.status(401).json({ success: false, error: 'Invalid credentials or account does not exist.' });
    }

    if (!user.isActive) {
      return res.status(403).json({ success: false, error: 'Your account has been suspended by the academy. Contact support.' });
    }

    const isMatch = await comparePassword(password, user.passwordHash);
    if (!isMatch) {
      return res.status(401).json({ success: false, error: 'Invalid password. Check credentials and retry.' });
    }

    const role = user.role === 'ADMIN' ? 'ADMIN' : 'STUDENT';
    const deviceKeyRaw = req.body?.deviceId || req.headers['x-device-id'];
    const deviceKey = deviceKeyRaw ? String(deviceKeyRaw).trim().slice(0, 120) : null;
    const deviceName = parseDeviceName(req, req.body?.deviceName);
    const ipAddress = extractClientIp(req);

    let sessionId: string | undefined;
    if (role !== 'ADMIN') {
      const forceLogoutOthers = Boolean(req.body?.forceLogoutOthers);
      const existingSessions = await prisma.activeSession.findMany({
        where: { userId: user.id },
        orderBy: { lastSeenAt: 'desc' }
      });

      const matching = deviceKey
        ? existingSessions.find((s) => s.deviceKey && s.deviceKey === deviceKey)
        : undefined;

      if (forceLogoutOthers) {
        await prisma.activeSession.deleteMany({
          where: { userId: user.id }
        });
        if (existingSessions.length > 0) {
          await prisma.securityAlert
            .create({
              data: {
                userId: user.id,
                alertType: 'device_takeover',
                detail: `Signed out ${existingSessions.length} previous session(s) and signed in from ${deviceName} (${ipAddress}).`
              }
            })
            .catch(() => {});
        }
        const createdSession = await prisma.activeSession.create({
          data: {
            userId: user.id,
            deviceKey,
            deviceName,
            userAgent: String(req.headers['user-agent'] || '').slice(0, 250) || null,
            ipAddress
          }
        });
        sessionId = createdSession.id;
      } else if (matching) {
        await prisma.activeSession.update({
          where: { id: matching.id },
          data: {
            deviceName,
            ipAddress,
            userAgent: String(req.headers['user-agent'] || '').slice(0, 250) || null,
            lastSeenAt: new Date()
          }
        });
        sessionId = matching.id;
      } else if (existingSessions.length >= 1) {
        await prisma.securityAlert
          .create({
            data: {
              userId: user.id,
              alertType: 'device_limit',
              detail: `Blocked simultaneous login from ${deviceName} (${ipAddress}). Currently signed in on ${existingSessions.length} device/browser.`
            }
          })
          .catch(() => {});

        return res.status(409).json({
          success: false,
          code: 'DEVICE_LIMIT_REACHED',
          maxDevices: 1,
          activeSessions: existingSessions.map((s) => ({
            id: s.id,
            deviceName: s.deviceName || 'Registered Browser',
            ipAddress: s.ipAddress || 'Unknown IP',
            lastSeenAt: s.lastSeenAt,
            createdAt: s.createdAt
          })),
          error:
            'You are already logged in on another device or browser. Please log out from that device first, or choose "Logout from other device & Sign In".'
        });
      } else {
        const createdSession = await prisma.activeSession.create({
          data: {
            userId: user.id,
            deviceKey,
            deviceName,
            userAgent: String(req.headers['user-agent'] || '').slice(0, 250) || null,
            ipAddress
          }
        });
        sessionId = createdSession.id;
      }
    }

    await prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() }
    });

    const token = signJwtToken({
      userId: user.id,
      email: user.email,
      role: role as 'STUDENT' | 'ADMIN',
      name: user.name,
      sessionId
    });

    const isHttps = req.secure || req.headers['x-forwarded-proto'] === 'https';
    res.cookie('bravo_token', token, {
      httpOnly: true,
      secure: isHttps,
      sameSite: 'lax',
      path: '/',
      maxAge: 7 * 24 * 60 * 60 * 1000
    });

    return res.json({
      success: true,
      message: 'Authentication successful.',
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        targetForce: user.targetForce,
        avatarUrl: user.avatarUrl,
        iqAccess: role === 'ADMIN' || Boolean(user.iqAccess),
        ppdtAccess: role === 'ADMIN' || Boolean(user.ppdtAccess),
        psychAccess: role === 'ADMIN' || Boolean(user.psychAccess),
        studentProfile: user.studentProfile,
        enrollments: user.enrollments,
        pendingPayment: user.payments[0] || null
      },
      token
    });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message || 'Login failed.' });
  }
});

// POST /api/auth/google (Google Sign-In)
router.post('/google', async (req: Request, res: Response) => {
  try {
    const { email, name, picture, googleId } = req.body;

    if (!email) {
      return res.status(400).json({ success: false, error: 'Google account email is required.' });
    }

    const normalizedEmail = email.trim().toLowerCase();

    let user = await prisma.user.findUnique({
      where: { email: normalizedEmail },
      include: {
        studentProfile: true,
        enrollments: {
          include: { course: true }
        },
        payments: {
          where: { status: 'PENDING_APPROVAL' },
          include: { course: true },
          take: 1
        }
      }
    });

    if (!user) {
      // Create new student user via Google
      const randomPassword = crypto.randomBytes(16).toString('hex');
      const passwordHash = await hashPassword(randomPassword);

      user = await prisma.user.create({
        data: {
          name: name ? name.trim() : normalizedEmail.split('@')[0],
          email: normalizedEmail,
          passwordHash,
          role: 'STUDENT',
          targetForce: 'ARMY',
          avatarUrl: picture || null,
          studentProfile: {
            create: {
              preparationGoal: 'Preparing for Bangladesh Armed Forces Officer Commission'
            }
          }
        },
        include: {
          studentProfile: true,
          enrollments: {
            include: { course: true }
          },
          payments: {
            include: { course: true },
            take: 1
          }
        }
      });
    } else if (picture && !user.avatarUrl) {
      // Update avatar if not already set
      await prisma.user.update({
        where: { id: user.id },
        data: { avatarUrl: picture }
      });
      user.avatarUrl = picture;
    }

    const role = user.role === 'ADMIN' ? 'ADMIN' : 'STUDENT';

    const token = signJwtToken({
      userId: user.id,
      email: user.email,
      role: role as 'STUDENT' | 'ADMIN',
      name: user.name
    });

    const isHttps = req.secure || req.headers['x-forwarded-proto'] === 'https';
    res.cookie('bravo_token', token, {
      httpOnly: true,
      secure: isHttps,
      sameSite: 'lax',
      path: '/',
      maxAge: 7 * 24 * 60 * 60 * 1000
    });

    const activeEnrollments = user.enrollments.filter(
      (e) => e.status === 'ACTIVE' && (!e.expiresAt || new Date(e.expiresAt) > new Date())
    );

    return res.json({
      success: true,
      message: 'Google authentication successful.',
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        targetForce: user.targetForce,
        avatarUrl: user.avatarUrl,
        iqAccess: role === 'ADMIN' || Boolean(user.iqAccess),
        ppdtAccess: role === 'ADMIN' || Boolean(user.ppdtAccess),
        psychAccess: role === 'ADMIN' || Boolean(user.psychAccess),
        studentProfile: user.studentProfile,
        enrollments: activeEnrollments,
        pendingPayment: user.payments[0] || null
      },
      token
    });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message || 'Google sign-in failed.' });
  }
});

// GET /api/auth/me
router.get('/me', async (req: Request, res: Response) => {
  try {
    const sessionCheck = await validateAuthSession(req);
    if (!sessionCheck.auth) {
      if (sessionCheck.reason === 'SESSION_REVOKED') {
        res.clearCookie('bravo_token', { path: '/' });
      }
      return res.status(401).json({
        success: false,
        user: null,
        code: sessionCheck.reason,
        error:
          sessionCheck.reason === 'SESSION_REVOKED'
            ? 'This device session was logged out.'
            : undefined
      });
    }
    const auth = sessionCheck.auth;

    const user = await prisma.user.findUnique({
      where: { id: auth.userId },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        role: true,
        isActive: true,
        lastLoginAt: true,
        createdAt: true,
        targetForce: true,
        avatarUrl: true,
        iqAccess: true,
        ppdtAccess: true,
        psychAccess: true,
        studentProfile: true,
        activeSessions: {
          select: { id: true, deviceName: true, ipAddress: true, lastSeenAt: true, createdAt: true },
          orderBy: { lastSeenAt: 'desc' }
        },
        enrollments: {
          include: {
            course: true
          }
        },
        payments: {
          where: { status: 'PENDING_APPROVAL' },
          include: { course: true },
          take: 1
        }
      }
    });

    if (!user || !user.isActive) {
      return res.status(403).json({ success: false, user: null, error: 'Account inactive or not found.' });
    }

    const unreadNotifications = await prisma.notification.count({
      where: { userId: auth.userId, isRead: false }
    });

    const activeEnrollments = user.enrollments.filter(
      (e) => e.status === 'ACTIVE' && (!e.expiresAt || new Date(e.expiresAt) > new Date())
    );

    return res.json({
      success: true,
      currentSessionId: auth.sessionId || null,
      user: {
        ...user,
        iqAccess: user.role === 'ADMIN' || Boolean(user.iqAccess),
        ppdtAccess: user.role === 'ADMIN' || Boolean(user.ppdtAccess),
        psychAccess: user.role === 'ADMIN' || Boolean(user.psychAccess),
        enrollments: activeEnrollments,
        allEnrollments: user.enrollments,
        pendingPayment: user.payments[0] || null,
        unreadNotifications
      }
    });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

// POST /api/auth/logout
router.post('/logout', async (req: Request, res: Response) => {
  try {
    const auth = extractAuthUser(req);
    if (auth?.sessionId) {
      await prisma.activeSession.deleteMany({
        where: { id: auth.sessionId }
      });
    }
  } catch {}
  res.clearCookie('bravo_token', { path: '/' });
  return res.json({ success: true, message: 'Logged out successfully.' });
});

export default router;
