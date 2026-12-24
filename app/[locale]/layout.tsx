import type { Metadata, Viewport } from 'next';
import { NextIntlClientProvider } from 'next-intl';
import { getMessages, getTranslations, setRequestLocale } from 'next-intl/server';
import { notFound } from 'next/navigation';
import { routing } from '@/routing';
import { getPublicSite } from '@/lib/publicData';
import { ogLocale } from '@/lib/seo';
import { SITE_URL } from '@/lib/siteUrl';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import Reveal from '@/components/Reveal';

type Params = { params: Promise<{ locale: string }> };
const isLocale = (l: string) => (routing.locales as readonly string[]).includes(l);

export const viewport: Viewport = { themeColor: '#04141f' };

export function generateStaticParams() {
  return routing.locales.map(locale => ({ locale }));
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const t = await getTranslations({ locale, namespace: 'meta' });
  return {
    metadataBase: new URL(SITE_URL),
    title: { default: t('title'), template: '%s | Apartments Dekanić' },
    description: t('description'),
    openGraph: {
      type: 'website', siteName: 'Apartments Dekanić', locale: ogLocale(locale),
      title: t('title'), description: t('description'),
      images: [{ url: '/og-image.jpg', width: 1200, height: 630, alt: 'Baška, Krk' }],
    },
    ...(process.env.GOOGLE_SITE_VERIFICATION && { verification: { google: process.env.GOOGLE_SITE_VERIFICATION } }),
    twitter: { card: 'summary_large_image' },
  };
}

// Text used by components that run in the browser. The rest stays on the server.
const CLIENT_NAMESPACES = ['nav', 'booking', 'calendar', 'weather', 'gallery'];

export default async function LocaleLayout({ children, params }: { children: React.ReactNode } & Params) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  setRequestLocale(locale);
  const [messages, data] = await Promise.all([getMessages(), getPublicSite()]);
  const clientMessages = Object.fromEntries(CLIENT_NAMESPACES.map(ns => [ns, (messages as any)[ns]]));

  return (
    <html lang={locale}>
      <head>
        <link rel="preload" href="/fonts/dm-sans-latin-wght-normal.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
      </head>
      <body className="site">
        <NextIntlClientProvider locale={locale} messages={clientMessages}>
          <Navbar logoText={data.site.logoText} phone={data.property.phone} whatsapp={data.property.whatsapp} sections={data.sections} />
          <main id="main">{children}</main>
          <Reveal />
          <Footer name={data.site.logoText} apartments={data.apartments} />
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
