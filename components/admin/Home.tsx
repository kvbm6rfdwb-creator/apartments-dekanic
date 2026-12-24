"use client";
import { useEffect, useState } from 'react';
import { Check, ChevronRight, CircleAlert, Mail, Phone, Trash2 } from 'lucide-react';
import { day, eur, guestsText, hrDate, hrDayLong, hrRange, nightsBetween, nightsText, toBooking, type Booking } from '@/lib/admin';
import { WhatsAppIcon } from '../Logo';
import { Card, Page, useAdmin } from './ui';

/** What is still missing, in the order it matters. */
export function useMissing() {
  const { data } = useAdmin();
  const legal = data.property.legal || {};
  const list: { text: string; page: string }[] = [];
  data.apartments.forEach(a => {
    if (a.hidden) return;
    const photos = (a.images || []).filter((s: string) => !s.includes('images.unsplash.com')).length;
    if (!photos || !(a.maxGuests || a.bedrooms)) list.push({ text: `${a.name}: dodajte ${!photos ? 'fotografije' : 'broj gostiju i soba'}. Do tada se ne prikazuje na stranici.`, page: `apartman/${a.id}` });
    else if (!a.category) list.push({ text: `${a.name}: upišite kategoriju (zvjezdice) iz rješenja.`, page: 'zakon' });
  });
  if (!legal.ownerName) list.push({ text: 'Upišite ime i prezime vlasnika. Zakon traži da piše na stranici.', page: 'zakon' });
  if (!legal.objectType) list.push({ text: 'Upišite vrstu objekta iz rješenja.', page: 'zakon' });
  return list;
}

export function Inquiry({ q }: { q: any }) {
  const { data, absorb, notify } = useAdmin();
  const [busy, setBusy] = useState(false);
  const apt = data.apartments.find(a => a.id === q.apartmentId)?.name || q.apartmentId;
  const send = async (method: 'PATCH' | 'DELETE', body?: any, done?: string) => {
    setBusy(true);
    const res = await fetch(`/api/admin/inquiries/${encodeURIComponent(q.id)}`, { method, headers: { 'Content-Type': 'application/json' }, body: body && JSON.stringify(body) }).catch(() => null);
    setBusy(false);
    if (!res?.ok) return notify('Nije uspjelo. Provjerite internet i pokušajte ponovno.', true);
    const { success, ...part } = await res.json();
    delete part.inquiry;
    absorb(part); notify(done || 'Spremljeno.');
  };
  const phone = String(q.guestPhone || '').replace(/[^\d+]/g, '');
  const action = 'btn-line !px-5';
  const fresh = q.status === 'inquiry';
  return (
    <article className="rounded-3xl bg-white p-5 sm:p-7">
      <h3 className="text-2xl">{q.guestName}</h3>
      <p className="mt-1.5 font-semibold">{hrRange(q.checkIn, q.checkOut)}</p>
      <p className="text-ink-soft">
        {apt}, {nightsText(nightsBetween(q.checkIn, q.checkOut))}, {guestsText(Number(q.guests) || 1)}{q.totalPrice ? `, ${eur(Number(q.totalPrice))}` : ''}
      </p>
      {q.createdAt && <p className="text-ink-soft">Poslano {hrDate(q.createdAt.slice(0, 10))}</p>}
      {q.message && <p className="mt-3 whitespace-pre-line rounded-2xl bg-karst-100 px-4 py-3 [overflow-wrap:anywhere]">{q.message}</p>}
      <div className="mt-4 flex flex-wrap gap-2.5">
        <a className={action} href={`mailto:${q.guestEmail}?subject=${encodeURIComponent(`${data.property.name}: ${q.checkIn} – ${q.checkOut}`)}`}><Mail size={20} aria-hidden="true" />E-pošta</a>
        {phone && <a className={action} href={`https://wa.me/${phone.replace(/\D/g, '')}`} target="_blank" rel="noopener noreferrer"><WhatsAppIcon />WhatsApp</a>}
        {phone && <a className={action} href={`tel:${phone}`}><Phone size={20} aria-hidden="true" />Nazovi</a>}
      </div>
      <p className="mt-2 text-base text-ink-soft [overflow-wrap:anywhere]">{q.guestEmail}{phone && `, ${q.guestPhone}`}</p>
      <div className="mt-5 flex flex-wrap items-center gap-2.5 border-t border-karst-200 pt-5">
        {fresh ? (
          <>
            <button type="button" disabled={busy} className="btn-dark" onClick={() => send('PATCH', { status: 'confirmed', addBooking: true }, 'Prihvaćeno. Dani su sada zauzeti na stranici.')}><Check size={20} aria-hidden="true" />Prihvati</button>
            <button type="button" disabled={busy} className="btn-line" onClick={() => send('PATCH', { status: 'declined' }, 'Upit je odbijen.')}>Odbij</button>
          </>
        ) : (
          <>
            <p className={`font-semibold ${q.status === 'declined' ? 'text-red-700' : 'text-[#17683a]'}`}>{q.status === 'declined' ? 'Odbijeno' : 'Prihvaćeno'}</p>
            {q.status === 'declined' && <button type="button" disabled={busy} className="btn-line" onClick={() => send('PATCH', { status: 'inquiry' }, 'Upit je vraćen među nove.')}>Vrati među nove</button>}
          </>
        )}
        <button type="button" disabled={busy} className="btn ml-auto !px-4 text-red-700 hover:bg-red-50" onClick={() => { if (confirm(`Trajno obrisati upit gosta ${q.guestName}? To se ne može vratiti.`)) send('DELETE', undefined, 'Upit je obrisan.'); }}>
          <Trash2 size={20} aria-hidden="true" />Obriši
        </button>
      </div>
      {fresh && <p className="mt-3 text-base text-ink-soft">Gost ne dobiva automatsku poruku. Javite mu odluku e-poštom, porukom ili telefonom.</p>}
    </article>
  );
}

export interface Blocked { start: string; end: string }
/** Taken days from Airbnb and Booking.com, without the reservations entered here. */
export function useCalendars() {
  const { data } = useAdmin();
  const [state, setState] = useState<Record<string, { blocked: Blocked[]; complete: boolean }>>({});
  const ids = data.apartments.map(a => a.id).join();
  useEffect(() => {
    ids.split(',').forEach(id => fetch(`/api/calendar?apt=${encodeURIComponent(id)}&t=${Date.now()}`)
      .then(r => (r.ok ? r.json() : Promise.reject()))
      .then(d => setState(s => ({ ...s, [id]: { blocked: d.blocked || [], complete: !!d.complete } })))
      .catch(() => setState(s => ({ ...s, [id]: { blocked: [], complete: false } }))));
  }, [ids]);
  const own = (id: string) => new Set((data.bookings || []).map(toBooking).filter((b: Booking) => b.apartment === id).map((b: Booking) => `${b.checkIn}${b.checkOut}`));
  return (id: string) => {
    const mine = own(id), c = state[id];
    return { loaded: !!c, complete: c?.complete ?? true, blocked: (c?.blocked || []).filter(b => !mine.has(`${b.start}${b.end}`)) };
  };
}

export default function Home() {
  const { data, open } = useAdmin();
  const missing = useMissing();
  const calendar = useCalendars();
  const today = day(new Date());
  const fresh = (data.inquiries || []).filter((q: any) => q.status === 'inquiry').sort((a: any, b: any) => String(b.createdAt).localeCompare(String(a.createdAt)));
  const name = (id: string) => data.apartments.find(a => a.id === id)?.name || id;
  const arrivals = [
    ...(data.bookings || []).map(toBooking).filter((b: Booking) => b.status !== 'cancelled' && b.checkIn >= today)
      .map((b: Booking) => ({ on: b.checkIn, until: b.checkOut, who: b.guestName || 'Rezervacija', where: name(b.apartment) })),
    ...data.apartments.flatMap(a => calendar(a.id).blocked.filter(b => b.start >= today).map(b => ({ on: b.start, until: b.end, who: 'Airbnb ili Booking.com', where: a.name }))),
  ].sort((a, b) => a.on.localeCompare(b.on)).slice(0, 5);
  const hour = new Date().getHours();
  return (
    <Page title={hour < 11 ? 'Dobro jutro' : hour < 18 ? 'Dobar dan' : 'Dobra večer'} lead={fresh.length ? `Novih upita: ${fresh.length}` : 'Nema novih upita.'}>
      {fresh.map((q: any) => <Inquiry key={q.id} q={q} />)}
      <Card title="Sljedeći dolasci">
        {arrivals.length ? (
          <ul className="divide-y divide-karst-200">
            {arrivals.map((a, i) => (
              <li key={i} className="py-3.5 first:pt-0 last:pb-0">
                <p className="font-semibold first-letter:uppercase">{hrDayLong(a.on)}</p>
                <p className="text-ink-soft">{a.who}, {a.where}, {nightsText(nightsBetween(a.on, a.until))}</p>
              </li>
            ))}
          </ul>
        ) : <p className="text-ink-soft">Nema upisanih dolazaka.</p>}
        <button type="button" className="btn-line mt-5 w-full sm:w-auto" onClick={() => open('rezervacije')}>Otvori kalendar</button>
      </Card>
      {missing.length > 0 && (
        <Card title="Još nedostaje">
          <ul className="space-y-2.5">
            {missing.map(m => (
              <li key={m.text}>
                <a href={`#${m.page}`} className="flex items-center gap-3 rounded-2xl bg-apricot-100 px-4 py-3.5">
                  <CircleAlert className="shrink-0 text-apricot-700" aria-hidden="true" /><span className="flex-1">{m.text}</span><ChevronRight className="shrink-0" aria-hidden="true" />
                </a>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </Page>
  );
}
