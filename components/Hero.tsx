import { useTranslations } from 'next-intl';
import Photo from './Photo';
import WeatherStrip from './WeatherStrip';

interface Props { image: string; title: string; subtitle: string; buttonText: string }

export default function Hero({ image, title, subtitle, buttonText }: Props) {
  const t = useTranslations('contact');
  return (
    <section className="on-dark flex min-h-[100svh] flex-col bg-adria-900 text-white">
      <div className="relative flex min-h-[26rem] flex-1 flex-col justify-end overflow-hidden">
        <Photo src={image} alt="" fill priority sizes="100vw" className="hero-photo object-cover" />
        {/* Shade only where text sits: under the header and behind the headline */}
        <div className="absolute inset-0 bg-[linear-gradient(to_bottom,rgba(8,40,47,.78)_0,rgba(8,40,47,.65)_4.5rem,rgba(8,40,47,0)_12rem),linear-gradient(to_top,rgba(8,40,47,.6)_0,rgba(8,40,47,.3)_45%,rgba(8,40,47,0)_80%),linear-gradient(to_right,rgba(8,40,47,.55)_0,rgba(8,40,47,.35)_45%,rgba(8,40,47,0)_75%)]" />
        <div className="wrap relative pb-10 pt-28 sm:pb-14 lg:pb-16">
          <h1 className="max-w-[13ch] text-[2.9rem] leading-[1.03] sm:text-7xl sm:leading-[1.02] lg:text-[6.25rem]">{title}</h1>
          <p className="mt-5 max-w-xl text-lg text-white/90 lg:text-xl">{subtitle.replace(/ · /g, '\u00a0· ')}</p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <a href="#apartments" className="btn-apricot">{buttonText}</a>
            <a href="#contact" className="btn-ghost">{t('title')}</a>
          </div>
        </div>
      </div>
      <WeatherStrip />
    </section>
  );
}
