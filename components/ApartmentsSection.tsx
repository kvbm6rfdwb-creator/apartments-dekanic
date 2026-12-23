import Link from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import type { PublicApartment } from '@/lib/publicData';
import ApartmentFacts from './ApartmentFacts';
import Photo from './Photo';

/** An apartment without photos or details yet. Honest, and still bookable. */
export function ApartmentRow({ apt }: { apt: PublicApartment }) {
  const t = useTranslations();
  const locale = useLocale();
  return (
    <li className="flex flex-col gap-4 border-t border-karst-200 py-7 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <h3 className="text-2xl sm:text-3xl">{apt.name}</h3>
        {!apt.complete && <p className="mt-1 text-ink-soft">{t('apartments.detailsOnRequest')}</p>}
      </div>
      <Link href={`/${locale}/apartments/${apt.slug}`} className="btn-line">
        {t(apt.complete ? 'apartments.viewApartment' : 'nav.checkAvailability')}
        <span className="sr-only">: {apt.name}</span>
      </Link>
    </li>
  );
}

function Feature({ apt, flip }: { apt: PublicApartment; flip: boolean }) {
  const t = useTranslations();
  const locale = useLocale();
  const href = `/${locale}/apartments/${apt.slug}`;
  const [main, ...rest] = apt.images;
  const extras = [
    apt.seaView && t('apartments.seaView'),
    ...apt.amenities
      .filter(k => ['garden', 'bbq', 'terrace', 'parking', 'ac', 'pool'].includes(k))
      .map(k => t(`amenityNames.${k}`)),
  ].filter(Boolean) as string[];

  return (
    <article>
      <div className="grid gap-x-12 gap-y-8 lg:grid-cols-12 lg:items-end">
        <Link href={href} tabIndex={-1} aria-hidden="true"
          className={`relative block aspect-[4/3] overflow-hidden bg-karst-200 sm:aspect-[3/2] lg:col-span-8 ${flip ? 'lg:order-2' : ''}`}>
          <Photo src={main} alt="" fill sizes="(min-width: 1344px) 860px, (min-width: 1024px) 64vw, 100vw" className="object-cover" />
        </Link>
        <div className="lg:col-span-4">
          <h3 className="text-4xl lg:text-5xl">{apt.name}</h3>
          {apt.tagline && <p className="mt-3 text-lg text-ink-soft">{apt.tagline}</p>}
          <ApartmentFacts apt={apt} className="mt-7 grid grid-cols-2 gap-x-8 gap-y-5" />
          {extras.length > 0 && (
            <ul className="mt-7 space-y-1.5 border-t border-karst-200 pt-5">
              {extras.map(x => <li key={x}>{x}</li>)}
            </ul>
          )}
          <Link href={href} className="btn-dark mt-8 w-full sm:w-auto">
            {t('apartments.viewApartment')}<span className="sr-only">: {apt.name}</span>
          </Link>
        </div>
      </div>
      {rest.length >= 3 && (
        <div className="mt-3 hidden grid-cols-3 gap-3 sm:grid">
          {rest.slice(0, 3).map((src, i) => (
            <div key={src} className="relative aspect-[3/2] overflow-hidden bg-karst-200">
              <Photo src={src} alt={t('gallery.photo', { name: apt.name, n: i + 2 })} fill
                sizes="(min-width: 1344px) 420px, 33vw" className="object-cover" />
            </div>
          ))}
        </div>
      )}
    </article>
  );
}

export default function ApartmentsSection({ apartments }: { apartments: PublicApartment[] }) {
  const t = useTranslations('apartments');
  const featured = apartments.filter(a => a.complete);
  const others = apartments.filter(a => !a.complete);
  if (!apartments.length) return null;
  return (
    <section id="apartments" className="section">
      <div className="wrap">
        <h2 className="heading">{t('title')}</h2>
        <p className="mt-4 max-w-2xl text-lg text-ink-soft">{t('subtitle')}</p>
        {featured.length > 0 && (
          <div className="mt-12 space-y-20 lg:space-y-28">
            {featured.map((apt, i) => <Feature key={apt.id} apt={apt} flip={i % 2 === 1} />)}
          </div>
        )}
        {others.length > 0 && (
          <ul className="mt-14 border-b border-karst-200">
            {others.map(apt => <ApartmentRow key={apt.id} apt={apt} />)}
          </ul>
        )}
      </div>
    </section>
  );
}
