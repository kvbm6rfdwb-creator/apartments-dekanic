import Link from 'next/link';
import { getLocale, getTranslations } from 'next-intl/server';
import type { PublicApartment } from '@/lib/publicData';
import { fmtEur, lowestRate } from '@/lib/pricing';
import { apartmentTagline } from '@/lib/ownText';
import ApartmentFacts from './ApartmentFacts';
import Photo from './Photo';

/** An apartment without photos or details yet. Shown only while no apartment is ready. */
export async function ApartmentRow({ apt }: { apt: PublicApartment }) {
  const [t, locale] = await Promise.all([getTranslations(), getLocale()]);
  return (
    <li className="tile flex flex-col gap-5 bg-karst-100 p-7 sm:flex-row sm:items-center sm:justify-between sm:p-9">
      <div>
        <h3 className="text-3xl">{apt.name}</h3>
        {!apt.complete && <p className="mt-1 text-ink-soft">{t('apartments.detailsOnRequest')}</p>}
      </div>
      <Link href={`/${locale}/apartments/${apt.slug}`} className="btn-dark">
        {t(apt.complete ? 'apartments.viewApartment' : 'nav.checkAvailability')}<span className="sr-only">: {apt.name}</span>
      </Link>
    </li>
  );
}

async function Feature({ apt }: { apt: PublicApartment }) {
  const [t, locale] = await Promise.all([getTranslations(), getLocale()]);
  const tagline = await apartmentTagline(apt, locale);
  const href = `/${locale}/apartments/${apt.slug}`;
  const [main, ...rest] = apt.images;
  const extras = [
    apt.seaView && t('apartments.seaView'),
    ...['garden', 'terrace', 'bbq', 'parking', 'ac', 'pool', 'groundFloor'].filter(k => apt.amenities.includes(k)).map(k => t(`amenityNames.${k}`)),
  ].filter(Boolean) as string[];
  const lowest = apt.pricing ? lowestRate(apt.pricing) : 0;
  const photo = (src: string, n: number, className: string, sizes: string) => (
    <div data-rise className={`tile drift bg-karst-200 ${className}`}>
      <Photo src={src} alt={t('gallery.photo', { name: apt.name, n })} fill sizes={sizes} className="object-cover" />
    </div>
  );

  return (
    <article>
      <div className="wrap text-center">
        <h3 className="display text-[clamp(2.9rem,12vw,7.5rem)] tracking-[-.05em]">{apt.name}</h3>
        {tagline && <p className="fill-in mx-auto mt-6 max-w-4xl text-[1.75rem] font-semibold leading-[1.14] tracking-[-.025em] sm:text-4xl lg:text-5xl lg:leading-[1.12]">{tagline}</p>}
        <div className="mt-9 flex flex-wrap justify-center gap-3">
          <Link href={`${href}#booking`} className="btn-dark">{t('nav.checkAvailability')}<span className="sr-only">: {apt.name}</span></Link>
          <Link href={href} className="btn-line">{t('apartments.viewApartment')}<span className="sr-only">: {apt.name}</span></Link>
        </div>
      </div>

      <Link href={href} tabIndex={-1} aria-hidden="true" className="grow relative mt-14 block h-[62svh] min-h-[22rem] overflow-hidden bg-karst-200 sm:h-[88svh] lg:mt-20">
        <Photo src={main} alt="" fill sizes="(orientation: portrait) 80vh, 100vw" className="object-cover" />
      </Link>

      <div className="wrap mt-4 grid gap-4 md:grid-cols-6 lg:mt-5 lg:gap-5">
        <div data-rise className="tile bg-karst-100 p-8 sm:p-10 md:col-span-6 lg:p-12">
          <ApartmentFacts apt={apt} className="grid grid-cols-2 gap-x-6 gap-y-9 lg:grid-cols-4" />
        </div>
        {rest[0] && photo(rest[0], 2, 'aspect-[4/3] md:col-span-4 md:aspect-auto md:min-h-[27rem]', '(min-width: 768px) 66vw, 100vw')}
        <div data-rise className="tile flex flex-col bg-adria-900 p-8 text-white sm:p-10 md:col-span-2">
          <ul className="space-y-2.5 text-[1.3rem] font-semibold leading-tight tracking-[-.015em]">
            {extras.map(x => <li key={x}>{x}</li>)}
          </ul>
        </div>
        {lowest > 0 && (
          <div data-rise className={`tile flex flex-col bg-adria-600 p-8 text-white sm:p-10 ${rest[1] ? 'md:col-span-2' : 'md:col-span-6'}`}>
            <p className="text-3xl font-semibold leading-[1.1] tracking-[-.03em] lg:text-[2.5rem]">{t('booking.fromPrice', { price: fmtEur(lowest, locale) })}</p>
            <p className="mt-4 text-lg leading-snug">{t('booking.taxIncluded')}</p>
          </div>
        )}
        {rest[1] && photo(rest[1], 3, 'aspect-[4/3] md:col-span-4 md:aspect-auto md:min-h-[27rem]', '(min-width: 768px) 66vw, 100vw')}
      </div>
    </article>
  );
}

export default async function ApartmentsSection({ apartments }: { apartments: PublicApartment[] }) {
  const t = await getTranslations('apartments');
  if (!apartments.length) return null;
  const ready = apartments.filter(a => a.complete);
  return (
    <section id="apartments" className="scroll-mt-0 pb-20 pt-24 sm:pb-28 sm:pt-32 lg:pb-36 lg:pt-44">
      <h2 className={ready.length === 1 ? 'sr-only' : 'heading wrap pb-16 text-center lg:pb-24'}>{t('title')}</h2>
      <div className="space-y-28 lg:space-y-44">{ready.map(apt => <Feature key={apt.id} apt={apt} />)}</div>
      {!ready.length && <ul className="wrap space-y-4">{apartments.map(apt => <ApartmentRow key={apt.id} apt={apt} />)}</ul>}
    </section>
  );
}
