"use client";
import { useEffect, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { WeatherGlyph, type WeatherKind } from './WeatherGlyphs';

interface Weather {
  current: { tempC: number | null; humidity: number | null; windKmh: number | null; seaC: number | null; isDay: boolean; kind: WeatherKind };
  airQualityIndex: number;
  days: { date: string; high: number | null; low: number | null; icon: WeatherKind }[];
}

const AQI = ['good', 'moderate', 'usg', 'unhealthy', 'veryUnhealthy', 'hazardous'];
const DAYS = 5;

/** Live weather in Baška. The space is reserved, so nothing moves when the data arrives. */
export default function WeatherCard() {
  const t = useTranslations('weather');
  const locale = useLocale();
  const [data, setData] = useState<Weather | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const abort = new AbortController();
    fetch('/api/weather', { signal: abort.signal })
      .then(r => (r.ok ? r.json() : null))
      .then(d => (d?.current?.tempC != null ? setData(d) : setFailed(true)))
      .catch(() => { if (!abort.signal.aborted) setFailed(true); });
    return () => abort.abort();
  }, []);

  if (failed) return null;
  const now = data?.current;
  const days = (data?.days || []).slice(0, DAYS).filter(d => d.high != null && d.low != null) as { date: string; high: number; low: number; icon: WeatherKind }[];
  const min = Math.min(...days.map(d => d.low)), max = Math.max(...days.map(d => d.high));
  const span = Math.max(1, max - min);
  const facts: [string, string][] = now ? [
    ...(now.seaC != null ? [[t('sea'), `${Math.round(now.seaC)}°`]] : []),
    ...(now.windKmh != null ? [[t('wind'), `${Math.round(now.windKmh)} km/h`]] : []),
    ...(now.humidity != null ? [[t('humidity'), `${Math.round(now.humidity)} %`]] : []),
    ...(data.airQualityIndex >= 0 ? [[t('airQuality'), t(`aqi.${AQI[data.airQualityIndex]}`)]] : []),
  ] as [string, string][] : [];

  return (
    <section aria-label={t('now')} className="section wrap">
      <div data-rise className={`tile on-dark sky ${now && !now.isDay ? 'sky-night' : `sky-${now?.kind || 'sun'}`} min-h-[42rem] p-6 text-white sm:p-10 lg:min-h-[29rem] lg:p-14`}>
        {now && (
          <div className="grid gap-10 lg:grid-cols-[1fr_1.15fr] lg:gap-16">
            <div className="flex flex-col">
              <h2 className="text-2xl font-medium !tracking-[-.01em] lg:text-[1.75rem]">{t('now')}</h2>
              <p className="display mt-2 text-[clamp(7rem,32vw,12.5rem)] font-light leading-[.92] tracking-[-.07em] tabular-nums">{Math.round(now.tempC!)}°</p>
              <p className="mt-3 text-2xl font-medium lg:text-[1.75rem]">{t(`kinds.${now.kind}`)}</p>
              <dl className="mt-auto grid grid-cols-2 gap-x-8 gap-y-4 pt-8">
                {facts.map(([label, value]) => (
                  <div key={label}>
                    <dt className="text-white/85">{label}</dt>
                    <dd className="text-xl font-semibold">{value}</dd>
                  </div>
                ))}
              </dl>
            </div>
            <ul className="flex flex-col justify-center rounded-[1.25rem] bg-black/25 px-5 py-2 sm:px-7">
              {days.map((d, i) => (
                <li key={d.date} className="grid grid-cols-[3.6rem_2rem_2.4rem_1fr_2.4rem] items-center gap-2.5 border-t border-white/20 py-3.5 text-lg first:border-0 sm:grid-cols-[5.5rem_2.5rem_2.75rem_1fr_2.75rem] sm:gap-4 sm:text-xl">
                  <span className="font-semibold first-letter:uppercase">
                    {i === 0 ? t('today') : new Date(`${d.date}T12:00:00`).toLocaleDateString(locale, { weekday: 'short' }).replace('.', '')}
                  </span>
                  <span role="img" aria-label={t(`kinds.${d.icon}`)}><WeatherGlyph kind={d.icon} className="h-8 w-8" /></span>
                  <span className="text-right tabular-nums text-white/85">{d.low}°</span>
                  <span className="relative h-1.5 rounded-full bg-black/30" aria-hidden="true">
                    <span
                      className="bar absolute inset-y-0 rounded-full bg-[linear-gradient(to_right,#7fd8ff,#ffe08a,#ff9d47)]"
                      style={{ left: `${((d.low - min) / span) * 100}%`, right: `${((max - d.high) / span) * 100}%`, animationDelay: `${i * 90}ms` }}
                    />
                  </span>
                  <span className="text-right font-semibold tabular-nums">{d.high}°</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </section>
  );
}
