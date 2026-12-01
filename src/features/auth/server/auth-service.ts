import bcrypt from 'bcryptjs';
import QRCode from 'qrcode';
import speakeasy from 'speakeasy';
import { getDb } from '@/shared/db/data-source';
import { TABLES } from '@/shared/db/tables';
import type { User } from '@/shared/db/entities/User';
import type { SignInInput, SignUpInput } from '../schemas';

const MAX_FAILED_ATTEMPTS = 3;
const LOCK_MS = 24 * 60 * 60 * 1000;

export type SignInResult =
  | { ok: true; user: User }
  | { ok: false; reason: 'invalid' }
  | { ok: false; reason: 'locked'; lockedUntil: Date };

const normalizeEmail = (email: string) => email.trim().toLowerCase();

export async function signUp(input: SignUpInput) {
  const db = await getDb();
  const users = db.getRepository<User>(TABLES.users);
  const email = normalizeEmail(input.email);

  const existing = await users.findOneBy({ email });
  // A never-confirmed account holds no data, so it can be re-registered.
  if (existing?.totpConfirmed) return null;

  const secret = speakeasy.generateSecret({ name: `FinDmy (${email})` });
  const passwordHash = await bcrypt.hash(input.password, 12);

  await users.save({
    ...(existing ?? {}),
    email,
    passwordHash,
    totpSecret: secret.base32,
    totpConfirmed: false,
  });

  return {
    secret: secret.base32,
    qr: await QRCode.toDataURL(secret.otpauth_url!),
  };
}

export async function signIn(input: SignInInput): Promise<SignInResult> {
  const db = await getDb();
  const users = db.getRepository<User>(TABLES.users);
  const user = await users.findOneBy({ email: normalizeEmail(input.email) });
  if (!user) return { ok: false, reason: 'invalid' };

  if (user.lockedUntil && user.lockedUntil > new Date()) {
    return { ok: false, reason: 'locked', lockedUntil: user.lockedUntil };
  }

  const passwordOk = await bcrypt.compare(input.password, user.passwordHash);
  const totpOk =
    passwordOk &&
    speakeasy.totp.verify({
      secret: user.totpSecret,
      encoding: 'base32',
      token: input.token,
      window: 1,
    });

  if (!totpOk) {
    const failedAttempts = user.failedAttempts + 1;
    const locked = failedAttempts >= MAX_FAILED_ATTEMPTS;
    const lockedUntil = locked ? new Date(Date.now() + LOCK_MS) : null;
    await users.update(user.id, {
      failedAttempts: locked ? 0 : failedAttempts,
      lockedUntil,
    });
    return lockedUntil
      ? { ok: false, reason: 'locked', lockedUntil }
      : { ok: false, reason: 'invalid' };
  }

  await users.update(user.id, {
    failedAttempts: 0,
    lockedUntil: null,
    totpConfirmed: true,
  });
  return { ok: true, user };
}
