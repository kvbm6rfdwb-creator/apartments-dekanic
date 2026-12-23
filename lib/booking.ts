import { differenceInCalendarDays, isValid, parseISO, format, addDays } from 'date-fns';

/** A blocked stay. `end` is the check-out day, so that day is free for a new arrival. */
export interface BlockedRange { start: string; end: string }

export const toDay = (d: Date) => format(d, 'yyyy-MM-dd');

export const isNightBlocked = (day: string, blocked: BlockedRange[]) =>
  blocked.some(b => day >= b.start && day < b.end);

export const stayOverlaps = (checkIn: string, checkOut: string, blocked: BlockedRange[]) =>
  blocked.some(b => checkIn < b.end && checkOut > b.start);

export const isValidEmail = (v: string) => v.length <= 254 && /^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]{2,}$/.test(v);

/** Optional field: empty is fine, otherwise 6 to 15 digits with the usual separators. */
export const isValidPhone = (v: string) => {
  if (!v.trim()) return true;
  const digits = v.replace(/\D/g, '');
  return /^[+\d\s()./-]+$/.test(v.trim()) && digits.length >= 6 && digits.length <= 15;
};

export interface BookingInput {
  aptId: string; name: string; email: string; phone: string; message: string;
  guests: number; checkIn: string; checkOut: string; locale: string;
}

const str = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const isDay = (v: string) => /^\d{4}-\d{2}-\d{2}$/.test(v) && isValid(parseISO(v));

export function parseBooking(body: any): { ok: true; data: BookingInput } | { ok: false; field: string } {
  const data: BookingInput = {
    aptId: str(body?.aptId, 60),
    name: str(body?.name, 120).replace(/[\r\n]+/g, ' '),
    email: str(body?.email, 254),
    phone: str(body?.phone, 40),
    message: str(body?.message, 2000),
    guests: Number(body?.guests),
    checkIn: str(body?.checkIn, 10),
    checkOut: str(body?.checkOut, 10),
    locale: str(body?.locale, 5) || 'en',
  };
  if (!data.aptId) return { ok: false, field: 'aptId' };
  if (data.name.length < 2) return { ok: false, field: 'name' };
  if (!isValidEmail(data.email)) return { ok: false, field: 'email' };
  if (!isValidPhone(data.phone)) return { ok: false, field: 'phone' };
  if (!Number.isInteger(data.guests) || data.guests < 1 || data.guests > 30) return { ok: false, field: 'guests' };
  if (!isDay(data.checkIn) || !isDay(data.checkOut)) return { ok: false, field: 'dates' };
  const nights = differenceInCalendarDays(parseISO(data.checkOut), parseISO(data.checkIn));
  // One day of slack: the server may already be in tomorrow or still in yesterday for the guest
  if (nights < 1 || nights > 180 || data.checkIn < toDay(addDays(new Date(), -1))) return { ok: false, field: 'dates' };
  return { ok: true, data };
}
