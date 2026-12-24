import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { getPublicSite } from '@/lib/publicData';
import { SITE_URL } from '@/lib/siteUrl';

export const revalidate = 300;
type Params = { params: Promise<{ locale: string }> };

/** Croatian and English, as with the privacy notice. Other languages show the English text. */
const textLocale = (locale: string) => (locale === 'hr' ? 'hr' : 'en');

const TEXT = {
  hr: {
    title: 'Pravne informacije', provider: 'Pružatelj usluge smještaja', owner: 'Ime i prezime', address: 'Adresa', object: 'Smještajni objekt',
    oib: 'OIB', phone: 'Telefon', email: 'E-pošta', authority: 'Rješenje izdao',
    apartments: 'Vrsta, kategorija i registracijski broj', type: 'Vrsta', category: 'Kategorija', registration: 'Registracijski broj',
    prices: 'Cijene',
    pricesText: ['Cijene su izražene u eurima, po noćenju za cijeli apartman. Turistička pristojba i završno čišćenje uključeni su u cijenu. Cjenik dajemo na zahtjev.',
      'Slanje upita ne obvezuje vas i ne plaća se. Rezervacija nastaje tek kada je domaćin potvrdi.'],
    complaint: 'Prigovor potrošača',
    complaintText: 'Pisani prigovor možete poslati poštom ili e-poštom na adrese u nastavku. Primitak prigovora potvrdit ćemo u roku od 3 dana, a odgovorit ćemo u pisanom obliku u roku od 15 dana od dana primitka. Prigovore i odgovore čuvamo godinu dana.',
  },
  en: {
    title: 'Legal information', provider: 'Accommodation provider', owner: 'Name', address: 'Address', object: 'Accommodation',
    oib: 'Tax number (OIB)', phone: 'Phone', email: 'Email', authority: 'Permit issued by',
    apartments: 'Type, category and registration number', type: 'Type', category: 'Category', registration: 'Registration number',
    prices: 'Prices',
    pricesText: ['Prices are in euros, per night for the whole apartment. Tourist tax and final cleaning are included. A price list is available on request.',
      'Sending a request is free and does not commit you to anything. A booking exists only once the host has confirmed it.'],
    complaint: 'Complaints',
    complaintText: 'You can send a written complaint by post or email to the addresses below. We will confirm that we received it within 3 days and answer in writing within 15 days of receiving it. We keep complaints and answers for one year.',
  },
} as const;

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const l = textLocale((await params).locale);
  return {
    title: TEXT[l].title,
    alternates: {
      canonical: `${SITE_URL}/${l}/legal`,
      languages: { hr: `${SITE_URL}/hr/legal`, en: `${SITE_URL}/en/legal`, 'x-default': `${SITE_URL}/en/legal` },
    },
  };
}

function Rows({ rows }: { rows: [string, React.ReactNode][] }) {
  return (
    <dl className="mt-5 divide-y divide-karst-200 border-y border-karst-200">
      {rows.filter(([, v]) => v).map(([label, value]) => (
        <div key={label} className="py-3.5 sm:grid sm:grid-cols-[14rem_1fr] sm:gap-6">
          <dt className="text-ink-soft">{label}</dt><dd className="font-medium [overflow-wrap:anywhere]">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

export default async function LegalPage({ params }: Params) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { property, apartments } = await getPublicSite();
  await getTranslations({ locale });
  const { legal } = property;
  const l = textLocale(locale);
  const x = TEXT[l];
  const complaints = legal.complaintEmail || property.email;
  const mail = (address: string) => <a className="link" href={`mailto:${address}`}>{address}</a>;
  const h2 = 'text-3xl sm:text-4xl';
  return (
    <article lang={l} className="wrap pb-24 pt-32 lg:pt-44">
      <div className="max-w-[46rem] space-y-14 text-lg">
        <h1 className="heading">{x.title}</h1>
        <section>
          <h2 className={h2}>{x.provider}</h2>
          <Rows rows={[
            [x.owner, legal.ownerName], [x.address, legal.ownerAddress || property.address], [x.oib, legal.oib],
            [x.phone, <a key="p" className="link" href={`tel:${property.phone.replace(/[^+\d]/g, '')}`}>{property.phone}</a>],
            [x.email, mail(property.email)], [x.object, `${property.name}, ${property.address}`], [x.type, legal.objectType], [x.authority, legal.authority],
          ]} />
        </section>
        {apartments.some(a => a.category || a.registrationNumber) && (
          <section>
            <h2 className={h2}>{x.apartments}</h2>
            {apartments.filter(a => a.category || a.registrationNumber).map(a => (
              <div key={a.id} className="mt-6">
                <h3 className="text-xl">{a.name}</h3>
                <Rows rows={[[x.category, a.category], [x.registration, a.registrationNumber]]} />
              </div>
            ))}
          </section>
        )}
        <section>
          <h2 className={h2}>{x.prices}</h2>
          {x.pricesText.map(p => <p key={p} className="mt-4 leading-relaxed">{p}</p>)}
        </section>
        <section>
          <h2 className={h2}>{x.complaint}</h2>
          <p className="mt-4 leading-relaxed">{x.complaintText}</p>
          <Rows rows={[[x.address, [legal.ownerName || property.name, legal.ownerAddress || property.address].join(', ')], [x.email, mail(complaints)]]} />
        </section>
      </div>
    </article>
  );
}
