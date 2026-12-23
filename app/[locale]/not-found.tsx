import { getLocale, getTranslations } from 'next-intl/server';

export default async function NotFound() {
  const [t, locale] = await Promise.all([getTranslations('notFound'), getLocale()]);
  return (
    <div className="wrap flex min-h-[80svh] flex-col items-start justify-center gap-6 pt-24">
      <h1 className="heading">{t('title')}</h1>
      <p className="text-lg text-ink-soft">{t('text')}</p>
      <a href={`/${locale}`} className="btn-dark">{t('home')}</a>
    </div>
  );
}
