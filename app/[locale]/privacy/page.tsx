import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { getPublicSite } from '@/lib/publicData';
import { SITE_URL } from '@/lib/siteUrl';

export const revalidate = 300;
type Params = { params: Promise<{ locale: string }> };

/**
 * The notice exists in Croatian and English. Other languages show the English text,
 * so that no unreviewed legal translation is published.
 */
const textLocale = (locale: string) => (locale === 'hr' ? 'hr' : 'en');

const TEXT = {
  en: {
    title: 'Privacy notice',
    intro: 'This page explains which personal data this website uses, why, and what you can ask us to do with it.',
    who: 'Who is responsible',
    sections: [
      ['Data in your booking request', [
        'When you send a request, we receive your name, email address, dates, number of guests, language, and, if you enter them, your phone number and message.',
        'We use this to check availability, answer you and arrange your stay. The legal basis is taking steps at your request before a contract, and the contract itself (Article 6(1)(b) GDPR).',
        'We do not sell your data or use it for advertising. There is no automated decision-making: the host reads and answers every request personally.',
      ]],
      ['Who processes it for us', [
        'The website and its data are hosted by Vercel. Requests reach us through an email delivery service and our email provider. These companies may process data outside the European Economic Area.',
        'Your IP address is used briefly to limit the number of requests, which protects the form from abuse.',
      ]],
      ['Photos, map and WhatsApp', [
        'Photos may load from Cloudinary, and the map loads from Mapbox when you scroll to the location section. Both companies receive your IP address when that happens.',
        'If you open WhatsApp or Google Maps from a link, the privacy rules of those services apply.',
      ]],
      ['Cookies', [
        'We use one cookie that remembers your language. We do not use analytics or advertising cookies of our own.',
      ]],
      ['How long we keep it', [
        'We keep requests for as long as needed to answer them and arrange a stay. Data about completed stays is kept for as long as tax and other laws require.',
      ]],
      ['Your rights', [
        'You can ask to see, correct, delete or receive your data, or to restrict or object to its use. Write to the address above.',
        'You can also complain to the Croatian Personal Data Protection Agency (AZOP), azop.hr, or to the authority in your country.',
      ]],
    ],
  },
  hr: {
    title: 'Obavijest o privatnosti',
    intro: 'Ova stranica objašnjava koje osobne podatke koristi ova web stranica, zašto te što od nas možete zatražiti.',
    who: 'Tko je odgovoran',
    sections: [
      ['Podaci u vašem upitu', [
        'Kada pošaljete upit, primamo vaše ime, adresu e-pošte, datume, broj gostiju, jezik te, ako ih upišete, broj telefona i poruku.',
        'Podatke koristimo za provjeru dostupnosti, odgovor i organizaciju vašeg boravka. Pravna osnova su radnje na vaš zahtjev prije sklapanja ugovora i sam ugovor (članak 6. stavak 1. točka (b) GDPR-a).',
        'Vaše podatke ne prodajemo i ne koristimo za oglašavanje. Nema automatiziranog odlučivanja: domaćin osobno čita svaki upit i odgovara na njega.',
      ]],
      ['Tko ih obrađuje za nas', [
        'Web stranicu i njezine podatke smješta Vercel. Upiti do nas stižu putem usluge za dostavu e-pošte i našeg pružatelja e-pošte. Te tvrtke mogu obrađivati podatke izvan Europskog gospodarskog prostora.',
        'Vaša IP adresa kratko se koristi za ograničavanje broja upita, čime se obrazac štiti od zlouporabe.',
      ]],
      ['Fotografije, karta i WhatsApp', [
        'Fotografije se mogu učitavati s Cloudinaryja, a karta s Mapboxa kada dođete do odjeljka s lokacijom. Obje tvrtke tada primaju vašu IP adresu.',
        'Ako putem poveznice otvorite WhatsApp ili Google karte, vrijede pravila privatnosti tih usluga.',
      ]],
      ['Kolačići', [
        'Koristimo jedan kolačić koji pamti vaš jezik. Ne koristimo vlastite analitičke ni oglasne kolačiće.',
      ]],
      ['Koliko dugo ih čuvamo', [
        'Upite čuvamo onoliko dugo koliko je potrebno da na njih odgovorimo i organiziramo boravak. Podatke o ostvarenim boravcima čuvamo onoliko dugo koliko zahtijevaju porezni i drugi propisi.',
      ]],
      ['Vaša prava', [
        'Možete zatražiti uvid, ispravak, brisanje ili prijenos svojih podataka te ograničenje obrade ili uložiti prigovor na nju. Pišite na gore navedenu adresu.',
        'Pritužbu možete podnijeti i Agenciji za zaštitu osobnih podataka (AZOP), azop.hr, ili nadzornom tijelu u svojoj zemlji.',
      ]],
    ],
  },
} as const;

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { locale } = await params;
  const l = textLocale(locale);
  return {
    title: TEXT[l].title,
    alternates: {
      canonical: `${SITE_URL}/${l}/privacy`,
      languages: { hr: `${SITE_URL}/hr/privacy`, en: `${SITE_URL}/en/privacy`, 'x-default': `${SITE_URL}/en/privacy` },
    },
  };
}

export default async function PrivacyPage({ params }: Params) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { property } = await getPublicSite();
  const t = await getTranslations({ locale, namespace: 'contact' });
  const l = textLocale(locale);
  const text = TEXT[l];
  return (
    <article lang={l} className="wrap pb-24 pt-32 text-lg lg:pt-44">
      <div className="max-w-[68ch]">
        <h1 className="heading">{text.title}</h1>
        <p className="mt-5 text-lg text-ink-soft">{text.intro}</p>
        <h2 className="mt-12 text-2xl">{text.who}</h2>
        <p className="mt-3">{property.legal.ownerName && <>{property.legal.ownerName}<br /></>}{property.name}<br />{property.address}</p>
        <p className="mt-2">
          <span lang={locale}>{t('email')}</span>: <a className="link [overflow-wrap:anywhere]" href={`mailto:${property.email}`}>{property.email}</a>
        </p>
        {text.sections.map(([heading, paragraphs]) => (
          <section key={heading} className="mt-10">
            <h2 className="text-2xl">{heading}</h2>
            {paragraphs.map(p => <p key={p} className="mt-3 leading-relaxed">{p}</p>)}
          </section>
        ))}
      </div>
    </article>
  );
}
