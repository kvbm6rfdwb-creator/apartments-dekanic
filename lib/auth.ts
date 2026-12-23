import 'server-only';
import { createHmac, createHash, timingSafeEqual } from 'crypto';
import { readFile } from 'fs/promises';
import path from 'path';

export const SESSION_COOKIE = 'admin_session';
export const SESSION_SECONDS = 60 * 60 * 24 * 7;

/** The setup wizard writes data/setup.json locally. Deployments use ADMIN_PASSWORD. */
export async function getAdminPassword(): Promise<string | null> {
  try {
    const setup = JSON.parse(await readFile(path.join(process.cwd(), 'data', 'setup.json'), 'utf-8'));
    if (typeof setup.password === 'string' && setup.password) return setup.password;
  } catch {}
  return process.env.ADMIN_PASSWORD || null;
}

const digest = (s: string) => createHash('sha256').update(s).digest();
export const safeEqual = (a: string, b: string) => timingSafeEqual(digest(a), digest(b));

// The password is part of the key, so sessions cannot be forged from this public
// repository and changing the password signs everyone out.
const sign = (expires: string, password: string) =>
  createHmac('sha256', `${process.env.ADMIN_SESSION_SECRET || ''}:${password}`).update(expires).digest('hex');

export function createSessionToken(password: string): string {
  const expires = String(Date.now() + SESSION_SECONDS * 1000);
  return `${expires}.${sign(expires, password)}`;
}

export async function isAuthenticated(req: Request): Promise<boolean> {
  const password = await getAdminPassword();
  if (!password) return false;
  const raw = (req.headers.get('cookie') || '')
    .split(';').map(c => c.trim()).find(c => c.startsWith(`${SESSION_COOKIE}=`));
  if (!raw) return false;
  const [expires, signature] = decodeURIComponent(raw.slice(SESSION_COOKIE.length + 1)).split('.');
  if (!expires || !signature || !(Number(expires) > Date.now())) return false;
  return safeEqual(signature, sign(expires, password));
}

export const sessionCookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'lax' as const,
  maxAge: SESSION_SECONDS,
  path: '/',
};
