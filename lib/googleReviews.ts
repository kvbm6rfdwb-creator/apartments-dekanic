import 'server-only';
import { routing } from '@/routing';
import type { PublicReview } from './publicData';

export const PLACE_ID = process.env.GOOGLE_PLACE_ID || 'ChIJediWKvOfY0cRtWIvmjCOJ28';
export const GOOGLE_REVIEWS_URL = `https://www.google.com/maps/place/?q=place_id:${PLACE_ID}`;

export interface GoogleReviews { reviews: PublicReview[]; rating: number | null; count: number | null }
const EMPTY: GoogleReviews = { reviews: [], rating: null, count: null };
const DAY = 24 * 60 * 60;

const review = (r: Partial<PublicReview>, i: number): PublicReview => ({
  id: `google_${i}`, author: 'Google', rating: 5, outOf: 5, date: '', text: '', platform: 'Google', photoUri: '', ...r,
});

async function fromNewApi(locale: string, key: string): Promise<GoogleReviews> {
  const res = await fetch(`https://places.googleapis.com/v1/places/${PLACE_ID}?languageCode=${locale}`, {
    headers: { 'X-Goog-Api-Key': key, 'X-Goog-FieldMask': 'reviews,rating,userRatingCount' },
    signal: AbortSignal.timeout(8000),
    next: { revalidate: DAY },
  });
  if (!res.ok) throw new Error(`Places API ${res.status}`);
  const d = await res.json();
  return {
    rating: d.rating ?? null,
    count: d.userRatingCount ?? null,
    reviews: (d.reviews || []).map((r: any, i: number) => review({
      author: r.authorAttribution?.displayName || 'Google',
      rating: r.rating ?? 5,
      date: r.publishTime?.slice(0, 10) || '',
      text: r.text?.text || r.originalText?.text || '',
      photoUri: r.authorAttribution?.photoUri || '',
    }, i)),
  };
}

async function fromLegacyApi(locale: string, key: string): Promise<GoogleReviews> {
  const res = await fetch(
    `https://maps.googleapis.com/maps/api/place/details/json?place_id=${PLACE_ID}` +
    `&fields=reviews,rating,user_ratings_total&language=${locale}&key=${key}`,
    { signal: AbortSignal.timeout(8000), next: { revalidate: DAY } });
  const d = await res.json();
  if (!res.ok || d.status !== 'OK') throw new Error(`Legacy Places API ${d.status || res.status}`);
  return {
    rating: d.result?.rating ?? null,
    count: d.result?.user_ratings_total ?? null,
    reviews: (d.result?.reviews || []).map((r: any, i: number) => review({
      author: r.author_name || 'Google',
      rating: r.rating ?? 5,
      date: r.time ? new Date(r.time * 1000).toISOString().slice(0, 10) : '',
      text: r.text || '',
      photoUri: r.profile_photo_url || '',
    }, i)),
  };
}

export async function getGoogleReviews(requested: string): Promise<GoogleReviews> {
  const key = process.env.GOOGLE_PLACES_API_KEY;
  if (!key) return EMPTY;
  const locale = (routing.locales as readonly string[]).includes(requested) ? requested : 'en';
  for (const load of [fromNewApi, fromLegacyApi]) {
    try {
      const result = await load(locale, key);
      return { ...result, reviews: result.reviews.filter(r => r.text.trim()) };
    } catch (e) {
      console.warn('[Google reviews]', (e as Error).message);
    }
  }
  return EMPTY;
}
