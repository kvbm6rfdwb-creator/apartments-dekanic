import { useTranslations } from 'next-intl';
import Photo from './Photo';

export default function WhyBook() {
  const t = useTranslations('whyBook');
  const reasons = ['price', 'available', 'registered'] as const;
  return (
    <section className="section bg-white">
      <div className="wrap grid grid-cols-1 gap-x-12 gap-y-10 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <h2 className="heading">{t('title')}</h2>
          <p className="mt-4 max-w-md text-lg text-ink-soft">{t('subtitle')}</p>
        </div>
        <ul className="lg:col-span-7">
          {reasons.map(key => (
            <li key={key} className="flex items-center justify-between gap-5 border-t border-karst-200 py-7 last:border-b">
              <div className="min-w-0 [overflow-wrap:anywhere]">
                <h3 className="text-2xl">{t(key)}</h3>
                <p className="mt-2 max-w-lg text-ink-soft">{t(`${key}Desc`)}</p>
              </div>
              {key === 'registered' && (
                <Photo src="/images/local-host.png" alt="Local Host" width={300} height={210} sizes="150px" className="h-auto w-28 shrink-0 sm:w-36" />
              )}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
