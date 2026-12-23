import 'server-only';
import { unstable_cache } from 'next/cache';

/**
 * Translates text the owner typed in the admin panel with the Google Translation API.
 * Google detects the source language. Results are cached for 30 days per text.
 */
const translateCached = unstable_cache(
  async (texts: string[], target: string): Promise<string[]> => {
    const res = await fetch(
      `https://translation.googleapis.com/language/translate/v2?key=${process.env.GOOGLE_TRANSLATE_API_KEY}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ q: texts, target, format: 'text' }),
        signal: AbortSignal.timeout(8000),
      });
    if (!res.ok) throw new Error(`Google Translate ${res.status}`);
    const data = await res.json();
    return data.data.translations.map((t: { translatedText: string }) => t.translatedText);
  },
  ['translate-content'],
  { revalidate: 60 * 60 * 24 * 30 },
);

/** Returns the originals if translation is not configured or fails. */
export async function translateContent(texts: string[], locale: string): Promise<string[]> {
  if (locale === 'en' || !process.env.GOOGLE_TRANSLATE_API_KEY || !texts.some(Boolean)) return texts;
  try {
    const filled = texts.filter(Boolean);
    const translated = await translateCached(filled, locale);
    let i = 0;
    return texts.map(t => (t ? translated[i++] || t : t));
  } catch (e) {
    console.warn('[translate]', (e as Error).message);
    return texts;
  }
}
