import { useTranslations } from 'next-intl';
import Photo from './Photo';

export default function WhyBook() {
  const t = useTranslations('whyBook');
  const text = (key: string, tone: string) => (
    <>
      <h3 className="text-[1.9rem] leading-[1.08] sm:text-4xl">{t(key)}</h3>
      <p className={`mt-3 text-lg leading-snug ${tone}`}>{t(`${key}Desc`)}</p>
    </>
  );
  return (
    <section className="section">
      <div className="wrap">
        <div data-rise className="mx-auto max-w-4xl text-center">
          <h2 className="heading">{t('title')}</h2>
          <p className="lead mx-auto mt-5 max-w-2xl">{t('subtitle')}</p>
        </div>
        <ul className="mt-12 grid gap-4 md:grid-cols-2 lg:mt-16 lg:grid-cols-3 lg:gap-5">
          <li data-rise className="tile bg-apricot-400 p-8 text-ink sm:p-10 lg:min-h-[18rem]">{text('price', 'text-ink')}</li>
          <li data-rise style={{ '--delay': '90ms' } as React.CSSProperties} className="tile bg-adria-900 p-8 text-white sm:p-10 lg:min-h-[18rem]">{text('available', 'text-white/80')}</li>
          <li data-rise style={{ '--delay': '180ms' } as React.CSSProperties} className="tile flex flex-col bg-karst-100 p-8 sm:p-10 md:col-span-2 lg:col-span-1 lg:min-h-[18rem]">
            {text('registered', 'text-ink-soft')}
            <Photo src="/images/local-host.png" alt="Local Host" width={300} height={210} sizes="150px" className="mt-auto h-auto w-28 pt-6 mix-blend-multiply" />
          </li>
        </ul>
      </div>
    </section>
  );
}
