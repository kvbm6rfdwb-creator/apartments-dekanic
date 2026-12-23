import { NextResponse } from 'next/server';
import { isAuthenticated } from '@/lib/auth';
import { routing } from '@/routing';
import { translateContent } from '@/lib/translateContent';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Admin only: each call can spend the owner's Google quota. */
export async function POST(req: Request) {
  if (!(await isAuthenticated(req))) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const { texts, locale } = await req.json().catch(() => ({}));
  if (!Array.isArray(texts) || !(routing.locales as readonly string[]).includes(locale)) {
    return NextResponse.json({ error: 'Missing texts or unsupported locale' }, { status: 400 });
  }
  return NextResponse.json({ translations: await translateContent(texts.map(String), locale) });
}
