import { Prisma } from '@prisma/client';

/**
 * True when a write was rejected by a unique index: Prisma reports P2002 for model queries,
 * and P2010 wrapping PostgreSQL's 23505 for raw queries.
 */
export function isUniqueViolation(error: unknown): boolean {
  if (!(error instanceof Prisma.PrismaClientKnownRequestError)) return false;
  return error.code === 'P2002' || (error.code === 'P2010' && error.meta?.code === '23505');
}
