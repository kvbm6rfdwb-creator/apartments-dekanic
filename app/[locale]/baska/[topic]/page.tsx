import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { getPublicSite } from '@/lib/publicData';
import { GUIDE, GUIDE_LOCALES, GUIDE_TOPICS, type GuideLocale } from '@/lib/guide';
import { localeAlternates, ogLocale } from '@/lib/seo';
import Photo from '@/components/Photo';

export const revalidate = 300;
type Params = { params: Promise<{ locale: string; topic: string }> };

export function generateStaticParams({ params }: { params: { locale: string } }) {
  return (GUIDE_LOCALES as readonly string[]).includes(params.locale) ? GUIDE_TOPICS.map(t => ({ topic: t.slug })) : [];
}

/** Only the languages the page is written in. Anything else is a 404, not a page in the wrong language. */
function find(locale: string, slug: string) {
  const topic = GUIDE_TOPICS.find(t => t.slug === slug);
  if (!topic || !(GUIDE_LOCALES as readonly string[]).includes(locale)) return null;
  return { topic, text: GUIDE[topic.key][locale as GuideLocale] };
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { locale, topic } = await params;
  const page = find(locale, topic);
  if (!page) return {};
  const { site } = await getPublicSite();
  const { title, description } = page.text;
  return {
    title, description, alternates: localeAlternates(locale, `/baska/${topic}`, GUIDE_LOCALES),
    openGraph: { type: 'article', siteName: 'Apartments Dekanić', locale: ogLocale(locale), title, description, images: [site.photos[page.topic.key]] },
  };
}

export default async function GuidePage({ params }: Params) {
  const { locale, topic: slug } = await params;
  setRequestLocale(locale);
  const page = find(locale, slug);
  if (!page) notFound();
  const [t, { site }] = await Promise.all([getTranslations({ locale }), getPublicSite()]);
  const { topic, text } = page;
  return (
    <article>
      <header className="on-dark relative flex min-h-[72svh] items-end overflow-hidden bg-adria-900 text-white">
        <Photo src={site.photos[topic.key]} alt="" fill priority sizes="(orientation: portrait) 80vh, 100vw" className="object-cover object-[50%_60%]" />
        <div className="absolute inset-0 bg-[linear-gradient(to_top,rgba(3,18,30,.8)_0,rgba(3,18,30,.08)_60%,rgba(3,18,30,.5)_100%)]" />
        <div className="hero-text wrap relative pb-12 pt-32 lg:pb-20">
          <h1 className="heading max-w-4xl lg:!text-8xl">{text.title}</h1>
        </div>
      </header>
      <div className="wrap py-16 lg:py-28">
        <p className="fill-in max-w-4xl text-[1.6rem] font-semibold leading-[1.18] tracking-[-.025em] sm:text-4xl sm:leading-[1.14]">{text.intro}</p>
        <div className="mt-16 space-y-16 lg:mt-24 lg:space-y-24">
          {text.sections.map(s => (
            <section key={s.title} className={s.photo ? 'grid gap-x-16 gap-y-8 lg:grid-cols-2 lg:items-center' : 'grid gap-x-16 gap-y-4 lg:grid-cols-2'}>
              {s.photo && (
                <div data-rise className="tile drift aspect-[4/5] bg-karst-200 lg:order-2">
                  <Photo src={site.photos[s.photo]} alt={s.title} fill sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover" />
                </div>
              )}
              {s.photo ? (
                <div><h2 className="text-4xl leading-[1.05] lg:text-6xl">{s.title}</h2><p className="mt-5 text-lg leading-relaxed lg:text-xl lg:leading-relaxed">{s.text}</p></div>
              ) : (
                <><h2 className="text-4xl leading-[1.05] lg:text-6xl">{s.title}</h2><p className="text-lg leading-relaxed lg:text-xl lg:leading-relaxed">{s.text}</p></>
              )}
            </section>
          ))}
        </div>
      </div>
      <aside className="wrap pb-24 lg:pb-36">
        <div className="tile flex flex-col items-start gap-7 bg-adria-600 p-8 text-white sm:p-12 lg:flex-row lg:items-center lg:justify-between lg:p-16">
          <h2 className="max-w-2xl text-3xl leading-[1.08] sm:text-5xl">{t('hero.subtitle')}</h2>
          <Link href={`/${locale}#apartments`} className="btn-light shrink-0">{t('hero.cta')}</Link>
        </div>
        <ul className="mt-8 flex flex-wrap gap-x-8 text-lg font-semibold">
          {GUIDE_TOPICS.filter(g => g !== topic).map(g => (
            <li key={g.key}><Link className="link inline-block py-2" href={`/${locale}/baska/${g.slug}`}>{t(`guide.${g.key}`)}</Link></li>
          ))}
        </ul>
      </aside>
    </article>
  );
}
