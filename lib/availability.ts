import 'server-only';
import type { BlockedRange } from './booking';

const day = (v: string) => `${v.slice(0, 4)}-${v.slice(4, 6)}-${v.slice(6, 8)}`;

export function parseIcal(text: string): BlockedRange[] {
  // RFC 5545: a line that starts with a space or tab continues the previous one
  const lines = text.replace(/\r\n?/g, '\n').replace(/\n[ \t]/g, '').split('\n');
  const blocked: BlockedRange[] = [];
  let event: { start?: string; end?: string; cancelled?: boolean } | null = null;
  for (const line of lines) {
    if (line === 'BEGIN:VEVENT') { event = {}; continue; }
    if (line === 'END:VEVENT') {
      if (event?.start && !event.cancelled) {
        const next = new Date(`${event.start}T12:00:00Z`);
        next.setUTCDate(next.getUTCDate() + 1);
        const oneNight = next.toISOString().slice(0, 10);
        blocked.push({ start: event.start, end: event.end && event.end > event.start ? event.end : oneNight });
      }
      event = null; continue;
    }
    if (!event) continue;
    const start = line.match(/^DTSTART[^:]*:(\d{8})/);
    const end = line.match(/^DTEND[^:]*:(\d{8})/);
    if (start) event.start = day(start[1]);
    if (end) event.end = day(end[1]);
    if (/^STATUS:CANCELLED/i.test(line)) event.cancelled = true;
  }
  return blocked;
}

/** `complete` is false when a calendar could not be read, so the page can say so. */
export async function getAvailability(apt: any, bookings: any[] = [], fresh = false): Promise<{ blocked: BlockedRange[]; complete: boolean }> {
  // Reservations the family entered by hand, such as a phone booking
  const own: BlockedRange[] = bookings
    .filter(b => (b?.apartment || b?.aptId) === apt?.id && (!b.status || b.status === 'confirmed') && b.checkIn && b.checkOut > b.checkIn)
    .map(b => ({ start: b.checkIn, end: b.checkOut }));
  const urls = Object.values((apt?.ical || {}) as Record<string, string>)
    .filter(u => typeof u === 'string' && /^https:\/\//.test(u));
  let complete = urls.length > 0;
  const lists = await Promise.all(urls.map(async url => {
    try {
      const res = await fetch(url, {
        headers: { 'User-Agent': 'Mozilla/5.0' },
        signal: AbortSignal.timeout(8000),
        ...(fresh ? { cache: 'no-store' as const } : { next: { revalidate: 1800 } }),
      });
      const text = res.ok ? await res.text() : '';
      if (!text.includes('BEGIN:VCALENDAR')) throw new Error(`status ${res.status}`);
      return parseIcal(text);
    } catch (e) {
      complete = false;
      console.warn(`[calendar] ${apt.id}: a feed could not be read:`, (e as Error).message);
      return [];
    }
  }));
  return { blocked: [...own, ...lists.flat()].sort((a, b) => a.start.localeCompare(b.start)), complete };
}
