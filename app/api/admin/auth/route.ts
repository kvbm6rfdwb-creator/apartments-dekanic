import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { createSessionToken, getAdminPassword, safeEqual, SESSION_COOKIE, sessionCookieOptions } from '@/lib/auth';
import { clientIP, createRateLimiter } from '@/lib/rateLimit';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const limited = createRateLimiter(8, 10 * 60_000);

export async function POST(req: Request) {
  if (limited(clientIP(req))) {
    return NextResponse.json({ error: 'Too many attempts. Try again in 10 minutes.' }, { status: 429 });
  }
  const { password } = await req.json().catch(() => ({}));
  const adminPassword = await getAdminPassword();
  if (!adminPassword) return NextResponse.json({ error: 'No password configured. Complete setup first.' }, { status: 401 });
  if (typeof password !== 'string' || !safeEqual(password, adminPassword)) {
    return NextResponse.json({ error: 'Incorrect password' }, { status: 401 });
  }
  (await cookies()).set(SESSION_COOKIE, createSessionToken(adminPassword), sessionCookieOptions);
  return NextResponse.json({ success: true });
}

export async function DELETE() {
  (await cookies()).delete(SESSION_COOKIE);
  return NextResponse.json({ success: true });
}
