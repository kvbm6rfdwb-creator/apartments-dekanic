import { NextResponse } from 'next/server';
import { getPublicSite } from '@/lib/publicData';

export const dynamic = 'force-dynamic';

/** Public. Returns only what the website itself shows, never guests, bookings or inquiries. */
export async function GET() {
  const { property, apartments } = await getPublicSite();
  return NextResponse.json({ property, apartments });
}
