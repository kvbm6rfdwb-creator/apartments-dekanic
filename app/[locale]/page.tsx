import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { getPublicSite, type PublicSite } from '@/lib/publicData';
import { getGoogleReviews } from '@/lib/googleReviews';
import { translateContent } from '@/lib/translateContent';
import { localeAlternates } from '@/lib/seo';
import { SITE_URL } from '@/lib/siteUrl';
import Hero from '@/components/Hero';
import WhyBook from '@/components/WhyBook';
import ApartmentsSection from '@/components/ApartmentsSection';
import Reviews from '@/components/Reviews';
import Location from '@/components/Location';
import Contact from '@/components/Contact';

export const revalidate = 300;
type Params = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { locale } = await params;
  return { alternates: localeAlternates(locale) };
}

/**
 * Hero text typed by the owner is translated when that is configured. If it is still
 * the original English text, the site's own translation is used instead.
 */
async function heroText(site: PublicSite['site'], locale: string) {
  const t = await getTranslations({ locale, namespace: 'hero' });
  const fields = [
    { typed: site.heroTitle, original: 'Your paradise on Island Krk', own: t('title') },
    { typed: site.heroSubtitle, original: 'Directly on the Adriatic coast · Baška · Croatia', own: t('subtitle') },
    { typed: site.heroButtonText, original: 'Explore apartments', own: t('cta') },
  ].map(f => ({ ...f, custom: !!f.typed && f.typed !== f.original }));
  const translated = await translateContent(fields.map(f => (f.custom ? f.typed : '')), locale);
  return fields.map((f, i) => (f.custom ? translated[i] : f.own));
}

export default async function HomePage({ params }: Params) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { site, property, apartments, sections, reviews } = await getPublicSite();
  const [[title, subtitle, buttonText], google] = await Promise.all([
    heroText(site, locale),
    sections.includes('reviews') ? getGoogleReviews(locale) : { reviews: [], rating: null, count: null },
  ]);

  const blocks: Record<string, React.ReactNode> = {
    hero:       <Hero key="hero" image={site.heroImage} title={title} subtitle={subtitle} buttonText={buttonText} />,
    whyBook:    <WhyBook key="whyBook" />,
    apartments: <ApartmentsSection key="apartments" apartments={apartments} />,
    reviews:    <Reviews key="reviews" google={google} own={reviews} />,
    location:   <Location key="location" property={property} />,
    contact:    <Contact key="contact" property={property} />,
    // The forecast is always part of the hero, so 'weather' needs no block of its own
  };

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'LodgingBusiness',
    '@id': `${SITE_URL}/#business`,
    name: property.name,
    url: `${SITE_URL}/${locale}`,
    image: site.heroImage.startsWith('/') ? `${SITE_URL}${site.heroImage}` : site.heroImage,
    telephone: property.phone,
    email: property.email,
    address: { '@type': 'PostalAddress', streetAddress: property.address.split(',')[0], addressLocality: 'Baška', addressCountry: 'HR' },
    geo: { '@type': 'GeoCoordinates', latitude: property.lat, longitude: property.lng },
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />
      {sections.map(id => blocks[id])}
    </>
  );
}
