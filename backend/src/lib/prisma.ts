import { PrismaClient } from '@prisma/client';

const globalForPrisma = global as unknown as { prisma: PrismaClient };

export const prisma =
  globalForPrisma.prisma ||
  new PrismaClient({
    log: process.env.NODE_ENV === 'development' ? ['error', 'warn'] : ['error'],
  });

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma;

/** Build a case-insensitive `contains` filter compatible with both SQLite and PostgreSQL. */
export function containsInsensitive(value: string) {
  return (process.env.DATABASE_URL || '').startsWith('file:')
    ? { contains: value }
    : { contains: value, mode: 'insensitive' as const };
}

export default prisma;
