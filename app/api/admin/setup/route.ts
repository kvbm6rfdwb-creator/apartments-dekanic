import { NextResponse } from 'next/server';
import { mkdir, writeFile } from 'fs/promises';
import path from 'path';
import { cookies } from 'next/headers';
import { createSessionToken, getAdminPassword, SESSION_COOKIE, sessionCookieOptions } from '@/lib/auth';
import { saveSiteData } from '@/lib/loadData';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const setupPath = () => path.join(process.cwd(), 'data', 'setup.json');

// The wizard is for the first run on the owner's own computer. A deployed site takes
// its password from ADMIN_PASSWORD, so a visitor can never claim it.
const wizardAllowed = async () => process.env.NODE_ENV !== 'production' && !(await getAdminPassword());

export async function GET() {
  return NextResponse.json({ completed: !(await wizardAllowed()) });
}

export async function POST(req: Request) {
  if (!(await wizardAllowed())) {
    return NextResponse.json({ error: 'Setup is not available. Set ADMIN_PASSWORD instead.' }, { status: 403 });
  }
  try {
    const { password, data } = await req.json();
    if (typeof password !== 'string' || password.length < 6) {
      return NextResponse.json({ error: 'Password must be at least 6 characters' }, { status: 400 });
    }
    if (!Array.isArray(data?.apartments)) {
      return NextResponse.json({ error: 'Apartment data is missing' }, { status: 400 });
    }
    await mkdir(path.dirname(setupPath()), { recursive: true });
    await saveSiteData(data);
    await writeFile(setupPath(), JSON.stringify({ completed: true, password }), 'utf-8');
    (await cookies()).set(SESSION_COOKIE, createSessionToken(password), sessionCookieOptions);
    return NextResponse.json({ success: true });
  } catch (e) {
    console.error('[SETUP ERROR]', e);
    return NextResponse.json({ error: 'Setup failed' }, { status: 500 });
  }
}
