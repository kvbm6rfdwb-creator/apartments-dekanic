import { Star } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { GOOGLE_REVIEWS_URL, type GoogleReviews } from '@/lib/googleReviews';
import type { PublicReview } from '@/lib/publicData';

function Stars({ rating, outOf }: { rating: number; outOf: number }) {
  const t = useTranslations('reviews');
  const label = t('rating', { rating, max: outOf });
  if (outOf !== 5) return <p className="font-serif text-xl">{label}</p>;
  return (
    <p className="flex gap-0.5 text-apricot-500" role="img" aria-label={label}>
      {[1, 2, 3, 4, 5].map(n => (
        <Star key={n} size={18} aria-hidden="true" className={n <= Math.round(rating) ? 'fill-current' : 'text-karst-300'} />
      ))}
    </p>
  );
}

export default function Reviews({ google, own }: { google: GoogleReviews; own: PublicReview[] }) {
  const t = useTranslations('reviews');
  const locale = useLocale();
  // The owner may also have typed in a review that Google returns
  const typed = new Set(own.filter(r => r.platform === 'Google').map(r => r.author));
  const reviews = [...own, ...google.reviews.filter(r => !typed.has(r.author))]
    .sort((a, b) => b.date.localeCompare(a.date));

  return (
    <section id="reviews" className="section bg-karst-100">
      <div className="wrap">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h2 className="heading">{t('title')}</h2>
            <p className="mt-4 text-lg text-ink-soft">
              {google.rating && google.count
                ? <>{t('rating', { rating: google.rating.toLocaleString(locale), max: 5 })}, {t('countOnGoogle', { count: google.count })}</>
                : t('subtitle')}
            </p>
          </div>
          <a href={GOOGLE_REVIEWS_URL} target="_blank" rel="noopener noreferrer" className="btn-line self-start lg:self-auto">{t('viewAll')}</a>
        </div>
        {reviews.length > 0 && (
          <ul className="mt-12 gap-x-12 md:columns-2 lg:columns-3">
            {reviews.map(r => (
              <li key={r.id} className="mb-10 break-inside-avoid border-t border-karst-300 pt-6">
                <Stars rating={r.rating} outOf={r.outOf} />
                <blockquote className="mt-4 whitespace-pre-line text-lg leading-relaxed">{r.text}</blockquote>
                <p className="mt-4 text-ink-soft">
                  <span className="font-semibold text-ink">{r.author}</span>
                  {', '}{r.platform}
                  {r.date && <>, <time dateTime={r.date}>{new Date(r.date).toLocaleDateString(locale, { month: 'long', year: 'numeric' })}</time></>}
                </p>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
