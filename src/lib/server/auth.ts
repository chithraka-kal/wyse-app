import crypto from 'node:crypto';
import { promisify } from 'node:util';
import { env } from '$env/dynamic/private';
import { eq } from 'drizzle-orm';
import type { Cookies } from '@sveltejs/kit';
import { db } from '$lib/server/db/client';
import { users } from '$lib/server/db/schema';

const pbkdf2 = promisify(crypto.pbkdf2);
// Same parameters as the legacy Next.js app so migrated users can still log in.
const ITERATIONS = 120000;
const KEY_LENGTH = 64;
const DIGEST = 'sha512';

export const SESSION_COOKIE = 'wyse_session';

function secret() {
  const s = env.SESSION_SECRET || env.ADMIN_SECRET;
  if (!s) throw new Error('SESSION_SECRET (or ADMIN_SECRET) must be set');
  return s;
}

function sign(value: string) {
  return crypto.createHmac('sha256', secret()).update(value).digest('hex');
}

export async function hashPassword(password: string) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = (await pbkdf2(password, salt, ITERATIONS, KEY_LENGTH, DIGEST)).toString('hex');
  return { salt, hash };
}

export async function verifyPassword(password: string, salt: string, expectedHash: string) {
  const actual = (await pbkdf2(password, salt, ITERATIONS, KEY_LENGTH, DIGEST)) as Buffer;
  const expected = Buffer.from(expectedHash, 'hex');
  return actual.length === expected.length && crypto.timingSafeEqual(actual, expected);
}

// Token format is identical to the legacy app: base64url(payload).hmac
export function createSessionToken(userId: number | string) {
  const payload = Buffer.from(JSON.stringify({ userId: String(userId), issuedAt: Date.now() })).toString('base64url');
  return `${payload}.${sign(payload)}`;
}

export function parseSessionToken(token: string | undefined | null): number | null {
  if (!token) return null;
  const [payload, signature] = token.split('.');
  if (!payload || !signature) return null;
  const expected = sign(payload);
  if (expected.length !== signature.length) return null;
  if (!crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(signature))) return null;
  try {
    const { userId } = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    const id = Number(userId);
    return Number.isInteger(id) ? id : null;
  } catch {
    return null;
  }
}

export function setSession(cookies: Cookies, userId: number) {
  cookies.set(SESSION_COOKIE, createSessionToken(userId), {
    path: '/',
    httpOnly: true,
    sameSite: 'lax',
    secure: !import.meta.env.DEV,
    maxAge: 60 * 60 * 24 * 30,
  });
}

export function clearSession(cookies: Cookies) {
  cookies.delete(SESSION_COOKIE, { path: '/' });
}

export async function getUserFromCookies(cookies: Cookies) {
  const id = parseSessionToken(cookies.get(SESSION_COOKIE));
  if (!id) return null;
  const [user] = await db
    .select({ id: users.id, username: users.username, displayName: users.displayName })
    .from(users)
    .where(eq(users.id, id));
  return user ?? null;
}
