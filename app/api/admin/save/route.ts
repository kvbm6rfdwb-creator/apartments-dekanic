import { NextResponse } from 'next/server';
import { isAuthenticated } from '@/lib/auth';
import { loadSiteDataForUpdate, saveSiteData } from '@/lib/loadData';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  if (!(await isAuthenticated(req))) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  try {
    const data = await req.json();
    if (!Array.isArray(data?.apartments) || !data.property || !data.site) {
      return NextResponse.json({ error: 'Incomplete data was not saved' }, { status: 400 });
    }
    // Guests and inquiries have their own endpoints. Keep the stored ones, so a request
    // that arrived while the admin page was open is not overwritten by this save.
    const current = await loadSiteDataForUpdate();
    // Someone else saved in the meantime, for example on another phone
    if ((current.rev || 0) !== (data.rev || 0)) return NextResponse.json({ error: 'conflict' }, { status: 409 });
    const rev = (current.rev || 0) + 1;
    await saveSiteData({ ...data, rev, guests: current.guests || [], inquiries: current.inquiries || [] });
    return NextResponse.json({ success: true, rev });
  } catch (e: any) {
    console.error('[SAVE ERROR]', e?.message);
    return NextResponse.json({ error: 'Failed to save' }, { status: 500 });
  }
}
