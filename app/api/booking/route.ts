import { NextResponse } from 'next/server';
import { parseISO, differenceInCalendarDays } from 'date-fns';
import { loadSiteData, loadSiteDataForUpdate, saveSiteData } from '@/lib/loadData';
import { parseBooking, stayOverlaps, type BookingInput } from '@/lib/booking';
import { toApartment } from '@/lib/publicData';
import { getAvailability } from '@/lib/availability';
import { sendBookingEmail } from '@/lib/bookingEmail';
import { calcPrice, minStayForDate } from '@/lib/pricing';
import { clientIP, createRateLimiter } from '@/lib/rateLimit';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const limited = createRateLimiter(10, 60_000);
const fail = (error: string, status: number, extra = {}) => NextResponse.json({ error, ...extra }, { status });
const newId = (prefix: string) => `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;

/** Adds the request to the admin CRM. */
async function recordInquiry(b: BookingInput, totalPrice: number | undefined) {
  const data = await loadSiteDataForUpdate();
  const guests = data.guests || [];
  const inquiries = data.inquiries || [];
  const now = new Date().toISOString();

  // A guest who retries after a delivery problem is still one inquiry
  const same = (i: any) => i.apartmentId === b.aptId && i.checkIn === b.checkIn &&
    i.checkOut === b.checkOut && i.status === 'inquiry' && String(i.guestEmail).toLowerCase() === b.email.toLowerCase();
  if (inquiries.some(same)) return;

  let guest = guests.find((g: any) => String(g.email).toLowerCase() === b.email.toLowerCase());
  if (guest) {
    guest.tags = [...new Set([...(guest.tags || []), 'repeat'])];
  } else {
    guest = {
      id: newId('guest'), name: b.name, email: b.email, phone: b.phone, country: '',
      tags: [], notes: '', createdAt: now, source: 'Direct',
    };
    guests.push(guest);
  }
  inquiries.push({
    id: newId('inquiry'), guestId: guest.id, guestName: b.name, guestEmail: b.email, guestPhone: b.phone,
    apartmentId: b.aptId, checkIn: b.checkIn, checkOut: b.checkOut, guests: b.guests, message: b.message,
    status: 'inquiry', source: 'Direct', totalPrice, createdAt: now, notes: '', locale: b.locale,
  });
  await saveSiteData({ ...data, guests, inquiries });
}

/** A request, not a reservation: the host confirms every stay personally. */
export async function POST(req: Request) {
  if (limited(clientIP(req))) return fail('rate_limited', 429);

  const body = await req.json().catch(() => null);
  // Hidden field that people never see. Answer normally so a bot learns nothing.
  if (body?.website) return NextResponse.json({ success: true });

  const parsed = parseBooking(body);
  if (!parsed.ok) return fail('invalid', 400, { field: parsed.field });
  const b = parsed.data;

  const data = await loadSiteData();
  const apt = data.apartments?.find((a: any) => a.id === b.aptId);
  if (!apt) return fail('not_found', 404);

  // The same cleaned prices and rules that the guest's browser used
  const terms = toApartment(apt, data.property?.minimumStay);
  const capacity = terms.maxGuests + terms.extraGuests;
  if (capacity > 0 && b.guests > capacity) return fail('invalid', 400, { field: 'guests' });

  const from = parseISO(b.checkIn), to = parseISO(b.checkOut);
  const minStay = minStayForDate(from, terms.minStayRules, terms.pricing?.specials, terms.minStay);
  if (differenceInCalendarDays(to, from) < minStay) return fail('min_stay', 400, { minStay });

  const { blocked, complete } = await getAvailability(apt, data.bookings, true);
  if (stayOverlaps(b.checkIn, b.checkOut, blocked)) return fail('dates_taken', 409);

  const price = terms.pricing
    ? calcPrice(from, to, { ...terms.pricing, fees: apt.pricing?.fees || [] }, b.guests) : null;
  const note = complete
    ? 'Free in the connected calendars when sent'
    : 'NOT CHECKED: a connected calendar could not be read. Please check the dates.';

  const [sent, recorded] = await Promise.all([
    sendBookingEmail(b, apt.name, data.property, price, note),
    recordInquiry(b, price?.totalGuest).then(() => true, e => {
      console.error('[CRM ERROR] The inquiry was not recorded:', e?.message);
      return false;
    }),
  ]);
  console.log('[BOOKING]', JSON.stringify({ apt: b.aptId, checkIn: b.checkIn, checkOut: b.checkOut, sent, recorded }));

  // Without an email nobody is told about the request, so the guest must not see a confirmation
  if (!sent) return fail('not_delivered', 502);
  return NextResponse.json({ success: true });
}
