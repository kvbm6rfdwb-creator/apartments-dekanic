"use client";
import { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { eur, hrDate, plural, toBooking } from '@/lib/admin';
import { Card, Field, Page, Sheet, Toggle, useAdmin } from './ui';

const EMPTY = { name: '', email: '', phone: '', country: '', tags: [] as string[], notes: '' };

export default function Guests() {
  const { data, absorb, notify } = useAdmin();
  const [query, setQuery] = useState('');
  const [guest, setGuest] = useState<any>(null);
  const [busy, setBusy] = useState(false);
  const q = query.trim().toLowerCase();
  const guests = (data.guests || []).filter((g: any) => !q || `${g.name} ${g.email} ${g.phone}`.toLowerCase().includes(q)).sort((a: any, b: any) => a.name.localeCompare(b.name, 'hr'));
  const stays = (g: any) => (data.bookings || []).map(toBooking).filter((b: any) => b.status === 'confirmed' && g.email && b.guestEmail?.toLowerCase() === g.email.toLowerCase());
  const call = async (method: string, url: string, body?: any, done = 'Spremljeno.') => {
    setBusy(true);
    const res = await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: body && JSON.stringify(body) }).catch(() => null);
    setBusy(false);
    if (!res?.ok) return notify('Nije uspjelo. Provjerite internet i pokušajte ponovno.', true);
    const { success, ...part } = await res.json();
    absorb(part); notify(done); setGuest(null);
  };
  const tag = (name: string, on: boolean) => setGuest((g: any) => ({ ...g, tags: on ? [...(g.tags || []), name] : (g.tags || []).filter((t: string) => t !== name) }));
  return (
    <Page title="Gosti" lead="Gosti koji su poslali upit. Bilješke vidite samo vi." back="vise">
      <Field label="Traži" value={query} placeholder="Ime, e-pošta ili telefon" onChange={setQuery} />
      <button type="button" className="btn-dark w-full" onClick={() => setGuest(EMPTY)}><Plus aria-hidden="true" />Dodaj gosta</button>
      <ul className="space-y-2.5">
        {guests.map((g: any) => {
          const s = stays(g);
          return (
            <li key={g.id}>
              <button type="button" onClick={() => setGuest(g)} className="w-full rounded-3xl bg-white p-5 text-left hover:bg-karst-50">
                <span className="block text-xl font-semibold">{g.name}</span>
                <span className="block text-ink-soft [overflow-wrap:anywhere]">{g.email}</span>
                {s.length > 0 && <span className="block text-ink-soft">{plural(s.length, 'boravak', 'boravka', 'boravaka')}, {eur(s.reduce((n: number, b: any) => n + b.totalPrice, 0))}</span>}
                {g.tags?.includes('blacklist') && <span className="block font-semibold text-red-700">Ne primati ponovno</span>}
                {g.notes && <span className="mt-1 block">{g.notes}</span>}
              </button>
            </li>
          );
        })}
      </ul>
      {!guests.length && <p className="text-ink-soft">{q ? 'Nema takvog gosta.' : 'Još nema gostiju.'}</p>}
      {guest && (
        <Sheet title={guest.id ? guest.name : 'Novi gost'} onClose={() => setGuest(null)}>
          <Card>
            <div className="space-y-5">
              <Field label="Ime i prezime" value={guest.name} onChange={v => setGuest({ ...guest, name: v })} />
              <Field label="E-pošta" type="email" value={guest.email} onChange={v => setGuest({ ...guest, email: v })} />
              <Field label="Telefon" type="tel" value={guest.phone} onChange={v => setGuest({ ...guest, phone: v })} />
              <Field label="Bilješka" rows={4} value={guest.notes} onChange={v => setGuest({ ...guest, notes: v })} />
              <div>
                <Toggle label="Dragi gost" checked={!!guest.tags?.includes('vip')} onChange={v => tag('vip', v)} />
                <Toggle label="Ne primati ponovno" checked={!!guest.tags?.includes('blacklist')} onChange={v => tag('blacklist', v)} />
              </div>
              {guest.createdAt && <p className="text-ink-soft">Upisano {hrDate(guest.createdAt.slice(0, 10))}</p>}
            </div>
          </Card>
          <button type="button" className="btn-dark w-full" disabled={busy || !guest.name.trim()} onClick={() => call('POST', '/api/admin/guests', guest, 'Gost je spremljen.')}>Spremi gosta</button>
          {guest.id && (
            <button type="button" disabled={busy} className="btn w-full text-red-700 hover:bg-red-50" onClick={() => {
              if (confirm(`Trajno obrisati gosta ${guest.name} i njegove upite? To se ne može vratiti.`)) call('DELETE', `/api/admin/guests?id=${encodeURIComponent(guest.id)}`, undefined, 'Gost je obrisan.');
            }}><Trash2 size={20} aria-hidden="true" />Obriši gosta i njegove upite</button>
          )}
        </Sheet>
      )}
    </Page>
  );
}
