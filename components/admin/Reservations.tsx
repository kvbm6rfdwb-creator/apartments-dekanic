"use client";
import { useMemo, useState } from 'react';
import { parseISO } from 'date-fns';
import { Plus, Trash2 } from 'lucide-react';
import { calcPrice } from '@/lib/pricing';
import { stayOverlaps } from '@/lib/booking';
import { day, eur, guestsText, hrDate, hrDayLong, hrRange, newId, nightsBetween, nightsText, platformOf, PLATFORM_NAMES, shift, toBooking, type Booking } from '@/lib/admin';
import { Inquiry, useCalendars, type Blocked } from './Home';
import MonthGrid from './MonthGrid';
import { AptChoice, Card, Choice, Field, Fold, Page, Select, Sheet, Stepper, useAdmin } from './ui';

const SOURCES: [string, string][] = [['Direct', 'Izravno'], ['Phone', 'Telefon'], ['Email', 'E-pošta'], ['Airbnb', 'Airbnb'], ['Booking.com', 'Booking.com'], ['Agency', 'Agencija'], ['Walk-in', 'Na vratima']];
const STATUS: [Booking['status'], string][] = [['confirmed', 'Potvrđeno'], ['pending', 'Čeka potvrdu'], ['cancelled', 'Otkazano']];

function Editor({ initial, taken, onClose }: { initial: Booking; taken: (aptId: string) => Blocked[]; onClose: () => void }) {
  const { data, commit } = useAdmin();
  const [b, setB] = useState(initial);
  const [busy, setBusy] = useState(false);
  const isNew = !(data.bookings || []).some((x: any) => x.id === b.id);
  const set = (patch: Partial<Booking>) => setB(old => ({ ...old, ...patch }));
  const apt = data.apartments.find(a => a.id === b.apartment);
  const nights = nightsBetween(b.checkIn, b.checkOut);
  const suggested = apt?.pricing && nights > 0
    ? calcPrice(parseISO(b.checkIn), parseISO(b.checkOut), { defaultNightly: 0, seasons: [], fees: [], ...apt.pricing }, b.guests).totalGuest : 0;
  const clash = b.status !== 'cancelled' && nights > 0 && (
    (data.bookings || []).map(toBooking).some((o: Booking) => o.id !== b.id && o.status !== 'cancelled' && o.apartment === b.apartment && b.checkIn < o.checkOut && b.checkOut > o.checkIn)
    || (!/airbnb|booking/i.test(b.source) && stayOverlaps(b.checkIn, b.checkOut, taken(b.apartment))));
  const problem = !b.guestName.trim() ? 'Upišite ime gosta.' : nights < 1 ? 'Odlazak mora biti nakon dolaska.' : '';

  const save = async () => {
    setBusy(true);
    const entry = { ...b, guestName: b.guestName.trim(), totalPrice: Number(b.totalPrice) || suggested };
    const ok = await commit(d => ({
      ...d, bookings: isNew ? [...(d.bookings || []), entry] : (d.bookings || []).map((x: any) => (x.id === b.id ? entry : x)),
    }), 'Rezervacija je spremljena.');
    setBusy(false);
    if (ok) onClose();
  };
  const remove = async () => {
    if (!confirm(`Obrisati rezervaciju gosta ${b.guestName}?`)) return;
    if (await commit(d => ({ ...d, bookings: (d.bookings || []).filter((x: any) => x.id !== b.id) }), 'Rezervacija je obrisana.')) onClose();
  };

  return (
    <Sheet title={isNew ? 'Nova rezervacija' : 'Rezervacija'} onClose={onClose}>
      <Card>
        <div className="space-y-5">
          <Field label="Ime gosta" value={b.guestName} onChange={v => set({ guestName: v })} />
          <AptChoice value={b.apartment} onChange={id => set({ apartment: id })} />
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Dolazak" type="date" value={b.checkIn} onChange={v => set({ checkIn: v, ...(v && v >= b.checkOut && { checkOut: shift(v, 1) }) })} />
            <Field label="Odlazak" type="date" value={b.checkOut} min={b.checkIn} onChange={v => set({ checkOut: v })} />
          </div>
          <Stepper label="Broj gostiju" value={b.guests} min={1} max={20} onChange={n => set({ guests: n })} />
          <Field label="Ukupna cijena" type="number" suffix="€" value={b.totalPrice || ''} placeholder={suggested ? String(suggested) : ''}
            help={suggested ? `Prema cjeniku: ${eur(suggested)} za ${nightsText(nights)}. Ostavite prazno za tu cijenu.` : undefined} onChange={v => set({ totalPrice: Number(v) })} />
        </div>
      </Card>
      {clash && <p role="alert" className="rounded-2xl bg-apricot-100 px-4 py-3.5 font-semibold">Pažnja: neki od ovih dana već su zauzeti.</p>}
      <Card>
        <div className="space-y-5">
          <Choice label="Odakle je rezervacija" value={b.source as string} options={SOURCES} onChange={v => set({ source: v })} />
          <Choice label="Stanje" value={b.status} options={STATUS} onChange={v => set({ status: v })} />
        </div>
      </Card>
      <Fold title="Više podataka">
        <Field label="Telefon" type="tel" value={b.guestPhone} onChange={v => set({ guestPhone: v })} />
        <Field label="E-pošta" type="email" value={b.guestEmail} onChange={v => set({ guestEmail: v })} />
        <Field label="Bilješka" rows={3} value={b.notes} onChange={v => set({ notes: v })} />
        <Field label="Provizija platforme" type="number" suffix="€" value={b.platformFee || ''} help="Prazno: računa se prema postotku iz postavki." onChange={v => set({ platformFee: Number(v) || undefined })} />
        <Field label="Trošak čišćenja" type="number" suffix="€" value={b.cleaningFee || ''} help="Prazno: uzima se trošak iz cjenika apartmana." onChange={v => set({ cleaningFee: Number(v) || undefined })} />
      </Fold>
      {problem && <p className="text-ink-soft">{problem}</p>}
      <button type="button" className="btn-dark w-full" disabled={!!problem || busy} onClick={save}>{busy ? 'Spremam…' : 'Spremi rezervaciju'}</button>
      {!isNew && <button type="button" className="btn w-full text-red-700 hover:bg-red-50" onClick={remove}><Trash2 size={20} aria-hidden="true" />Obriši rezervaciju</button>}
    </Sheet>
  );
}

function exportCsv(bookings: Booking[], name: (id: string) => string) {
  // A leading = + - @ would run as a formula when the file is opened in Excel
  const cell = (v: unknown) => `"${String(v ?? '').replace(/^[=+\-@]/, "'$&").replace(/"/g, '""')}"`;
  const rows = [['Gost', 'E-pošta', 'Telefon', 'Apartman', 'Dolazak', 'Odlazak', 'Noći', 'Izvor', 'Ukupno (€)', 'Stanje'],
    ...bookings.map(b => [b.guestName, b.guestEmail, b.guestPhone, name(b.apartment), b.checkIn, b.checkOut, nightsBetween(b.checkIn, b.checkOut), b.source, b.totalPrice, STATUS.find(s => s[0] === b.status)?.[1]])];
  const url = URL.createObjectURL(new Blob(['\ufeff' + rows.map(r => r.map(cell).join(';')).join('\n')], { type: 'text/csv;charset=utf-8' }));
  Object.assign(document.createElement('a'), { href: url, download: `rezervacije-${day(new Date())}.csv` }).click();
  URL.revokeObjectURL(url);
}

export default function Reservations() {
  const { data } = useAdmin();
  const [aptId, setAptId] = useState(data.apartments[0]?.id || '');
  const [editing, setEditing] = useState<Booking | null>(null);
  const calendar = useCalendars();
  const { blocked, complete, loaded } = calendar(aptId);
  const today = day(new Date());
  const bookings: Booking[] = useMemo(() => (data.bookings || []).map(toBooking), [data.bookings]);
  const name = (id: string) => data.apartments.find(a => a.id === id)?.name || id;
  const create = (from = today) => setEditing({
    id: newId('booking'), guestName: '', guestEmail: '', guestPhone: '', apartment: aptId, checkIn: from, checkOut: shift(from, 3), guests: 2, status: 'confirmed', source: 'Direct', totalPrice: 0, notes: '',
  });
  const upcoming = bookings.filter(b => b.checkOut >= today).sort((a, b) => a.checkIn.localeCompare(b.checkIn));
  const past = bookings.filter(b => b.checkOut < today).sort((a, b) => b.checkIn.localeCompare(a.checkIn));
  const inquiries = [...(data.inquiries || [])].sort((a: any, b: any) => String(b.createdAt).localeCompare(String(a.createdAt)));

  const row = (b: Booking) => (
    <li key={b.id}>
      <button type="button" onClick={() => setEditing(b)} className="w-full rounded-2xl bg-karst-100 px-4 py-3.5 text-left hover:bg-karst-200">
        <span className="block font-semibold">{b.guestName || 'Bez imena'}{b.status !== 'confirmed' && <span className={b.status === 'cancelled' ? 'text-red-700' : 'text-apricot-700'}>, {b.status === 'cancelled' ? 'otkazano' : 'čeka potvrdu'}</span>}</span>
        <span className="block">{hrRange(b.checkIn, b.checkOut)}</span>
        <span className="block text-ink-soft">{name(b.apartment)}, {guestsText(b.guests)}, {PLATFORM_NAMES[platformOf(b.source)]}{b.totalPrice ? `, ${eur(b.totalPrice)}` : ''}</span>
      </button>
    </li>
  );

  return (
    <Page title="Rezervacije" lead="Dodirnite slobodan dan za novu rezervaciju ili zauzeti dan za pregled.">
      <AptChoice value={aptId} onChange={setAptId} />
      <Card>
        <MonthGrid render={iso => {
          const b = bookings.find(x => x.apartment === aptId && x.status !== 'cancelled' && iso >= x.checkIn && iso < x.checkOut);
          if (b) return { label: `${hrDate(iso)}: ${b.guestName}`, onClick: () => setEditing(b), className: 'bg-adria-600 text-white', note: <span className="block max-w-[2.8rem] truncate sm:max-w-[4.5rem]">{b.guestName.split(' ')[0]}</span> };
          if (blocked.some(x => iso >= x.start && iso < x.end)) return { label: `${hrDate(iso)}: zauzeto, Airbnb ili Booking.com`, className: 'bg-apricot-300 text-ink' };
          return { label: `${hrDate(iso)}: slobodno`, onClick: iso >= today ? () => create(iso) : undefined, className: iso < today ? 'text-ink-soft/70' : 'bg-karst-100 hover:bg-karst-200' };
        }} />
        <ul className="mt-5 flex flex-wrap gap-x-6 gap-y-2 text-base">
          <li className="flex items-center gap-2"><span className="h-5 w-5 rounded-md bg-adria-600" />Upisano ovdje</li>
          <li className="flex items-center gap-2"><span className="h-5 w-5 rounded-md bg-apricot-300" />Airbnb ili Booking.com</li>
          <li className="flex items-center gap-2"><span className="h-5 w-5 rounded-md bg-karst-200" />Slobodno</li>
        </ul>
        {loaded && !complete && <p className="mt-4 rounded-2xl bg-apricot-100 px-4 py-3">Kalendari s Airbnba ili Booking.com trenutačno nisu dostupni ili nisu povezani. Provjerite zauzetost i tamo.</p>}
      </Card>
      <button type="button" className="btn-dark w-full" onClick={() => create()}><Plus aria-hidden="true" />Nova rezervacija</button>
      <Card title="Nadolazeće">{upcoming.length ? <ul className="space-y-2.5">{upcoming.map(row)}</ul> : <p className="text-ink-soft">Nema upisanih rezervacija. One s Airbnba i Booking.com vide se samo u kalendaru.</p>}</Card>
      {past.length > 0 && <Fold title={`Prošle rezervacije (${past.length})`}><ul className="space-y-2.5">{past.map(row)}</ul></Fold>}
      <h2 className="pt-4 text-3xl">Upiti sa stranice</h2>
      {inquiries.length ? inquiries.map((q: any) => <Inquiry key={q.id} q={q} />) : <p className="text-ink-soft">Još nema upita.</p>}
      {bookings.length > 0 && <button type="button" className="btn-line w-full !bg-white" onClick={() => exportCsv(bookings, name)}>Preuzmi popis za Excel</button>}
      {editing && <Editor key={editing.id} initial={editing} taken={id => calendar(id).blocked} onClose={() => setEditing(null)} />}
    </Page>
  );
}
