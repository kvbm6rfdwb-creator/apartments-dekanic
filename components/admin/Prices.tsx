"use client";
import { useEffect, useRef, useState } from 'react';
import { parseISO } from 'date-fns';
import { ChevronDown, ChevronUp, Plus, Trash2 } from 'lucide-react';
import { calcPrice, includedCosts, rateFor, specialForDate, withTaxIncluded, type Fee, type Pricing, type Season } from '@/lib/pricing';
import { day, eur, hrDate, hrRange, nightsBetween, nightsText, setSpecial } from '@/lib/admin';
import MonthGrid from './MonthGrid';
import { AptChoice, Card, Field, Fold, Page, Select, Stepper, updateApt, useAdmin } from './ui';

const MONTHS = ['siječnja', 'veljače', 'ožujka', 'travnja', 'svibnja', 'lipnja', 'srpnja', 'kolovoza', 'rujna', 'listopada', 'studenoga', 'prosinca'];
const DAYS = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
const two = (n: number) => String(n).padStart(2, '0');

/** Day and month that repeat every year, stored as "MM-DD". */
function MonthDay({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  const [m, d] = /^\d{2}-\d{2}$/.test(value) ? value.split('-').map(Number) : [1, 1];
  const set = (month: number, dd: number) => onChange(`${two(month)}-${two(Math.min(dd, DAYS[month - 1]))}`);
  return (
    <fieldset>
      <legend className="mb-1.5 font-semibold">{label}</legend>
      <div className="grid grid-cols-[5.5rem_1fr] gap-2">
        <select aria-label={`${label}, dan`} className="field appearance-auto !px-3" value={d} onChange={e => set(m, Number(e.target.value))}>
          {Array.from({ length: DAYS[m - 1] }, (_, i) => <option key={i} value={i + 1}>{i + 1}.</option>)}
        </select>
        <select aria-label={`${label}, mjesec`} className="field appearance-auto !px-3" value={m} onChange={e => set(Number(e.target.value), d)}>
          {MONTHS.map((name, i) => <option key={name} value={i + 1}>{name}</option>)}
        </select>
      </div>
    </fieldset>
  );
}

type Rates = Record<string, number> | undefined;
function GuestRates({ rates, standard, capacity, onChange }: { rates: Rates; standard: number; capacity: number; onChange: (r: Record<string, number>) => void }) {
  return (
    <details className="rounded-2xl bg-karst-100 px-4">
      <summary className="flex min-h-14 cursor-pointer items-center justify-between font-semibold">Druga cijena prema broju gostiju<ChevronDown aria-hidden="true" /></summary>
      <p className="pb-3 text-base text-ink-soft">Prazno polje znači cijenu {standard ? eur(standard) : 'iznad'}.</p>
      <div className="grid grid-cols-2 gap-3 pb-4">
        {Array.from({ length: capacity }, (_, i) => i + 1).map(n => (
          <Field key={n} label={`${n} ${n === 1 ? 'gost' : n < 5 ? 'gosta' : 'gostiju'}`} type="number" min="0" suffix="€" value={rates?.[n] || ''} placeholder={standard ? String(standard) : ''}
            onChange={v => { const next = { ...(rates || {}) }; if (Number(v) > 0) next[n] = Number(v); else delete next[n]; onChange(next); }} />
        ))}
      </div>
    </details>
  );
}

const FEE_TYPES: [string, string][] = [['per_stay', 'za cijeli boravak'], ['per_night', 'po noći'], ['per_person', 'po osobi, za cijeli boravak']];
const FEE_NAMES: Record<string, string> = { 'Cleaning fee': 'Čišćenje', 'Tourist tax': 'Turistička pristojba' };

export default function Prices() {
  const { data, change, commit } = useAdmin();
  const [aptId, setAptId] = useState(data.apartments[0]?.id || '');
  const [range, setRange] = useState<{ from: string; to: string } | null>(null);
  const [draft, setDraft] = useState<{ nightly: string; guestRates?: Record<string, number>; minStay: number; name: string }>({ nightly: '', minStay: 0, name: '' });
  const [test, setTest] = useState({ from: '', to: '', guests: 2 });
  const [busy, setBusy] = useState(false);
  const panel = useRef<HTMLDivElement>(null);
  // Once a stretch of days is chosen, bring the price field onto the phone's screen
  const chosen = range && range.from !== range.to ? range.to : '';
  useEffect(() => {
    if (chosen) panel.current?.scrollIntoView({ block: 'center', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }, [chosen]);

  const apt = data.apartments.find(a => a.id === aptId);
  if (!apt) return null;
  const p = apt.pricing || {};
  const seasons: Season[] = p.seasons || [], specials: Season[] = p.specials || [], fees: Fee[] = p.fees || [], minStays: any[] = apt.minStaySeasons || [];
  const base = Number(p.defaultNightly ?? 80);
  const pricing: Pricing = { defaultNightly: base, guestRates: p.guestRates, seasons, specials: specials.filter(s => s.from && s.to), fees };
  const capacity = Number(apt.maxGuests || 0) + Number(apt.extraGuests || 0) || 6;
  const today = day(new Date());

  const put = (patch: any) => change(updateApt(aptId, (a: any) => ({ pricing: { ...a.pricing, ...patch } })));
  const editSeason = (i: number, patch: Partial<Season>) => put({ seasons: seasons.map((s, n) => (n === i ? { ...s, ...patch } : s)) });
  const editFee = (i: number, patch: Partial<Fee>) => put({ fees: fees.map((f, n) => (n === i ? { ...f, ...patch } : f)) });
  const editMin = (i: number, patch: any) => change(updateApt(aptId, { minStaySeasons: minStays.map((s, n) => (n === i ? { ...s, ...patch } : s)) }));

  const tap = (iso: string) => {
    const next = !range || range.from !== range.to || iso < range.from ? { from: iso, to: iso } : { from: range.from, to: iso };
    setRange(next);
    const existing = specialForDate(parseISO(next.from), pricing.specials);
    setDraft({
      nightly: String(rateFor(parseISO(next.from), { ...pricing, guestRates: undefined }, 0).rate || ''),
      guestRates: existing?.guestRates, minStay: existing?.minStay || 0, name: existing?.name || '',
    });
  };
  const save = async (clear: boolean) => {
    if (!range) return;
    setBusy(true);
    const value = clear ? null : { name: draft.name, nightly: Number(draft.nightly), guestRates: draft.guestRates || {}, ...(draft.minStay > 0 && { minStay: draft.minStay }) };
    const ok = await commit(updateApt(aptId, (a: any) => ({ pricing: { ...a.pricing, specials: setSpecial(a.pricing?.specials || [], range.from, range.to, value) } })),
      clear ? 'Vraćena je uobičajena cijena.' : 'Cijena je spremljena i vidljiva na stranici.');
    setBusy(false);
    if (ok) setRange(null);
  };
  const special = range && specials.some(s => s.from <= range.to && s.to >= range.from);
  const quote = nightsBetween(test.from, test.to) > 0 ? calcPrice(parseISO(test.from), parseISO(test.to), pricing, test.guests) : null;
  const small = 'grid h-12 w-12 shrink-0 place-items-center rounded-full bg-karst-100 hover:bg-karst-200 disabled:opacity-30';
  const box = 'space-y-4 rounded-2xl border border-karst-300 p-4';

  return (
    <Page title="Cijene" lead="Dodirnite prvu pa zadnju noć i upišite cijenu.">
      <AptChoice value={aptId} onChange={id => { setAptId(id); setRange(null); }} />
      <Card>
        <MonthGrid render={iso => {
          const inside = !!range && iso >= range.from && iso <= range.to;
          const own = !!specialForDate(parseISO(iso), pricing.specials);
          const { rate } = rateFor(parseISO(iso), pricing, 0);
          return {
            label: `${hrDate(iso)}: ${eur(rate)}${own ? ', posebna cijena' : ''}`, note: `${rate} €`, pressed: inside,
            onClick: iso >= today ? () => tap(iso) : undefined,
            className: inside ? 'bg-adria-600 text-white' : iso < today ? 'text-ink-soft/70' : own ? 'bg-apricot-300 text-ink' : 'bg-karst-100 hover:bg-karst-200',
          };
        }} />
        <p className="mt-4 flex items-center gap-2 text-base"><span className="h-5 w-5 rounded-md bg-apricot-300" />Posebna cijena za točne datume</p>
      </Card>

      {range && (
        <div ref={panel}><Card title={range.from === range.to ? hrDate(range.from) : hrRange(range.from, range.to)} help={range.from === range.to ? 'Dodirnite i zadnju noć ako želite više dana.' : nightsText(nightsBetween(range.from, range.to) + 1)}>
          <div className="space-y-5">
            <Field label="Cijena po noći" type="number" min="1" suffix="€" value={draft.nightly} onChange={v => setDraft(d => ({ ...d, nightly: v }))} />
            <GuestRates rates={draft.guestRates} standard={Number(draft.nightly)} capacity={capacity} onChange={r => setDraft(d => ({ ...d, guestRates: r }))} />
            <Stepper label={draft.minStay ? 'Najmanje noći' : 'Najmanje noći (kao inače)'} value={draft.minStay} max={30} onChange={n => setDraft(d => ({ ...d, minStay: n }))} />
            <Field label="Bilješka za vas" optional value={draft.name} placeholder="Uskrs" onChange={v => setDraft(d => ({ ...d, name: v }))} />
            <button type="button" className="btn-dark w-full" disabled={busy || !(Number(draft.nightly) > 0)} onClick={() => save(false)}>{busy ? 'Spremam…' : 'Spremi cijenu'}</button>
            {special && <button type="button" className="btn-line w-full" disabled={busy} onClick={() => save(true)}>Vrati uobičajenu cijenu</button>}
            <button type="button" className="btn w-full hover:bg-karst-100" onClick={() => setRange(null)}>Odustani</button>
          </div>
        </Card></div>
      )}

      <h2 className="pt-4 text-3xl">Uobičajene cijene</h2>
      <Fold title="Cijene po sezonama" help="Ponavljaju se svake godine">
        <Field label="Cijena izvan svih sezona" type="number" min="0" suffix="€" value={base || ''} onChange={v => put({ defaultNightly: Number(v) || 0 })} />
        <GuestRates rates={p.guestRates} standard={base} capacity={capacity} onChange={r => put({ guestRates: r })} />
        {seasons.map((s, i) => (
          <div key={i} className={box}>
            <Field label="Naziv sezone" value={s.name} onChange={v => editSeason(i, { name: v })} />
            <MonthDay label="Prva noć" value={s.from} onChange={v => editSeason(i, { from: v })} />
            <MonthDay label="Zadnja noć" value={s.to} onChange={v => editSeason(i, { to: v })} />
            <Field label="Cijena po noći" type="number" min="0" suffix="€" value={s.nightly || ''} onChange={v => editSeason(i, { nightly: Number(v) || 0 })} />
            <GuestRates rates={s.guestRates} standard={s.nightly} capacity={capacity} onChange={r => editSeason(i, { guestRates: r })} />
            <div className="flex gap-2">
              <button type="button" className={small} disabled={i === 0} aria-label={`${s.name}: pomakni gore`} onClick={() => { const n = [...seasons]; [n[i - 1], n[i]] = [n[i], n[i - 1]]; put({ seasons: n }); }}><ChevronUp aria-hidden="true" /></button>
              <button type="button" className={small} disabled={i === seasons.length - 1} aria-label={`${s.name}: pomakni dolje`} onClick={() => { const n = [...seasons]; [n[i + 1], n[i]] = [n[i], n[i + 1]]; put({ seasons: n }); }}><ChevronDown aria-hidden="true" /></button>
              <button type="button" className="btn ml-auto !px-4 text-red-700 hover:bg-red-50" onClick={() => put({ seasons: seasons.filter((_, n) => n !== i) })}><Trash2 size={20} aria-hidden="true" />Ukloni</button>
            </div>
          </div>
        ))}
        {seasons.length > 1 && <p className="text-base text-ink-soft">Ako se dvije sezone preklapaju, vrijedi ona koja je više na popisu.</p>}
        <button type="button" className="btn-line w-full" onClick={() => put({ seasons: [...seasons, { name: 'Nova sezona', from: '06-01', to: '08-31', nightly: base }] })}><Plus aria-hidden="true" />Dodaj sezonu</button>
      </Fold>

      <Fold title="Najmanji broj noći" help="Prema danu dolaska">
        {minStays.map((s, i) => (
          <div key={i} className={box}>
            <Field label="Naziv" value={s.name} onChange={v => editMin(i, { name: v })} />
            <MonthDay label="Prvi dan dolaska" value={s.from} onChange={v => editMin(i, { from: v })} />
            <MonthDay label="Zadnji dan dolaska" value={s.to} onChange={v => editMin(i, { to: v })} />
            <Stepper label="Najmanje noći" value={Number(s.minStay) || 1} min={1} max={30} onChange={n => editMin(i, { minStay: n })} />
            <button type="button" className="btn !px-4 text-red-700 hover:bg-red-50" onClick={() => change(updateApt(aptId, { minStaySeasons: minStays.filter((_, n) => n !== i) }))}><Trash2 size={20} aria-hidden="true" />Ukloni</button>
          </div>
        ))}
        <button type="button" className="btn-line w-full" onClick={() => change(updateApt(aptId, { minStaySeasons: [...minStays, { name: 'Novo razdoblje', from: '06-01', to: '08-31', minStay: 3 }] }))}><Plus aria-hidden="true" />Dodaj razdoblje</button>
      </Fold>

      <Fold title="Troškovi" help="Čišćenje, turistička pristojba i drugo">
        {withTaxIncluded(fees).map((f, i) => (
          <div key={i} className={box}>
            <Field label="Naziv" value={FEE_NAMES[f.name] || f.name} onChange={v => editFee(i, { name: v })} />
            <Field label="Iznos" type="number" min="0" suffix="€" value={f.amount || ''} onChange={v => editFee(i, { amount: Number(v) || 0 })} />
            <Select label="Obračun" value={f.type} options={FEE_TYPES} onChange={v => editFee(i, { type: v as Fee['type'] })} />
            {/pristojba|tourist tax/i.test(f.name)
              ? <p className="text-base text-ink-soft">Uključena je u cijenu. Zakon ne dopušta da se gostu dodaje na cijenu.</p>
              : <Select label="Tko plaća" value={f.showGuest ? '1' : '0'} options={[['0', 'Uključeno u cijenu, vidite samo vi'], ['1', 'Gost plaća dodatno']]} onChange={v => editFee(i, { showGuest: v === '1' })} />}
            <button type="button" className="btn !px-4 text-red-700 hover:bg-red-50" onClick={() => put({ fees: fees.filter((_, n) => n !== i) })}><Trash2 size={20} aria-hidden="true" />Ukloni</button>
          </div>
        ))}
        <button type="button" className="btn-line w-full" onClick={() => put({ fees: [...fees, { name: 'Novi trošak', amount: 0, type: 'per_stay', showGuest: false }] })}><Plus aria-hidden="true" />Dodaj trošak</button>
      </Fold>

      <Fold title="Provjeri cijenu" help="Vidite isto što i gost">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Dolazak" type="date" value={test.from} onChange={v => setTest(t => ({ ...t, from: v }))} />
          <Field label="Odlazak" type="date" value={test.to} onChange={v => setTest(t => ({ ...t, to: v }))} />
        </div>
        <Stepper label="Broj gostiju" value={test.guests} min={1} max={capacity} onChange={n => setTest(t => ({ ...t, guests: n }))} />
        {quote && (
          <div aria-live="polite" className="rounded-2xl bg-karst-100 p-4">
            {quote.nightGroups.map(g => <p key={g.rate}>{nightsText(g.nights)} × {eur(g.rate)}</p>)}
            {quote.feesGuest.map(f => <p key={f.name}>{f.name}: {eur(f.amount)}</p>)}
            <p className="mt-1 text-2xl font-semibold">Gost plaća {eur(quote.totalGuest)}</p>
            <p className="text-ink-soft">Od toga su vaši troškovi {eur(includedCosts(fees, quote.nights, test.guests))}.</p>
          </div>
        )}
      </Fold>

      {data.apartments.length > 1 && (
        <Fold title="Kopiraj cijene" help="Iste cijene za drugi apartman">
          {data.apartments.filter(a => a.id !== aptId).map(a => (
            <button key={a.id} type="button" className="btn-line w-full" onClick={() => {
              if (confirm(`Zamijeniti sve cijene za ${a.name} cijenama za ${apt.name}?`)) commit(updateApt(a.id, { pricing: structuredClone(p), minStaySeasons: structuredClone(minStays) }), `Cijene su kopirane u ${a.name}.`);
            }}>{apt.name} → {a.name}</button>
          ))}
        </Fold>
      )}
    </Page>
  );
}
