import { routing } from '@/routing';
import { SITE_URL } from './siteUrl';

/** Every language version points to itself and lists the others. `path` is '' or '/apartments/x'. */
export function localeAlternates(locale: string, path = '', locales: readonly string[] = routing.locales) {
  const languages: Record<string, string> = Object.fromEntries(
    locales.map(l => [l, `${SITE_URL}/${l}${path}`]));
  languages['x-default'] = `${SITE_URL}/en${path}`;
  return { canonical: `${SITE_URL}/${locale}${path}`, languages };
}

const OG_LOCALE: Record<string, string> = {
  hr: 'hr_HR', en: 'en_GB', de: 'de_DE', it: 'it_IT', fr: 'fr_FR', es: 'es_ES', hu: 'hu_HU', cs: 'cs_CZ', pl: 'pl_PL', sl: 'sl_SI',
};
export const ogLocale = (locale: string) => OG_LOCALE[locale] || 'en_GB';
