import 'server-only';
import { getTranslations } from 'next-intl/server';
import { translateContent } from './translateContent';
import hr from '@/messages/hr.json';
import en from '@/messages/en.json';

/** The line the family chose for Apartment Sara has its own translations. Anything else is translated automatically. */
export async function apartmentTagline(apt: { name: string; tagline: string }, locale: string): Promise<string> {
  const known = [hr.apartments.saraText, en.apartments.saraText];
  if (known.includes(apt.tagline) || (!apt.tagline && /\bsara\b/i.test(apt.name))) {
    return (await getTranslations({ locale, namespace: 'apartments' }))('saraText');
  }
  return (await translateContent([apt.tagline], locale))[0];
}
