import { NextResponse } from 'next/server';
import { isAuthenticated } from '@/lib/auth';
import { loadSiteData } from '@/lib/loadData';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  if (!(await isAuthenticated(req))) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  try {
    const data = await loadSiteData();
    return NextResponse.json(data);
  } catch (e: any) {
    console.error('[DATA READ ERROR]', e?.message);
    return NextResponse.json({ error: 'Could not read data' }, { status: 500 });
  }
}
