import { addDays, differenceInCalendarDays, format } from 'date-fns';

export interface Season {
  name?: string;
  from: string;   // "MM-DD"
  to:   string;   // "MM-DD"
  nightly: number;
  minStay?: number;
}
export interface Fee {
  name:      string;
  amount:    number;
  type:      'per_stay' | 'per_night' | 'per_person';
  showGuest: boolean;   // if false, only shown in admin/host view
}
export interface Pricing {
  defaultNightly: number;
  cleaningFee?:   number;  // legacy, prefer fees[]
  fees:           Fee[];
  seasons:        Season[];
}

/** Seasons may wrap over New Year, such as 10-01 to 05-31. */
export function seasonForDate(date: Date, seasons: Season[] = []): Season | undefined {
  const md = format(date, 'MM-dd');
  return seasons.find(s =>
    s.from > s.to ? md >= s.from || md <= s.to : md >= s.from && md <= s.to);
}

export function nightlyRateForDate(date: Date, pricing: Pricing): number {
  return seasonForDate(date, pricing.seasons)?.nightly ?? pricing.defaultNightly;
}

export function minStayForDate(date: Date, seasons: Season[] | undefined, fallback = 1): number {
  return Math.max(1, seasonForDate(date, seasons)?.minStay ?? fallback);
}

export interface FeeBreakdown { name: string; amount: number; showGuest: boolean }
export interface PriceBreakdown {
  nights:      number;
  subtotal:    number;
  feesGuest:   FeeBreakdown[];   // fees visible to guest
  feesHost:    FeeBreakdown[];   // all fees (host view)
  totalGuest:  number;           // what guest sees
  totalHost:   number;           // full cost incl hidden fees
  perNight:    number;
  nightGroups: { label: string; nights: number; rate: number; subtotal: number }[];
}

export function calcPrice(from: Date, to: Date, pricing: Pricing, guests = 1): PriceBreakdown {
  const nights = differenceInCalendarDays(to, from);
  const groups = new Map<number, { label: string; nights: number; rate: number }>();

  for (let i = 0; i < nights; i++) {
    const day = addDays(from, i);   // calendar days, so clock changes cannot repeat a night
    const season = seasonForDate(day, pricing.seasons);
    const rate = season?.nightly ?? pricing.defaultNightly;
    const group = groups.get(rate) || { label: season?.name || 'Base rate', nights: 0, rate };
    group.nights++;
    groups.set(rate, group);
  }

  const nightGroups = [...groups.values()].map(g => ({ ...g, subtotal: g.nights * g.rate }));
  const subtotal = nightGroups.reduce((s, g) => s + g.subtotal, 0);

  const feesHost: FeeBreakdown[] = (pricing.fees || []).map(f => ({
    name: f.name,
    showGuest: f.showGuest,
    amount: f.type === 'per_night' ? f.amount * nights : f.type === 'per_person' ? f.amount * guests : f.amount,
  }));
  const feesGuest = feesHost.filter(f => f.showGuest);
  const sum = (fees: FeeBreakdown[]) => fees.reduce((s, f) => s + f.amount, 0);

  return {
    nights, subtotal, feesGuest, feesHost, nightGroups,
    totalGuest: subtotal + sum(feesGuest),
    totalHost:  subtotal + sum(feesHost),
    perNight:   nights > 0 ? subtotal / nights : pricing.defaultNightly,
  };
}

/** Whole euros stay short; cents are shown when there are any, so a sum always adds up. */
export function fmtEur(n: number, locale = 'de-DE'): string {
  return new Intl.NumberFormat(locale, {
    style: 'currency', currency: 'EUR',
    minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2,
  }).format(n);
}
