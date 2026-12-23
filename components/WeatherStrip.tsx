"use client";
import { useEffect, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { WeatherGlyph, type WeatherKind } from './WeatherGlyphs';

interface Weather {
  current: { tempC: number | null; humidity: number | null; windKmh: number | null; kind: WeatherKind };
  airQualityIndex: number;
  days: { date: string; high: number | null; low: number | null; icon: WeatherKind }[];
}

const AQI = ['good', 'moderate', 'usg', 'unhealthy', 'veryUnhealthy', 'hazardous'];

/** Live weather in Baška. The height is reserved, so nothing moves when the data arrives. */
export default function WeatherStrip() {
  const t = useTranslations('weather');
  const locale = useLocale();
  const [data, setData] = useState<Weather | null>(null);

  useEffect(() => {
    const abort = new AbortController();
    fetch('/api/weather', { signal: abort.signal })
      .then(r => (r.ok ? r.json() : null))
      .then(d => { if (d?.current?.tempC != null) setData(d); })
      .catch(() => {});
    return () => abort.abort();
  }, []);

  const facts: [string, string][] = data ? [
    ...(data.current.windKmh != null ? [[t('wind'), `${Math.round(data.current.windKmh)} km/h`]] : []),
    ...(data.current.humidity != null ? [[t('humidity'), `${Math.round(data.current.humidity)} %`]] : []),
    ...(data.airQualityIndex >= 0 ? [[t('airQuality'), t(`aqi.${AQI[data.airQualityIndex]}`)]] : []),
  ] as [string, string][] : [];

  return (
    <div className="bg-adria-900">
      <div className="wrap flex min-h-[11.5rem] flex-col justify-center gap-4 py-4 sm:min-h-[8.5rem] sm:gap-3 xl:min-h-24 xl:flex-row xl:items-center xl:justify-between xl:gap-8">
        <div className="flex flex-col gap-x-6 gap-y-1.5 sm:flex-row sm:items-center">
          <p className="flex items-center gap-2.5 whitespace-nowrap font-serif text-2xl">
            Baška
            {data && <span className="tabular-nums">{Math.round(data.current.tempC!)}°</span>}
          </p>
          {facts.length > 0 && (
            <dl className="flex flex-wrap gap-x-5 text-[.95rem]">
              {facts.map(([label, value]) => (
                <div key={label} className="flex gap-1.5 whitespace-nowrap">
                  <dt className="text-white/75">{label}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
          )}
        </div>
        {data && data.days.length > 0 && (
          <ul className="grid shrink-0 grid-cols-7 gap-1 xl:flex xl:gap-6">
            {data.days.map((d, i) => (
              <li key={d.date} className="flex flex-col items-center gap-0.5 text-[.95rem] xl:flex-row xl:gap-1.5">
                <span className="capitalize text-white/75">
                  {i === 0 ? t('today') : new Date(`${d.date}T12:00:00`).toLocaleDateString(locale, { weekday: 'short' }).replace('.', '')}
                </span>
                <span aria-hidden="true"><WeatherGlyph kind={d.icon} className="h-5 w-5" /></span>
                <span className="whitespace-nowrap tabular-nums">
                  {d.high ?? '–'}°<span className="hidden whitespace-nowrap text-white/75 sm:inline xl:block"> {d.low ?? '–'}°</span>
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
