import { Star } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { GOOGLE_REVIEWS_URL, type GoogleReviews } from '@/lib/googleReviews';
import type { PublicReview } from '@/lib/publicData';
import Carousel from './Carousel';

function Stars({ rating, outOf }: { rating: number; outOf: number }) {
  const t = useTranslations('reviews');
  const label = t('rating', { rating, max: outOf });
  if (outOf !== 5) return <p className="text-xl font-semibold">{label}</p>;
  return (
    <p className="flex gap-1 text-apricot-400" role="img" aria-label={label}>
      {[1, 2, 3, 4, 5].map(n => (
        <Star key={n} size={20} aria-hidden="true" className={n <= Math.round(rating) ? 'fill-current' : 'text-white/30'} />
      ))}
    </p>
  );
}

export default function Reviews({ google, own }: { google: GoogleReviews; own: PublicReview[] }) {
  const t = useTranslations('reviews');
  const tg = useTranslations('gallery');
  const locale = useLocale();
  // The owner may also have typed in a review that Google returns
  const typed = new Set(own.filter(r => r.platform === 'Google').map(r => r.author));
  const reviews = [...own, ...google.reviews.filter(r => !typed.has(r.author))]
    .sort((a, b) => b.date.localeCompare(a.date));

  return (
    <section id="reviews" className="section on-dark overflow-hidden bg-adria-900 text-white">
      <div className="wrap flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
        <div data-rise>
          <h2 className="heading">{t('title')}</h2>
          {google.rating && google.count ? (
            <p className="mt-7 flex items-end gap-5">
              <span className="display text-[clamp(6rem,24vw,11rem)] leading-[.8] tracking-[-.06em] text-apricot-400">{google.rating.toLocaleString(locale)}</span>
              <span className="max-w-[12rem] pb-1 text-xl leading-snug text-white/80">
                <span className="sr-only">{t('rating', { rating: google.rating.toLocaleString(locale), max: 5 })}, </span>
                {t('countOnGoogle', { count: google.count })}
              </span>
            </p>
          ) : <p className="mt-5 text-xl text-white/80">{t('subtitle')}</p>}
        </div>
        <a href={GOOGLE_REVIEWS_URL} target="_blank" rel="noopener noreferrer" className="btn-ghost self-start lg:self-auto">{t('viewAll')}</a>
      </div>
      {reviews.length > 0 && (
        <Carousel label={t('title')} previous={tg('previousItem')} next={tg('nextItem')}>
          {reviews.map(r => (
            <li key={r.id} className="tile flex w-[min(84vw,25rem)] shrink-0 snap-start flex-col bg-white/10 p-7 sm:p-9">
              <Stars rating={r.rating} outOf={r.outOf} />
              <blockquote className={`mt-5 whitespace-pre-line leading-relaxed ${r.text.length < 140 ? 'text-2xl font-medium !leading-snug tracking-[-.015em]' : 'text-lg'}`}>{r.text}</blockquote>
              <p className="mt-auto pt-7 text-white/80">
                <span className="block font-semibold text-white">{r.author}</span>
                {r.platform}
                {r.date && <>, <time dateTime={r.date}>{new Date(r.date).toLocaleDateString(locale, { month: 'long', year: 'numeric' })}</time></>}
              </p>
            </li>
          ))}
        </Carousel>
      )}
    </section>
  );
}
