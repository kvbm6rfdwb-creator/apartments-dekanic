import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { ChevronLeft } from 'lucide-react';
import { getApartment, getPublicSite } from '@/lib/publicData';
import { AMENITY_CATEGORIES } from '@/lib/amenities';
import { translateContent } from '@/lib/translateContent';
import { localeAlternates, ogLocale } from '@/lib/seo';
import { SITE_URL } from '@/lib/siteUrl';
import { fmtEur } from '@/lib/pricing';
import ApartmentFacts from '@/components/ApartmentFacts';
import ApartmentGallery from '@/components/ApartmentGallery';
import { ApartmentRow } from '@/components/ApartmentsSection';
import BookingRequest from '@/components/BookingRequest';
import MobileBookingBar from '@/components/MobileBookingBar';

export const revalidate = 300;
type Params = { params: Promise<{ locale: string; id: string }> };

export async function generateStaticParams() {
  return (await getPublicSite()).apartments.map(a => ({ id: a.slug }));
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { locale, id } = await params;
  const { apt } = await getApartment(id);
  if (!apt) return {};
  const t = await getTranslations({ locale, namespace: 'meta' });
  const [own] = await translateContent([apt.description.slice(0, 300)], locale);
  const title = t('apartmentTitle', { name: apt.name });
  const description = own ? (own.length > 158 ? `${own.slice(0, 155).replace(/\s+\S*$/, '')}…` : own) : t('description');
  return {
    title, description,
    alternates: localeAlternates(locale, `/apartments/${apt.slug}`),
    robots: apt.complete ? undefined : { index: false, follow: true },
    openGraph: {
      type: 'website', siteName: 'Apartments Dekanić', locale: ogLocale(locale), title, description,
      images: [apt.images[0] || '/og-image.jpg'],
    },
  };
}

export default async function ApartmentPage({ params }: Params) {
  const { locale, id } = await params;
  setRequestLocale(locale);
  const { data, apt } = await getApartment(id);
  if (!apt) notFound();

  const t = await getTranslations({ locale });
  const [tagline, description, extraNote] = await translateContent([apt.tagline, apt.description, apt.extraGuestNote], locale);

  const groups = AMENITY_CATEGORIES
    .map(c => ({ id: c.id, items: c.items.filter(i => apt.amenities.includes(i.key)) }))
    .filter(g => g.items.length > 0);
  // Stated in the apartment's settings but not ticked in its amenity list
  const features = [
    apt.seaView && !apt.amenities.includes('seaView') && t('apartments.seaView'),
    apt.balcony && !apt.amenities.includes('terrace') && t('apartments.balcony'),
    apt.parking && !apt.amenities.includes('parking') && t('apartments.parking'),
  ].filter(Boolean) as string[];
  const others = data.apartments.filter(a => a.id !== apt.id);

  const rates = apt.pricing ? [apt.pricing.defaultNightly, ...apt.pricing.seasons.map(s => s.nightly)].filter(n => n > 0) : [];
  const fromPrice = apt.complete && rates.length ? t('booking.fromPrice', { price: fmtEur(Math.min(...rates), locale) }) : '';

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Apartment',
    name: apt.name,
    url: `${SITE_URL}/${locale}/apartments/${apt.slug}`,
    ...(description && { description }),
    ...(apt.images.length && { image: apt.images.slice(0, 5).map(s => (s.startsWith('/') ? SITE_URL + s : s)) }),
    ...(apt.bedrooms && { numberOfBedrooms: apt.bedrooms }),
    ...(apt.bathrooms && { numberOfBathroomsTotal: apt.bathrooms }),
    ...(apt.sizeSqm && { floorSize: { '@type': 'QuantitativeValue', value: apt.sizeSqm, unitCode: 'MTK' } }),
    ...(apt.maxGuests && { occupancy: { '@type': 'QuantitativeValue', maxValue: apt.maxGuests + apt.extraGuests } }),
    containedInPlace: { '@id': `${SITE_URL}/#business` },
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />
      <div className="wrap pb-6 pt-[5.25rem] lg:pb-8">
        <Link href={`/${locale}#apartments`} className="-ml-1 inline-flex items-center gap-1 py-3 text-ink-soft hover:text-ink">
          <ChevronLeft size={18} aria-hidden="true" /> {t('apartments.allApartments')}
        </Link>
        <h1 className="heading mt-1 lg:text-6xl">{apt.name}</h1>
        <p className="mt-3 text-lg text-ink-soft">{tagline || data.property.address}</p>
      </div>

      {apt.images.length > 0 && <ApartmentGallery images={apt.images} name={apt.name} />}

      <div className="wrap grid gap-x-16 gap-y-14 pb-20 pt-10 lg:grid-cols-[minmax(0,1fr)_26rem] lg:pt-14">
        <div className="min-w-0 space-y-14">
          <ApartmentFacts apt={apt} className="grid grid-cols-2 gap-x-8 gap-y-6 sm:flex sm:flex-wrap sm:gap-x-14" />
          {extraNote && <p className="!mt-6 text-ink-soft">{extraNote}</p>}

          {description && (
            <section>
              <h2 className="text-3xl lg:text-4xl">{t('apartments.aboutApartment')}</h2>
              <p className="mt-5 max-w-[68ch] whitespace-pre-line text-lg leading-relaxed">{description}</p>
            </section>
          )}

          {(groups.length > 0 || features.length > 0) && (
            <section>
              <h2 className="text-3xl lg:text-4xl">{t('apartments.amenities')}</h2>
              {features.length > 0 && <p className="mt-5 text-lg">{features.join(', ')}</p>}
              <div className="mt-7 columns-2 gap-x-6 sm:gap-x-12 xl:columns-3">
                {groups.map(g => (
                  <div key={g.id} className="mb-9 break-inside-avoid border-t border-karst-300 pt-4">
                    <h3 className="!font-sans !font-semibold">{t(`amenityGroups.${g.id}`)}</h3>
                    <ul className="mt-2.5 space-y-1.5 text-ink-soft">
                      {g.items.map(i => <li key={i.key}>{t(`amenityNames.${i.key}`)}</li>)}
                    </ul>
                  </div>
                ))}
              </div>
            </section>
          )}

          {!apt.complete && (
            <section className="border-l-4 border-apricot-400 bg-white p-6 sm:p-8">
              <h2 className="text-2xl sm:text-3xl">{t('apartments.detailsOnRequest')}</h2>
              <p className="mt-3 text-lg text-ink-soft">{t('apartments.askHost')}</p>
              <p className="mt-5 flex flex-wrap gap-x-8 gap-y-2 text-lg">
                <a className="link py-1" href={`tel:${data.property.phone.replace(/[^+\d]/g, '')}`}>{data.property.phone}</a>
                <a className="link py-1 [overflow-wrap:anywhere]" href={`mailto:${data.property.email}`}>{data.property.email}</a>
              </p>
            </section>
          )}
        </div>

        <div className="lg:sticky lg:top-24 lg:self-start">
          {fromPrice && <p className="mb-4 hidden font-serif text-2xl lg:block">{fromPrice}</p>}
          <BookingRequest apt={apt} whatsapp={data.property.whatsapp} email={data.property.email} />
        </div>
      </div>

      {others.length > 0 && (
        <section className="section border-t border-karst-200 bg-white">
          <div className="wrap">
            <h2 className="heading">{t('apartments.otherApartments')}</h2>
            <ul className="mt-10 border-b border-karst-200">{others.map(a => <ApartmentRow key={a.id} apt={a} />)}</ul>
          </div>
        </section>
      )}
      <MobileBookingBar text={fromPrice || apt.name} label={t('nav.checkAvailability')} />
    </>
  );
}
