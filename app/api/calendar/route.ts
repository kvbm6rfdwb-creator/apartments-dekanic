import { NextResponse } from 'next/server';
import { loadSiteData } from '@/lib/loadData';
import { getAvailability } from '@/lib/availability';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Uses the calendar links saved in the admin panel. */
export async function GET(req: Request) {
  const id = new URL(req.url).searchParams.get('apt');
  const data = await loadSiteData();
  const apt = data.apartments?.find((a: any) => a.id === id);
  if (!apt) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  const availability = await getAvailability(apt, data.bookings);
  return NextResponse.json(availability, {
    headers: {
      // Do not let the CDN keep an incomplete calendar for half an hour
      'Cache-Control': availability.complete
        ? 'public, s-maxage=900, stale-while-revalidate=1800'
        : 'no-store',
    },
  });
}
