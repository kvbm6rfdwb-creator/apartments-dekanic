import { addDays, format, parseISO } from 'date-fns';
import { withTaxIncluded, includedCosts, type Season } from './pricing';

/** Everything the admin panel stores. Loose on purpose: older entries miss newer fields. */
export type SiteData = Record<string, any> & { apartments: any[]; property: any; site: any };
export interface Booking {
  id: string; guestName: string; guestEmail: string; guestPhone: string; apartment: string; checkIn: string; checkOut: string;
  guests: number; status: 'confirmed' | 'pending' | 'cancelled'; source: string; totalPrice: number; notes: string;
  platformFee?: number; cleaningFee?: number;
}

export const day = (d: Date) => format(d, 'yyyy-MM-dd');
export const shift = (iso: string, by: number) => day(addDays(parseISO(iso), by));
export const nightsBetween = (a: string, b: string) => (a && b ? Math.max(0, Math.round((Date.parse(b) - Date.parse(a)) / 864e5)) : 0);
export const newId = (prefix: string) => `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;

const f = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('hr', o);
const short = f({ day: 'numeric', month: 'long' }), long = f({ weekday: 'long', day: 'numeric', month: 'long' }), full = f({ day: 'numeric', month: 'long', year: 'numeric' });
export const hrDay = (iso: string) => (iso ? short.format(parseISO(iso)) : '');
export const hrDayLong = (iso: string) => (iso ? long.format(parseISO(iso)) : '');
export const hrDate = (iso: string) => (iso ? full.format(parseISO(iso)) : '');
export const hrMonth = (d: Date) => {
  const name = ['Siječanj', 'Veljača', 'Ožujak', 'Travanj', 'Svibanj', 'Lipanj', 'Srpanj', 'Kolovoz', 'Rujan', 'Listopad', 'Studeni', 'Prosinac'][d.getMonth()];
  return `${name} ${d.getFullYear()}.`;
};
export const hrRange = (a: string, b: string) =>
  a.slice(0, 7) === b.slice(0, 7) ? `${Number(a.slice(8))}. do ${hrDate(b)}` : `${hrDay(a)} do ${hrDate(b)}`;
/** Croatian plural: 1 noć, 2 noći, 5 noći; 1 gost, 2 gosta, 5 gostiju */
export const plural = (n: number, one: string, few: string, many: string) => {
  const d = n % 10, h = n % 100;
  return `${n} ${d === 1 && h !== 11 ? one : d >= 2 && d <= 4 && (h < 12 || h > 14) ? few : many}`;
};
export const nightsText = (n: number) => plural(n, 'noć', 'noći', 'noći');
export const guestsText = (n: number) => plural(n, 'gost', 'gosta', 'gostiju');
export const eur = (n: number) => new Intl.NumberFormat('hr', {
  style: 'currency', currency: 'EUR', minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2,
}).format(n);

/** Reservations from the old finance screen used other field names. */
export const toBooking = (b: any): Booking => ({
  ...b, apartment: b.apartment || b.aptId || '', totalPrice: Number(b.totalPrice ?? b.totalRevenue ?? 0),
  status: b.status || 'confirmed', source: b.source || 'Direct', guestName: b.guestName || '', guestEmail: b.guestEmail || '',
  guestPhone: b.guestPhone || '', notes: b.notes || '', guests: Number(b.guests) || 2,
});

export type Platform = 'airbnb' | 'booking' | 'direct';
export const platformOf = (source: string): Platform =>
  /airbnb/i.test(source || '') ? 'airbnb' : /booking/i.test(source || '') ? 'booking' : 'direct';
export const PLATFORM_NAMES: Record<Platform, string> = { airbnb: 'Airbnb', booking: 'Booking.com', direct: 'Izravno' };

/** Puts one price on a range of exact dates. Older special prices keep the days outside it. `null` clears the range. */
export function setSpecial(specials: Season[], from: string, to: string, value: Omit<Season, 'from' | 'to'> | null): Season[] {
  const kept = specials.flatMap(s => {
    if (!s.from || !s.to || s.to < from || s.from > to) return [s];
    return [
      ...(s.from < from ? [{ ...s, to: shift(from, -1) }] : []),
      ...(s.to > to ? [{ ...s, from: shift(to, 1) }] : []),
    ];
  });
  return [...kept, ...(value ? [{ ...value, from, to }] : [])].sort((a, b) => a.from.localeCompare(b.from));
}

/** Yearly earnings. Only confirmed stays count. */
export function finance(data: SiteData, year: string, aptId: string) {
  const apartments = data.apartments;
  const rates = { airbnb: Number(data.property?.platformFeeRates?.airbnb ?? 3) / 100, booking: Number(data.property?.platformFeeRates?.booking ?? 15) / 100, direct: 0 };
  const bookings = (data.bookings || []).map(toBooking)
    .filter((b: Booking) => b.status === 'confirmed' && (aptId === 'all' || b.apartment === aptId) && b.checkIn?.startsWith(year))
    .map((b: Booking) => {
      const platform = platformOf(b.source), nights = nightsBetween(b.checkIn, b.checkOut), fee = Number(b.platformFee || 0);
      const fees = apartments.find(a => a.id === b.apartment)?.pricing?.fees;
      return {
        ...b, platform, nights,
        // A fee above the income was saved by an old calculation error
        fee: fee > 0 && fee <= b.totalPrice ? fee : b.totalPrice * rates[platform],
        included: Number(b.cleaningFee) > 0 ? Number(b.cleaningFee) : includedCosts(withTaxIncluded(fees), nights, b.guests),
      };
    });
  const expenses = (data.expenses || []).filter((e: any) => (aptId === 'all' || e.aptId === 'all' || e.aptId === aptId) && e.date?.startsWith(year));
  const sum = (list: any[], key: string) => list.reduce((s, x) => s + Number(x[key] || 0), 0);
  const income = sum(bookings, 'totalPrice'), fees = sum(bookings, 'fee'), included = sum(bookings, 'included'), costs = sum(expenses, 'amount'), nights = sum(bookings, 'nights');
  const y = Number(year), days = ((y % 4 === 0 && y % 100 !== 0) || y % 400 === 0 ? 366 : 365) * (aptId === 'all' ? apartments.length : 1);
  const group = (key: (b: any) => string) => bookings.reduce((m: Record<string, { income: number; nights: number; fee: number; count: number }>, b: any) => {
    const g = (m[key(b)] ||= { income: 0, nights: 0, fee: 0, count: 0 });
    g.income += b.totalPrice; g.nights += b.nights; g.fee += b.fee; g.count++;
    return m;
  }, {});
  const byCategory: Record<string, number> = {};
  expenses.forEach((e: any) => { byCategory[e.category] = (byCategory[e.category] || 0) + Number(e.amount || 0); });
  const profit = income - fees - included - costs;
  return {
    bookings, expenses, income, fees, included, costs, nights, profit, byCategory,
    margin: income ? (profit / income) * 100 : 0, average: nights ? income / nights : 0,
    occupancy: days ? Math.min(100, (nights / days) * 100) : 0, perDay: days ? income / days : 0,
    byPlatform: group(b => b.platform), byApartment: group(b => b.apartment),
    months: Array.from({ length: 12 }, (_, m) => bookings.filter((b: any) => Number(b.checkIn.slice(5, 7)) === m + 1).reduce((s: number, b: any) => s + b.totalPrice, 0)),
  };
}
