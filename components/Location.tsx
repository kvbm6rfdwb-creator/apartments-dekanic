import { getLocale, getTranslations } from 'next-intl/server';
import { translateContent } from '@/lib/translateContent';
import type { PublicSite } from '@/lib/publicData';
import PropertyMap from './PropertyMap';

export default async function Location({ property }: { property: PublicSite['property'] }) {
  const [t, locale] = await Promise.all([getTranslations('location'), getLocale()]);
  const point = `${property.lat},${property.lng}`;
  // Known places have reviewed translations; places the owner added are translated automatically
  const typed = await translateContent(property.nearby.map(n => (n.key ? '' : n.label)), locale);
  const nearby = property.nearby.map((n, i) => ({
    place: n.key ? t(n.key) : typed[i],
    time: t(n.mode, { n: n.minutes }),
  }));
  return (
    <section id="location" className="bg-white">
      <div className="grid grid-cols-1 lg:grid-cols-2">
        <div className="section px-5 sm:px-8 lg:ml-auto lg:w-full lg:max-w-[42rem] lg:pl-12 lg:pr-16">
          <h2 className="heading">{t('title')}</h2>
          <p className="mt-4 text-lg text-ink-soft">{t('subtitle')}</p>
          <dl className="mt-9">
            {nearby.map(({ place, time }) => (
              <div key={place} className="flex items-baseline justify-between gap-6 border-t border-karst-200 py-4 last:border-b">
                <dt className="text-lg">{place}</dt>
                <dd className="text-right font-serif text-xl sm:whitespace-nowrap tabular-nums sm:text-2xl">{time}</dd>
              </div>
            ))}
          </dl>
          <a href={`https://www.google.com/maps/dir/?api=1&destination=${point}`} target="_blank" rel="noopener noreferrer" className="btn-dark mt-9 w-full sm:w-auto">
            {t('directions')}
          </a>
        </div>
        <PropertyMap
          lat={property.lat} lng={property.lng} name={property.name} address={property.address}
          label={t('map')} openLabel={t('openMap')}
          mapsUrl={`https://www.google.com/maps/search/?api=1&query=${point}`}
        />
      </div>
    </section>
  );
}
