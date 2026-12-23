import { NextResponse } from 'next/server';
import { getGoogleReviews } from '@/lib/googleReviews';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const locale = new URL(req.url).searchParams.get('locale') || 'en';
  return NextResponse.json(await getGoogleReviews(locale));
}
