import { createHash, randomBytes } from 'node:crypto';
import { cookies } from 'next/headers';
import { getDb } from '@/shared/db/data-source';
import { TABLES } from '@/shared/db/tables';
import type { Session } from '@/shared/db/entities/Session';
import type { User } from '@/shared/db/entities/User';

const COOKIE_NAME = 'session';
const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;

const hash = (token: string) =>
  createHash('sha256').update(token).digest('hex');

export async function createSession(userId: string) {
  const token = randomBytes(32).toString('hex');
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS);
  const db = await getDb();
  await db
    .getRepository<Session>(TABLES.sessions)
    .insert({ id: hash(token), userId, expiresAt });

  (await cookies()).set(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    expires: expiresAt,
    path: '/',
  });
}

export async function destroySession() {
  const store = await cookies();
  const token = store.get(COOKIE_NAME)?.value;
  if (token) {
    const db = await getDb();
    await db
      .getRepository<Session>(TABLES.sessions)
      .delete({ id: hash(token) });
  }
  store.delete(COOKIE_NAME);
}

export async function getCurrentUser(): Promise<User | null> {
  const token = (await cookies()).get(COOKIE_NAME)?.value;
  if (!token) return null;

  const db = await getDb();
  const session = await db
    .getRepository<Session>(TABLES.sessions)
    .findOneBy({ id: hash(token) });
  if (!session || session.expiresAt < new Date()) return null;

  return db.getRepository<User>(TABLES.users).findOneBy({ id: session.userId });
}

export async function requireUser(): Promise<User> {
  const user = await getCurrentUser();
  if (!user) throw new UnauthorizedError();
  return user;
}

export class UnauthorizedError extends Error {}
