"use client";
import { ChevronDown, ChevronRight, ChevronUp, ExternalLink, Plus, Star, Trash2 } from 'lucide-react';
import hr from '@/messages/hr.json';
import { AMENITY_CATEGORIES } from '@/lib/amenities';
import { DEFAULT_NEARBY, type NearbyPlace } from '@/lib/nearby';
import { day, guestsText, newId } from '@/lib/admin';
import { AddressAutocomplete, MapPicker } from './Address';
import PhotoUploader, { thumb, UploadButton } from './PhotoUploader';
import { Card, Choice, Field, Fold, Page, Select, Stepper, Toggle, updateApt, updateProperty, updateSite, useAdmin } from './ui';

export function Links({ items }: { items: [string, string, string?][] }) {
  return (
    <ul className="divide-y divide-karst-200 overflow-hidden rounded-3xl bg-white px-5 sm:px-7">
      {items.map(([label, href, help]) => {
        const outside = !href.startsWith('#');
        return (
          <li key={href}>
            <a href={href} {...(outside && { target: '_blank', rel: 'noopener noreferrer' })} className="flex min-h-[4.25rem] items-center justify-between gap-4 py-3">
              <span><span className="block font-semibold">{label}</span>{help && <span className="block text-base text-ink-soft">{help}</span>}</span>
              {outside ? <ExternalLink className="shrink-0 text-ink-soft" aria-hidden="true" /> : <ChevronRight className="shrink-0 text-ink-soft" aria-hidden="true" />}
            </a>
          </li>
        );
      })}
    </ul>
  );
}

export function Apartments() {
  const { data } = useAdmin();
  return (
    <Page title="Apartmani" lead="Odaberite apartman koji želite urediti." back="vise">
      <Links items={data.apartments.map(a => [a.name, `#apartman/${a.id}`, a.images?.length ? `${a.images.length} fotografija` : 'Nema fotografija, ne prikazuje se na stranici'])} />
    </Page>
  );
}

export function Apartment({ id }: { id: string }) {
  const { data, change } = useAdmin();
  const apt = data.apartments.find(a => a.id === id);
  if (!apt) return <Page title="Apartman nije pronađen" back="apartmani"><></></Page>;
  const put = (patch: any) => change(updateApt(id, patch));
  const amenities: string[] = apt.amenities || [];
  const ical = (key: string, label: string, help: string) => (
    <Field label={label} value={apt.ical?.[key]} placeholder="https://" help={help} onChange={v => put((a: any) => ({ ical: { ...a.ical, [key]: v.trim() } }))} />
  );
  return (
    <Page title={apt.name} back="apartmani">
      <Card title="Fotografije" help="Prva fotografija je naslovna. Redoslijed mijenjate strelicama.">
        <PhotoUploader photos={apt.images || []} onChange={images => put({ images })} />
      </Card>
      <Card title="Naziv i opis">
        <div className="space-y-5">
          <Field label="Naziv apartmana" value={apt.name} onChange={v => put({ name: v })} />
          <Field label="Kratka rečenica" value={apt.tagline} rows={2} placeholder={hr.apartments.saraText} onChange={v => put({ tagline: v })}
            help="Stoji ispod naziva velikim slovima. Pišite na hrvatskom, stranica sama prevodi na ostale jezike." />
          <Field label="Opis" rows={7} value={apt.description} onChange={v => put({ description: v })} help="Što gost dobiva, kakav je raspored soba, što je u blizini." />
        </div>
      </Card>
      <Card title="Veličina">
        <div className="divide-y divide-karst-200">
          <Stepper label="Gosti" value={Number(apt.maxGuests) || 0} max={20} onChange={n => put({ maxGuests: n })} />
          <Stepper label="Pomoćni ležajevi" value={Number(apt.extraGuests) || 0} max={10} onChange={n => put({ extraGuests: n })} />
          <Stepper label="Spavaće sobe" value={Number(apt.bedrooms) || 0} max={10} onChange={n => put({ bedrooms: n })} />
          <Stepper label="Kupaonice" value={Number(apt.bathrooms) || 0} max={10} onChange={n => put({ bathrooms: n })} />
          <Stepper label="Površina" suffix=" m²" value={Number(apt.sizeSqm) || 0} max={500} onChange={n => put({ sizeSqm: n })} />
        </div>
        <p className="mt-3 text-ink-soft">Ukupno najviše {guestsText((Number(apt.maxGuests) || 0) + (Number(apt.extraGuests) || 0))}.</p>
        {Number(apt.extraGuests) > 0 && <div className="mt-4"><Field label="Gdje je pomoćni ležaj" optional value={apt.extraGuestNote} placeholder="Kauč na razvlačenje u dnevnom boravku" onChange={v => put({ extraGuestNote: v })} /></div>}
      </Card>
      <Card title="Što apartman ima" help="Označite samo ono što gost stvarno može koristiti.">
        <div className="space-y-6">
          <div>
            <Toggle label="Pogled na more" checked={!!apt.features?.seaView} onChange={v => put((a: any) => ({ features: { ...a.features, seaView: v } }))} />
            <Toggle label="Balkon ili terasa" checked={!!apt.features?.balcony} onChange={v => put((a: any) => ({ features: { ...a.features, balcony: v } }))} />
            <Toggle label="Besplatno parkiranje" checked={!!apt.features?.parking} onChange={v => put((a: any) => ({ features: { ...a.features, parking: v } }))} />
          </div>
          {AMENITY_CATEGORIES.map(c => (
            <fieldset key={c.id}>
              <legend className="mb-1 text-xl font-semibold">{(hr.amenityGroups as any)[c.id]}</legend>
              <div className="grid gap-x-6 sm:grid-cols-2">
                {c.items.map(i => (
                  <label key={i.key} className="flex min-h-12 cursor-pointer items-center gap-3.5 py-1">
                    <input type="checkbox" className="h-6 w-6 shrink-0 accent-[#0077a6]" checked={amenities.includes(i.key)}
                      onChange={e => put((a: any) => ({ amenities: e.target.checked ? [...(a.amenities || []), i.key] : (a.amenities || []).filter((k: string) => k !== i.key) }))} />
                    {(hr.amenityNames as any)[i.key] || i.label}
                  </label>
                ))}
              </div>
            </fieldset>
          ))}
        </div>
      </Card>
      <Fold title="Povezani kalendari" help="Airbnb i Booking.com">
        <p>Zalijepite poveznice pa se zauzeti dani sami prenose na vašu stranicu.</p>
        {ical('airbnb', 'Airbnb', 'Airbnb: Kalendar, Dostupnost, Poveži kalendare, Izvoz.')}
        {ical('booking', 'Booking.com', 'Booking.com: Cijene i raspoloživost, Sinkronizacija kalendara, Izvoz.')}
        {ical('other', 'Druga platforma', 'Nije obavezno.')}
      </Fold>
      <Card>
        <Toggle label="Prikaži na stranici" help="Isključite ako apartman trenutačno ne iznajmljujete." checked={!apt.hidden} onChange={v => put({ hidden: !v })} />
      </Card>
    </Page>
  );
}

const PHOTO_SLOTS: [string, string, string, string][] = [
  ['hero', 'Početna fotografija', 'Prvo što gost vidi. Najbolje široka fotografija s mirnim nebom na vrhu, jer tamo stoji naslov.', '/images/baska/bay-wide.jpg'],
  ['bay', 'Zaljev', 'Velika fotografija iznad karte.', '/images/baska/bay.jpg'],
  ['evening', 'Večer u Baški', 'Iza podataka za kontakt i na stranici „Što raditi”.', '/images/baska/evening.jpg'],
  ['beaches', 'Plaže', 'Vrh stranice „Plaže”.', '/images/baska/beach.jpg'],
  ['cove', 'Vela Luka', 'Na stranici „Plaže”, uz uvalu Vela Luka.', '/images/baska/vela-luka.jpg'],
  ['gettingHere', 'Dolazak i parkiranje', 'Vrh te stranice.', '/images/hero/1777979010505.jpg'],
  ['thingsToDo', 'Što raditi', 'Vrh te stranice.', '/images/baska/moon-trail.jpg'],
];

export function SitePhotos() {
  const { data, change } = useAdmin();
  const photos = data.site.photos || {};
  const put = (key: string, value?: string) => change(d => ({ ...d, site: { ...d.site, photos: { ...d.site.photos, [key]: value || '' } } }));
  return (
    <Page title="Fotografije Baške" lead="Fotografije mjesta na početnoj stranici i na stranicama o Baški. Fotografije apartmana mijenjate kod apartmana." back="vise">
      {PHOTO_SLOTS.map(([key, title, help, original]) => (
        <Card key={key} title={title} help={help}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={thumb(photos[key] || original, 640)} alt={title} loading="lazy" className="max-h-80 w-full rounded-2xl bg-karst-200 object-cover" />
          <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
            <UploadButton label="Zamijeni" onDone={([url]) => put(key, url)} />
            {photos[key] && <button type="button" className="btn-line" onClick={() => put(key)}>Vrati izvornu</button>}
          </div>
        </Card>
      ))}
    </Page>
  );
}

const SECTION_NAMES: Record<string, string> = {
  hero: 'Početna fotografija', whyBook: 'Zašto rezervirati izravno', apartments: 'Apartmani', reviews: 'Recenzije', location: 'Lokacija i karta', contact: 'Kontakt',
};
// Left over from the first version of the site; replaced by the site's own reviewed translations
const OLD_TEXT = /^(Your paradise on Island Krk|Directly on the Adriatic coast · Baška · Croatia|Explore apartments)$/i;

export function SiteText() {
  const { data, change } = useAdmin();
  const { site } = data;
  const sections: any[] = site.sections || [];
  const typed = (v?: string) => (OLD_TEXT.test(v || '') ? '' : v);
  const put = (patch: any) => change(updateSite(patch));
  const move = (from: number, to: number) => { const next = [...sections]; next.splice(to, 0, ...next.splice(from, 1)); put({ sections: next }); };
  const shown = sections.map((s, i) => ({ ...s, i })).filter(s => SECTION_NAMES[s.id]);
  const button = 'grid h-12 w-12 place-items-center rounded-full bg-karst-100 hover:bg-karst-200 disabled:opacity-30';
  return (
    <Page title="Tekst na stranici" lead="Pišite na hrvatskom. Stranica sama prevodi vaš tekst na ostale jezike." back="vise">
      <Card title="Početna fotografija">
        <div className="space-y-5">
          <Field label="Veliki naslov" value={typed(site.heroTitle)} placeholder={hr.hero.title} help="Prazno polje znači tekst koji je već napisan i preveden." onChange={v => put({ heroTitle: v })} />
          <Field label="Rečenica ispod naslova" value={typed(site.heroSubtitle)} placeholder={hr.hero.subtitle} help="Zadržite riječi „apartmani”, „Baška” i „Krk”. Pomažu da vas Google nađe." onChange={v => put({ heroSubtitle: v })} />
          <Field label="Tekst na gumbu" value={typed(site.heroButtonText)} placeholder={hr.hero.cta} onChange={v => put({ heroButtonText: v })} />
          <Field label="Naziv na vrhu stranice" value={site.logoText} onChange={v => put({ logoText: v })} />
        </div>
      </Card>
      <Card title="Dijelovi početne stranice" help="Promijenite redoslijed strelicama ili isključite dio koji ne želite.">
        <ul className="divide-y divide-karst-200">
          {shown.map((s, n) => {
            const locked = s.id === 'hero' || s.id === 'apartments';
            const up = shown[n - 1], down = shown[n + 1];
            return (
              <li key={s.id} className="py-2">
                {locked ? <p className="py-2 font-semibold">{SECTION_NAMES[s.id]}</p>
                  : <Toggle label={SECTION_NAMES[s.id]} checked={!!s.enabled} onChange={v => put({ sections: sections.map((x, i) => (i === s.i ? { ...x, enabled: v } : x)) })} />}
                {s.id !== 'hero' && (
                  <div className="flex gap-2 pb-2">
                    <button type="button" className={button} disabled={!up || up.id === 'hero'} aria-label={`${SECTION_NAMES[s.id]}: pomakni gore`} onClick={() => move(s.i, up.i)}><ChevronUp aria-hidden="true" /></button>
                    <button type="button" className={button} disabled={!down} aria-label={`${SECTION_NAMES[s.id]}: pomakni dolje`} onClick={() => move(s.i, down.i)}><ChevronDown aria-hidden="true" /></button>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      </Card>
    </Page>
  );
}

export function Contact() {
  const { data, change } = useAdmin();
  const { property } = data;
  const put = (patch: any) => change(updateProperty(patch));
  const places: NearbyPlace[] = Array.isArray(property.nearby) ? property.nearby : DEFAULT_NEARBY;
  const editPlace = (i: number, patch: Partial<NearbyPlace>) => put({ nearby: places.map((p, n) => (n === i ? { ...p, ...patch } : p)) });
  const known = hr.location as any;
  return (
    <Page title="Kontakt i adresa" back="vise">
      <Card title="Kontakt za goste">
        <div className="space-y-5">
          <Field label="Telefon" type="tel" value={property.phone} onChange={v => put({ phone: v })} />
          <Field label="WhatsApp" type="tel" value={property.whatsapp} help="S pozivnim brojem, na primjer +385 98 484 133." onChange={v => put({ whatsapp: v })} />
          <Field label="E-pošta" type="email" value={property.email} onChange={v => put({ email: v })} />
          <Field label="Naziv objekta" value={property.name} onChange={v => put({ name: v })} />
        </div>
      </Card>
      <Card title="Adresa i karta" help="Dodirnite kartu točno na mjestu kuće.">
        <div className="space-y-4">
          <AddressAutocomplete value={property.address || ''} onChange={(address, lat, lng) => put({ address, mapLat: lat, mapLng: lng })} />
          <MapPicker lat={Number(property.mapLat ?? 44.9695)} lng={Number(property.mapLng ?? 14.745222)} onChange={(lat, lng) => put({ mapLat: lat, mapLng: lng })} />
        </div>
      </Card>
      <Card title="U blizini" help="Vrijeme od kuće do važnih mjesta.">
        <div className="space-y-4">
          {places.map((p, i) => (
            <div key={i} className="space-y-3 rounded-2xl border border-karst-300 p-4">
              {p.key ? <p className="text-lg font-semibold">{known[p.key]}</p> : <Field label="Mjesto" value={p.label} placeholder="Autobusna stanica" onChange={v => editPlace(i, { label: v })} />}
              <div className="grid grid-cols-2 gap-3">
                <Field label="Trajanje" type="number" min="1" suffix="min" value={p.minutes || ''} onChange={v => editPlace(i, { minutes: Number(v) })} />
                <Select label="Kako" value={p.mode} options={[['walk', 'pješice'], ['drive', 'autom']]} onChange={v => editPlace(i, { mode: v as NearbyPlace['mode'] })} />
              </div>
              <button type="button" className="btn !px-4 text-red-700 hover:bg-red-50" onClick={() => put({ nearby: places.filter((_, n) => n !== i) })}><Trash2 size={20} aria-hidden="true" />Ukloni</button>
            </div>
          ))}
          <button type="button" className="btn-line w-full" onClick={() => put({ nearby: [...places, { label: '', minutes: 5, mode: 'walk' }] })}><Plus aria-hidden="true" />Dodaj mjesto</button>
        </div>
      </Card>
      <Fold title="Kamo stižu upiti" help="E-pošta za nove upite">
        <Field label="E-pošta za upite" type="email" value={property.notificationEmail} onChange={v => put({ notificationEmail: v })}
          help="Vrijedi tek kada stranica dobije vlastitu domenu. Do tada upiti stižu na e-poštu s kojom je otvoren račun za slanje, a uvijek su i ovdje, na početnoj." />
      </Fold>
    </Page>
  );
}

const OBJECTS: [string, string][] = [['', 'Odaberite'], ['Usluge smještaja u domaćinstvu', 'Smještaj u domaćinstvu (privatni iznajmljivač)'], ['Objekt za robinzonski smještaj', 'Robinzonski smještaj'], ['Obrt', 'Obrt'], ['Trgovačko društvo', 'Tvrtka']];

export function Legal() {
  const { data, change } = useAdmin();
  const legal = data.property.legal || {};
  const put = (key: string, v: string) => change(d => ({ ...d, property: { ...d.property, legal: { ...d.property.legal, [key]: v } } }));
  return (
    <Page title="Obavezni podaci" lead="Prepišite ih iz rješenja koje ste dobili za iznajmljivanje. Prikazuju se na stranici „Pravne informacije”. Prazna polja ne prikazuju se." back="vise">
      <Card title="Vlasnik">
        <div className="space-y-5">
          <Field label="Ime i prezime" value={legal.ownerName} help="Osoba na koju glasi rješenje." onChange={v => put('ownerName', v)} />
          <Field label="Adresa vlasnika" optional value={legal.ownerAddress} placeholder={data.property.address} onChange={v => put('ownerAddress', v)} />
          <Field label="OIB" optional value={legal.oib} help="Upišite ga samo ako vam računovođa ili turistički ured kaže da mora biti javan." onChange={v => put('oib', v)} />
          <Select label="Vrsta" value={legal.objectType || ''} options={OBJECTS} onChange={v => put('objectType', v)} />
          <Field label="Tko je izdao rješenje" optional value={legal.authority} onChange={v => put('authority', v)} />
          <Field label="E-pošta za prigovore" optional type="email" value={legal.complaintEmail} placeholder={data.property.email} help="Na prigovor treba odgovoriti u roku od 15 dana." onChange={v => put('complaintEmail', v)} />
        </div>
      </Card>
      {data.apartments.map(a => (
        <Card key={a.id} title={a.name}>
          <div className="space-y-5">
            <Field label="Kategorija" value={a.category} placeholder="Apartman, 3 zvjezdice" help="Točno kako piše u rješenju. Ne upisujte više zvjezdica nego što imate." onChange={v => change(updateApt(a.id, { category: v }))} />
            <Field label="Registracijski broj" optional value={a.registrationNumber} help="Upišite ga kada ga dobijete. Pravila o registracijskom broju vrijede od 1. svibnja 2027." onChange={v => change(updateApt(a.id, { registrationNumber: v }))} />
          </div>
        </Card>
      ))}
      <Links items={[['Pogledaj „Pravne informacije”', '/hr/legal']]} />
    </Page>
  );
}

const PLATFORMS: [string, string][] = [['Google', 'Google'], ['Airbnb', 'Airbnb'], ['Booking.com', 'Booking.com'], ['Direct', 'Izravno od gosta']];

export function ReviewsEditor() {
  const { data, change } = useAdmin();
  const reviews: any[] = data.reviews || [];
  const edit = (id: string, patch: any) => change(d => ({ ...d, reviews: (d.reviews || []).map((r: any) => (r.id === id ? { ...r, ...patch } : r)) }));
  const add = () => change(d => ({ ...d, reviews: [{ id: newId('r'), author: '', country: '', rating: 5, date: day(new Date()), text: '', platform: 'Airbnb', apartment: d.apartments[0]?.id || '' }, ...(d.reviews || [])] }));
  return (
    <Page title="Recenzije" lead="Recenzije s Googlea dolaze same. Ovdje dodajte prave recenzije s Airbnba i Booking.com, točno kako ih je gost napisao." back="vise">
      <button type="button" className="btn-dark w-full" onClick={add}><Plus aria-hidden="true" />Dodaj recenziju</button>
      {reviews.map(r => {
        const max = r.platform === 'Booking.com' ? 10 : 5;
        return (
          <Card key={r.id}>
            <div className="space-y-5">
              <Choice label="Gdje je objavljena" value={r.platform} options={PLATFORMS} onChange={v => edit(r.id, { platform: v, rating: v === 'Booking.com' ? (r.rating > 5 ? r.rating : r.rating * 2) : Math.min(5, r.rating) })} />
              <Field label="Ime gosta" value={r.author} onChange={v => edit(r.id, { author: v })} />
              {max === 5 ? (
                <fieldset>
                  <legend className="mb-1 font-semibold">Ocjena</legend>
                  <div className="flex">
                    {[1, 2, 3, 4, 5].map(n => (
                      <button key={n} type="button" onClick={() => edit(r.id, { rating: n })} aria-label={`${n} od 5`} aria-pressed={r.rating === n} className="grid h-12 w-12 place-items-center">
                        <Star size={30} aria-hidden="true" className={n <= r.rating ? 'fill-apricot-500 text-apricot-500' : 'text-karst-300'} />
                      </button>
                    ))}
                  </div>
                </fieldset>
              ) : <Field label="Ocjena od 1 do 10" type="number" min="1" value={r.rating} onChange={v => edit(r.id, { rating: Math.min(10, Number(v) || 0) })} />}
              <Field label="Tekst recenzije" rows={5} value={r.text} onChange={v => edit(r.id, { text: v })} />
              <Field label="Datum" type="date" value={r.date} onChange={v => edit(r.id, { date: v })} />
              <button type="button" className="btn !px-4 text-red-700 hover:bg-red-50" onClick={() => change(d => ({ ...d, reviews: (d.reviews || []).filter((x: any) => x.id !== r.id) }))}><Trash2 size={20} aria-hidden="true" />Ukloni recenziju</button>
            </div>
          </Card>
        );
      })}
      {!reviews.length && <p className="text-ink-soft">Još nema vlastito dodanih recenzija.</p>}
    </Page>
  );
}

export function Help() {
  const items: [string, string][] = [
    ['Stigao je novi upit', 'Upit vidite na početnoj. Provjerite dane, javite se gostu e-poštom, porukom ili telefonom, pa dodirnite „Prihvati” ili „Odbij”. Kada prihvatite, ti su dani zauzeti na vašoj stranici. Zatvorite ih sami i na Airbnbu i Booking.com, jer se tamo ne prenose.'],
    ['Gost je rezervirao telefonom', 'Otvorite „Rezervacije”, dodirnite dan dolaska i upišite ime gosta. Dani su odmah zauzeti na stranici.'],
    ['Promjena cijene', 'Otvorite „Cijene”, dodirnite prvu pa zadnju noć, upišite cijenu i spremite. Sve ostale dane određuju cijene po sezonama.'],
    ['Pogreška pri unosu', 'Dok ne dodirnete „Spremi”, na stranici se ništa ne mijenja. „Vrati” poništava zadnju izmjenu.'],
    ['Nova fotografija', 'Otvorite „Više”, zatim „Apartmani”. Dodajte fotografiju s mobitela, pomaknite je strelicama i spremite.'],
    ['Zaboravljena lozinka', 'Lozinka se mijenja u postavkama stranice na Vercelu. Javite se osobi koja je postavila stranicu.'],
  ];
  return (
    <Page title="Pomoć" back="vise">
      {items.map(([q, a]) => <Card key={q} title={q} help={a} />)}
    </Page>
  );
}
