import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { getPublicSite, type PublicSite } from '@/lib/publicData';
import { getGoogleReviews } from '@/lib/googleReviews';
import { translateContent } from '@/lib/translateContent';
import { localeAlternates } from '@/lib/seo';
import { SITE_URL } from '@/lib/siteUrl';
import { fmtEur, lowestRate } from '@/lib/pricing';
import Hero from '@/components/Hero';
import WeatherCard from '@/components/WeatherCard';
import BookingBar from '@/components/BookingBar';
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
    hero:       <Hero key="hero" image={site.photos.hero} title={title} subtitle={subtitle} buttonText={buttonText} />,
    whyBook:    <WhyBook key="whyBook" />,
    apartments: <ApartmentsSection key="apartments" apartments={apartments} />,
    reviews:    <Reviews key="reviews" google={google} own={reviews} />,
    location:   <Location key="location" property={property} photos={site.photos} />,
    contact:    <Contact key="contact" property={property} photo={site.photos.evening} />,
    weather:    <WeatherCard key="weather" />,
  };

  // The forecast is always shown. Without a place of its own it sits before the map.
  const order = [...sections];
  if (!order.includes('weather')) {
    const at = order.findIndex(id => id === 'location' || id === 'contact');
    order.splice(at < 0 ? order.length : at, 0, 'weather');
  }
  const t = await getTranslations({ locale });
  const only = apartments.length === 1 && apartments[0].complete ? apartments[0] : null;
  const lowest = Math.min(...apartments.map(a => (a.pricing ? lowestRate(a.pricing) : 0)).filter(Boolean));

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'LodgingBusiness',
    '@id': `${SITE_URL}/#business`,
    name: property.name,
    url: `${SITE_URL}/${locale}`,
    image: site.photos.hero.startsWith('/') ? `${SITE_URL}${site.photos.hero}` : site.photos.hero,
    telephone: property.phone,
    email: property.email,
    address: { '@type': 'PostalAddress', streetAddress: property.address.split(',')[0], addressLocality: 'Baška', addressCountry: 'HR' },
    geo: { '@type': 'GeoCoordinates', latitude: property.lat, longitude: property.lng },
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />
      {order.map(id => blocks[id])}
      {apartments.length > 0 && (
        <BookingBar
          name={only?.name || property.name} label={t('nav.checkAvailability')}
          text={Number.isFinite(lowest) ? t('booking.fromPrice', { price: fmtEur(lowest, locale) }) : ''}
          href={only ? `/${locale}/apartments/${only.slug}#booking` : '#apartments'}
        />
      )}
    </>
  );
}
