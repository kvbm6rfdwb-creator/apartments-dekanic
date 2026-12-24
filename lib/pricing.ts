import { addDays, differenceInCalendarDays, format } from 'date-fns';

/** Price per night by number of guests, such as { "2": 90, "4": 110 }. Missing = standard price. */
export type GuestRates = Record<string, number>;

export interface Season {
  name?: string;
  from: string;   // "MM-DD", every year. Special dates use "YYYY-MM-DD".
  to:   string;   // the last night, included
  nightly: number;
  guestRates?: GuestRates;
  minStay?: number;
}
export interface Fee {
  name:      string;
  amount:    number;
  type:      'per_stay' | 'per_night' | 'per_person';
  showGuest: boolean;   // false: already included in the nightly price, only for the host's analysis
}
export interface Pricing {
  defaultNightly: number;
  guestRates?:    GuestRates;
  cleaningFee?:   number;     // legacy, prefer fees[]
  fees:           Fee[];
  seasons:        Season[];
  specials?:      Season[];   // exact dates in one year. They win over seasons.
}

const TOURIST_TAX = /tourist\s*tax|turisti[cč]ka\s+pristojba|boravi[sš]na\s+pristojba/i;

/** Croatian law: the price shown to a guest already includes the tourist tax. */
export const withTaxIncluded = (fees: Fee[] | undefined): Fee[] =>
  (fees || []).map(f => (TOURIST_TAX.test(f?.name || '') ? { ...f, showGuest: false } : f));

/** Seasons may wrap over New Year, such as 10-01 to 05-31. */
export function seasonForDate<T extends { from: string; to: string }>(date: Date, seasons: T[] = []): T | undefined {
  const md = format(date, 'MM-dd');
  return seasons.find(s =>
    s.from > s.to ? md >= s.from || md <= s.to : md >= s.from && md <= s.to);
}

export function specialForDate(date: Date, specials: Season[] = []): Season | undefined {
  const day = format(date, 'yyyy-MM-dd');
  return specials.find(s => day >= s.from && day <= s.to);
}

/** Special dates first, then the season, then the base price. Each may have its own price per group size. */
export function rateFor(date: Date, pricing: Pricing, guests: number): { rate: number; label: string } {
  const period = specialForDate(date, pricing.specials) || seasonForDate(date, pricing.seasons);
  const source = period || { nightly: pricing.defaultNightly, guestRates: pricing.guestRates, name: 'Base rate' };
  const own = Number(source.guestRates?.[guests]);
  return { rate: own > 0 ? own : source.nightly, label: source.name || 'Season' };
}

export function lowestRate(pricing: Pricing): number {
  const today = format(new Date(), 'yyyy-MM-dd');
  const periods = [
    { nightly: pricing.defaultNightly, guestRates: pricing.guestRates },
    ...pricing.seasons,
    ...(pricing.specials || []).filter(s => s.to >= today),
  ];
  const all = periods.flatMap(p => [p.nightly, ...Object.values(p.guestRates || {})]).map(Number).filter(n => n > 0);
  return all.length ? Math.min(...all) : 0;
}

export interface MinStayRule { from: string; to: string; minStay: number }

/** Special dates may set their own minimum, otherwise the admin's "Minimum Stay Rules" apply. */
export function minStayForDate(date: Date, rules: MinStayRule[], specials: Season[] | undefined, fallback = 1): number {
  return Math.max(1, specialForDate(date, specials)?.minStay || seasonForDate(date, rules)?.minStay || fallback);
}

/** Costs already inside the nightly price, such as cleaning. For the host only. */
export function includedCosts(fees: Fee[] | undefined, nights: number, guests: number): number {
  return withTaxIncluded(fees).filter(f => !f.showGuest).reduce((s, f) => s + feeAmount(f, nights, guests), 0);
}
const feeAmount = (f: Fee, nights: number, guests: number) =>
  Number(f.amount || 0) * (f.type === 'per_night' ? nights : f.type === 'per_person' ? guests : 1);

export interface FeeBreakdown { name: string; amount: number; showGuest: boolean }
export interface PriceBreakdown {
  nights:      number;
  subtotal:    number;
  feesGuest:   FeeBreakdown[];   // fees visible to guest
  feesHost:    FeeBreakdown[];   // all fees, including costs already inside the nightly price
  totalGuest:  number;           // what the guest pays
  perNight:    number;
  nightGroups: { label: string; nights: number; rate: number; subtotal: number }[];
}

export function calcPrice(from: Date, to: Date, pricing: Pricing, guests = 1): PriceBreakdown {
  const nights = differenceInCalendarDays(to, from);
  const groups = new Map<number, { label: string; nights: number; rate: number }>();

  for (let i = 0; i < nights; i++) {
    const day = addDays(from, i);   // calendar days, so clock changes cannot repeat a night
    const { rate, label } = rateFor(day, pricing, guests);
    const group = groups.get(rate) || { label, nights: 0, rate };
    group.nights++;
    groups.set(rate, group);
  }

  const nightGroups = [...groups.values()].map(g => ({ ...g, subtotal: g.nights * g.rate }));
  const subtotal = nightGroups.reduce((s, g) => s + g.subtotal, 0);

  const feesHost: FeeBreakdown[] = withTaxIncluded(pricing.fees).map(f => ({
    name: f.name,
    showGuest: f.showGuest,
    amount: feeAmount(f, nights, guests),
  }));
  const feesGuest = feesHost.filter(f => f.showGuest);
  const sum = (fees: FeeBreakdown[]) => fees.reduce((s, f) => s + f.amount, 0);

  return {
    nights, subtotal, feesGuest, feesHost, nightGroups,
    totalGuest: subtotal + sum(feesGuest),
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
