import 'server-only';
import { unstable_cache } from 'next/cache';
import { loadSiteData, SITE_DATA_TAG } from './loadData';
import { withTaxIncluded, type GuestRates, type MinStayRule, type Pricing, type Season } from './pricing';
import { toNearby, type NearbyPlace } from './nearby';

/**
 * The only shape of the site data that visitors may receive. The stored file also
 * holds guests, inquiries, bookings, expenses and private calendar links, so fields
 * are copied one by one and never spread.
 */
export interface PublicApartment {
  id: string;
  slug: string;
  name: string;
  tagline: string;
  description: string;
  maxGuests: number;
  extraGuests: number;
  extraGuestNote: string;
  bedrooms: number;
  bathrooms: number;
  sizeSqm: number;
  seaView: boolean;
  balcony: boolean;
  parking: boolean;
  amenities: string[];
  images: string[];
  pricing: Pricing | null;
  minStayRules: MinStayRule[];
  minStay: number;
  /** Has real photos and basic facts, so it can be presented in full */
  complete: boolean;
  registrationNumber: string;
  category: string;
}

export interface PublicReview {
  id: string; author: string; rating: number; outOf: number; date: string; text: string; platform: string; photoUri: string;
}

/** Shown on the legal page. Every field is optional until the owner fills it in. */
export interface LegalInfo { ownerName: string; ownerAddress: string; oib: string; objectType: string; authority: string; complaintEmail: string }

/** Photos of Baška around the site. The owner can replace each one in the admin panel. */
export const DEFAULT_PHOTOS = {
  hero: '/images/baska/bay-wide.jpg',
  bay: '/images/baska/bay.jpg',
  beaches: '/images/baska/beach.jpg',
  gettingHere: '/images/hero/1777979010505.jpg',
  thingsToDo: '/images/baska/moon-trail.jpg',
  cove: '/images/baska/vela-luka.jpg',
  evening: '/images/baska/evening.jpg',
};
export type PhotoSlot = keyof typeof DEFAULT_PHOTOS;

export interface PublicSite {
  apartments: PublicApartment[];
  property: { name: string; address: string; phone: string; email: string; whatsapp: string; lat: number; lng: number; nearby: NearbyPlace[]; legal: LegalInfo };
  site: { heroTitle: string; heroSubtitle: string; heroButtonText: string; logoText: string; photos: Record<PhotoSlot, string> };
  sections: string[];
  reviews: PublicReview[];
}

const DEFAULT_SECTIONS = ['hero', 'whyBook', 'reviews', 'apartments', 'location', 'contact'];

const num = (v: unknown) => (Number.isFinite(Number(v)) ? Math.max(0, Number(v)) : 0);
const text = (v: unknown) => (typeof v === 'string' ? v.trim() : '');

// Prompts from the setup file that must never be shown to a guest
const PLACEHOLDER = /^(your tagline here|add your apartment description here|no description yet)/i;
const ownText = (v: unknown) => (PLACEHOLDER.test(text(v)) ? '' : text(v));

// The setup file ships with stock photos. They do not show these apartments.
const isRealPhoto = (src: unknown): src is string =>
  typeof src === 'string' && src.trim() !== '' && !src.includes('images.unsplash.com');

const ratesOf = (v: any): GuestRates => Object.fromEntries(
  Object.entries(v || {}).filter(([k, n]) => /^\d+$/.test(k) && num(n) > 0).map(([k, n]) => [k, num(n)]));

function periodsOf(a: any): { seasons: Season[]; specials: Season[] } {
  const clean = (list: any, date: RegExp): Season[] => (Array.isArray(list) ? list : [])
    .filter((s: any) => date.test(s?.from) && date.test(s?.to) && num(s.nightly) > 0)
    .map((s: any) => ({
      from: s.from, to: s.to, nightly: num(s.nightly), guestRates: ratesOf(s.guestRates), minStay: num(s.minStay) || undefined,
    }));
  return {
    seasons: clean(a.pricing?.seasons, /^\d{2}-\d{2}$/),
    // The names stay private; only dates and prices are needed for a quote
    specials: clean(a.pricing?.specials, /^\d{4}-\d{2}-\d{2}$/),
  };
}

/** The "Minimum Stay Rules" of the admin panel. Older data kept the number inside each price season. */
function minStayRulesOf(a: any): MinStayRule[] {
  const list = Array.isArray(a.minStaySeasons) ? a.minStaySeasons : a.pricing?.seasons || [];
  return list.filter((s: any) => s?.from && s?.to && num(s.minStay) > 0)
    .map((s: any) => ({ from: s.from, to: s.to, minStay: num(s.minStay) }));
}

export function toApartment(a: any, minimumStay: number): PublicApartment {
  const images = (Array.isArray(a.images) ? a.images : []).filter(isRealPhoto);
  const { seasons, specials } = periodsOf(a);
  const defaultNightly = num(a.pricing?.defaultNightly);
  return {
    id: String(a.id),
    slug: String(a.slug || a.id),
    name: text(a.name) || String(a.id),
    tagline: ownText(a.tagline),
    description: ownText(a.description),
    maxGuests: num(a.maxGuests),
    extraGuests: num(a.extraGuests),
    extraGuestNote: text(a.extraGuestNote),
    bedrooms: num(a.bedrooms),
    bathrooms: num(a.bathrooms),
    sizeSqm: num(a.sizeSqm),
    seaView: !!a.features?.seaView,
    balcony: !!a.features?.balcony,
    parking: !!a.features?.parking,
    amenities: (Array.isArray(a.amenities) ? a.amenities : []).filter((k: unknown) => typeof k === 'string'),
    images,
    pricing: defaultNightly > 0 || seasons.length > 0
      ? {
          defaultNightly, seasons, specials, guestRates: ratesOf(a.pricing?.guestRates),
          fees: withTaxIncluded(a.pricing?.fees)
            .filter((f: any) => f?.showGuest)
            .map((f: any) => ({ name: text(f.name), amount: num(f.amount), type: f.type, showGuest: true })),
        }
      : null,
    minStayRules: minStayRulesOf(a),
    minStay: num(minimumStay) || 1,
    registrationNumber: text(a.registrationNumber),
    category: text(a.category),
    complete: images.length > 0 && (num(a.maxGuests) > 0 || num(a.bedrooms) > 0),
  };
}

export function toPublicSite(data: any): PublicSite {
  const p = data?.property || {};
  const s = data?.site || {};
  const phone = text(p.phone) || '+385 98 484 133';
  const all: PublicApartment[] = (data?.apartments || []).filter((a: any) => !a?.hidden).map((a: any) => toApartment(a, p.minimumStay));
  const ready = all.filter(a => a.complete);
  return {
    // Apartments without photos and details stay hidden, unless there is nothing else to show
    apartments: ready.length ? ready : all,
    property: {
      name: text(p.name) || 'Apartments Dekanić',
      address: text(p.address) || 'Skopalj 19, Baška, Otok Krk',
      phone,
      email: text(p.email) || 'dekanic.lucija@gmail.com',
      whatsapp: (text(p.whatsapp) || phone).replace(/\D/g, ''),
      lat: Number(p.mapLat ?? p.lat) || 44.9695,
      lng: Number(p.mapLng ?? p.lng) || 14.745222,
      nearby: toNearby(p.nearby),
      legal: {
        ownerName: text(p.legal?.ownerName), ownerAddress: text(p.legal?.ownerAddress), oib: text(p.legal?.oib),
        objectType: text(p.legal?.objectType), authority: text(p.legal?.authority), complaintEmail: text(p.legal?.complaintEmail),
      },
    },
    site: {
      heroTitle: text(s.heroTitle),
      heroSubtitle: text(s.heroSubtitle),
      heroButtonText: text(s.heroButtonText),
      logoText: text(s.logoText) || 'Apartments Dekanić',
      photos: Object.fromEntries(Object.entries(DEFAULT_PHOTOS).map(([k, v]) => [k, isRealPhoto(s.photos?.[k]) ? s.photos[k] : v])) as Record<PhotoSlot, string>,
    },
    sections: Array.isArray(s.sections) && s.sections.length
      ? s.sections.filter((x: any) => x?.enabled).map((x: any) => String(x.id))
      : DEFAULT_SECTIONS,
    reviews: (data?.reviews || [])
      .filter((r: any) => text(r?.text) && text(r?.author))
      .map((r: any, i: number) => ({
        id: String(r.id || `manual_${i}`),
        author: text(r.author), rating: num(r.rating),
        outOf: r.platform === 'Booking.com' ? 10 : 5,
        date: text(r.date), text: text(r.text), platform: text(r.platform), photoUri: '',
      })),
  };
}

/** Cached for five minutes and refreshed at once when the admin saves. */
export const getPublicSite = unstable_cache(
  async () => toPublicSite(await loadSiteData()),
  ['public-site-v3'],
  { tags: [SITE_DATA_TAG], revalidate: 300 },
);

export async function getApartment(idOrSlug: string) {
  const data = await getPublicSite();
  return { data, apt: data.apartments.find(a => a.id === idOrSlug || a.slug === idOrSlug) };
}
