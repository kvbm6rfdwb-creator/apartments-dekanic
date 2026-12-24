import Link from 'next/link';
import { getLocale, getTranslations } from 'next-intl/server';
import { translateContent } from '@/lib/translateContent';
import type { PublicSite } from '@/lib/publicData';
import { GUIDE_TOPICS, guideLocale } from '@/lib/guide';
import PropertyMap from './PropertyMap';
import Photo from './Photo';

export default async function Location({ property, photos }: { property: PublicSite['property']; photos: PublicSite['site']['photos'] }) {
  const [t, tg, locale] = await Promise.all([getTranslations('location'), getTranslations('guide'), getLocale()]);
  const point = `${property.lat},${property.lng}`;
  // Known places have reviewed translations; places the owner added are translated automatically
  const typed = await translateContent(property.nearby.map(n => (n.key ? '' : n.label)), locale);
  const nearby = property.nearby.map((n, i) => ({ place: n.key ? t(n.key) : typed[i], time: t(n.mode, { n: n.minutes }) }));
  const guideLang = guideLocale(locale);
  return (
    <section id="location">
      <div className="relative h-[70svh] min-h-[24rem] lg:h-[100svh]">
        <div className="grow absolute inset-0 overflow-hidden bg-adria-900">
          <Photo src={photos.bay} alt="" fill sizes="(orientation: portrait) 80vh, 100vw" className="object-cover saturate-[1.12]" />
          <div className="absolute inset-0 bg-[linear-gradient(to_top,rgba(3,18,30,.78)_0,rgba(3,18,30,.35)_32%,rgba(3,18,30,0)_60%)]" />
        </div>
        <div className="absolute inset-x-0 bottom-0 pb-[14%] text-white sm:pb-[8%]">
          <div className="wrap text-center">
            <h2 className="heading">{t('title')}</h2>
            <p className="mx-auto mt-4 max-w-2xl text-lg leading-snug sm:text-2xl sm:leading-snug">{t('subtitle')}</p>
          </div>
        </div>
      </div>

      <div className="wrap mt-4 grid gap-4 lg:mt-5 lg:grid-cols-4 lg:gap-5">
        <dl className="grid grid-cols-2 gap-4 lg:col-span-4 lg:grid-cols-4 lg:gap-5">
          {nearby.map(({ place, time }) => (
            <div key={place} data-rise className="tile flex flex-col-reverse justify-end gap-2 bg-karst-100 p-5 sm:p-8">
              <dt className="text-ink-soft sm:text-lg">{place}</dt>
              <dd className="text-[1.45rem] font-semibold leading-[1.1] tracking-[-.03em] tabular-nums sm:text-[2.1rem]">{time}</dd>
            </div>
          ))}
        </dl>
        <div data-rise className="tile lg:col-span-4">
          <PropertyMap
            lat={property.lat} lng={property.lng} name={property.name} address={property.address}
            label={t('map')} openLabel={t('directions')}
            mapsUrl={`https://www.google.com/maps/dir/?api=1&destination=${point}`}
          />
        </div>
      </div>

      <div className="wrap pb-20 pt-20 sm:pb-28 lg:pb-36 lg:pt-32">
        <h2 data-rise className="heading text-center">{tg('title')}</h2>
        <ul className="mt-12 grid gap-4 md:grid-cols-3 lg:mt-16 lg:gap-5">
          {GUIDE_TOPICS.map(({ key, slug }, i) => (
            <li key={key} data-rise style={{ '--delay': `${i * 90}ms` } as React.CSSProperties}>
              <Link href={`/${guideLang}/baska/${slug}`} className="tile drift group block aspect-[4/3] bg-adria-900 text-white md:aspect-[3/4]">
                <Photo src={photos[key]} alt="" fill sizes="(min-width: 768px) 33vw, 100vw" className="object-cover" />
                <span className="absolute inset-0 bg-[linear-gradient(to_top,rgba(3,18,30,.82)_0,rgba(3,18,30,0)_60%)]" />
                <span className="absolute inset-x-0 bottom-0 p-7 text-[1.75rem] font-semibold leading-[1.1] tracking-[-.03em] sm:p-8 lg:text-4xl">
                  {tg(key)}
                  {guideLang !== locale && <span className="mt-1.5 block text-lg font-normal tracking-normal text-white/85">{tg('inEnglish')}</span>}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
