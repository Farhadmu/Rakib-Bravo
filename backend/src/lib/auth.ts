import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { Request } from 'express';
import prisma from './prisma';

const JWT_SECRET = process.env.JWT_ACCESS_SECRET || 'bravo_secret_jwt_access_token_military_guard_2026';

export interface TokenPayload {
  userId: string;
  email: string;
  role: 'STUDENT' | 'ADMIN';
  name: string;
  sessionId?: string;
}

export async function hashPassword(password: string): Promise<string> {
  const salt = await bcrypt.genSalt(10);
  return bcrypt.hash(password, salt);
}

export async function comparePassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export function signJwtToken(payload: TokenPayload, expiresIn: any = '7d'): string {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: expiresIn as any });
}

export function verifyJwtToken(token: string): TokenPayload | null {
  try {
    return jwt.verify(token, JWT_SECRET) as TokenPayload;
  } catch {
    return null;
  }
}

export function extractAuthUser(req: Request): TokenPayload | null {
  const authHeader = req.headers['authorization'];
  let token = '';

  if (authHeader && authHeader.startsWith('Bearer ')) {
    token = authHeader.substring(7);
  } else if (req.cookies && req.cookies['bravo_token']) {
    token = req.cookies['bravo_token'];
  }

  if (!token) return null;
  return verifyJwtToken(token);
}

export function parseDeviceName(req: Request, explicitName?: string): string {
  if (explicitName && String(explicitName).trim()) {
    return String(explicitName).trim().slice(0, 80);
  }
  const ua = String(req.headers['user-agent'] || '');
  let browser = 'Browser';
  if (ua.includes('Edg/')) browser = 'Microsoft Edge';
  else if (ua.includes('Chrome/') && !ua.includes('Edg/')) browser = 'Google Chrome';
  else if (ua.includes('Firefox/')) browser = 'Firefox';
  else if (ua.includes('Safari/') && !ua.includes('Chrome/')) browser = 'Safari';
  else if (ua.toLowerCase().includes('node')) browser = 'API Client';

  let os = 'Desktop';
  if (/iPhone/i.test(ua)) os = 'iPhone';
  else if (/iPad/i.test(ua)) os = 'iPad';
  else if (/Android/i.test(ua)) os = 'Android';
  else if (/Windows/i.test(ua)) os = 'Windows';
  else if (/Mac OS X/i.test(ua)) os = 'macOS';
  else if (/Linux/i.test(ua)) os = 'Linux';

  return `${browser} on ${os}`;
}

export function extractClientIp(req: Request): string {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.trim()) {
    return forwarded.split(',')[0].trim();
  }
  return req.ip || 'Unknown IP';
}

export async function validateAuthSession(
  req: Request
): Promise<
  | { auth: TokenPayload; reason?: undefined }
  | { auth: null; reason: 'NO_TOKEN' | 'SESSION_REVOKED' }
> {
  const payload = extractAuthUser(req);
  if (!payload) {
    return { auth: null, reason: 'NO_TOKEN' };
  }

  // Admins bypass candidate device session limits; candidate tokens with sessionId must remain active in DB
  if (payload.sessionId && payload.role !== 'ADMIN') {
    const active = await prisma.activeSession.findUnique({
      where: { id: payload.sessionId }
    });
    if (!active || active.userId !== payload.userId) {
      return { auth: null, reason: 'SESSION_REVOKED' };
    }
    if (Date.now() - active.lastSeenAt.getTime() > 60_000) {
      await prisma.activeSession
        .update({
          where: { id: active.id },
          data: { lastSeenAt: new Date() }
        })
        .catch(() => {});
    }
  }

  return { auth: payload };
}
