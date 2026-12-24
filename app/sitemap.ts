import type { MetadataRoute } from 'next';
import { routing } from '@/routing';
import { getPublicSite } from '@/lib/publicData';
import { localeAlternates } from '@/lib/seo';
import { GUIDE_LOCALES, GUIDE_TOPICS } from '@/lib/guide';

export const revalidate = 300;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { apartments } = await getPublicSite();
  // An apartment without photos or details is not worth a search result yet
  const paths = ['', ...apartments.filter(a => a.complete).map(a => `/apartments/${a.slug}`)];
  const entries = (path: string, locales: readonly string[]) => locales.map(locale => {
    const { canonical, languages } = localeAlternates(locale, path, locales);
    return { url: canonical, alternates: { languages } };
  });
  return [
    ...paths.flatMap(path => entries(path, routing.locales)),
    ...GUIDE_TOPICS.flatMap(t => entries(`/baska/${t.slug}`, GUIDE_LOCALES)),
    ...entries('/legal', ['hr', 'en']),
  ];
}
