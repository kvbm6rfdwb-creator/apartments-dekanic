import type { MetadataRoute } from 'next';
import { routing } from '@/routing';
import { getPublicSite } from '@/lib/publicData';
import { localeAlternates } from '@/lib/seo';

export const revalidate = 300;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { apartments } = await getPublicSite();
  // An apartment without photos or details is not worth a search result yet
  const paths = ['', ...apartments.filter(a => a.complete).map(a => `/apartments/${a.slug}`)];
  return paths.flatMap(path => routing.locales.map(locale => {
    const { canonical, languages } = localeAlternates(locale, path);
    return { url: canonical, alternates: { languages } };
  }));
}
