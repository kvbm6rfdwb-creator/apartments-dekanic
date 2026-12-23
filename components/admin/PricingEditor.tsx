"use client";
import React, { useState } from 'react';
import { parseISO } from 'date-fns';
import { Plus, Trash2, ChevronUp, ChevronDown } from 'lucide-react';
import { calcPrice, fmtEur, includedCosts, type Pricing, type Season } from '@/lib/pricing';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const DAYS = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
const two = (n: number) => String(n).padStart(2, '0');
const box = 'w-full px-3 py-2.5 rounded-xl border border-stone-200 bg-white text-stone-800 text-sm focus:outline-none focus:ring-2 focus:ring-sand-400';
const small = 'block text-xs font-semibold text-stone-600 mb-1.5';

/** Day and month that repeat every year, stored as "MM-DD". */
export function MonthDay({ value, onChange, label }: { value: string; onChange: (v: string) => void; label: string }) {
  const [m, d] = /^\d{2}-\d{2}$/.test(value) ? value.split('-').map(Number) : [1, 1];
  const set = (month: number, day: number) => onChange(`${two(month)}-${two(Math.min(day, DAYS[month - 1]))}`);
  return (
    <fieldset>
      <legend className={small}>{label}</legend>
      <div className="flex gap-1.5">
        <select aria-label={`${label}: day`} value={d} onChange={e => set(m, Number(e.target.value))} className={`${box} !w-[4.5rem] !px-2`}>
          {Array.from({ length: DAYS[m - 1] }, (_, i) => <option key={i} value={i + 1}>{i + 1}</option>)}
        </select>
        <select aria-label={`${label}: month`} value={m} onChange={e => set(Number(e.target.value), d)} className={`${box} !px-2`}>
          {MONTHS.map((name, i) => <option key={name} value={i + 1}>{name}</option>)}
        </select>
      </div>
    </fieldset>
  );
}

function Money({ value, onChange, placeholder, label }: { value?: number; onChange: (v: number | undefined) => void; placeholder?: string; label: string }) {
  return (
    <div className="relative">
      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-500 text-sm" aria-hidden="true">€</span>
      <input type="number" min="0" step="1" inputMode="decimal" aria-label={label} value={value || ''} placeholder={placeholder}
        onChange={e => onChange(e.target.value === '' ? undefined : Math.max(0, Number(e.target.value)))} className={`${box} !pl-7`} />
    </div>
  );
}

type Rates = Record<string, number> | undefined;

/** One price per group size. Empty fields use the standard price. */
function GuestRates({ rates, standard, capacity, onChange, name }: { rates: Rates; standard: number; capacity: number; onChange: (r: Record<string, number>) => void; name: string }) {
  return (
    <div className="mt-4">
      <p className="text-xs font-semibold text-stone-600">Price per night by number of guests</p>
      <p className="text-xs text-stone-500 mb-2">Leave empty to use the standard price.</p>
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-2">
        {Array.from({ length: capacity }, (_, i) => i + 1).map(n => (
          <div key={n}>
            <p className="text-xs text-stone-600 mb-1">{n} {n === 1 ? 'guest' : 'guests'}</p>
            <Money label={`${name}, ${n} guests`} value={rates?.[n]} placeholder={standard ? String(standard) : ''}
              onChange={v => {
                const next = { ...(rates || {}) };
                if (v) next[n] = v; else delete next[n];
                onChange(next);
              }} />
          </div>
        ))}
      </div>
    </div>
  );
}

interface Props { apt: any; apartments: any[]; onChange: (pricing: any) => void; onCopy: (toId: string) => void }

export default function PricingEditor({ apt, apartments, onChange, onCopy }: Props) {
  const pricing: any = apt.pricing || {};
  const seasons: Season[] = pricing.seasons || [];
  const specials: Season[] = pricing.specials || [];
  const capacity = Number(apt.maxGuests || 0) + Number(apt.extraGuests || 0) || 6;
  const base = Number(pricing.defaultNightly ?? 80);
  const [test, setTest] = useState({ from: '', to: '', guests: 2 });
  const [copied, setCopied] = useState('');

  const put = (key: string, value: any) => onChange({ ...pricing, [key]: value });
  const edit = (key: 'seasons' | 'specials', list: Season[], i: number, change: Partial<Season>) =>
    put(key, list.map((s, n) => (n === i ? { ...s, ...change } : s)));
  const remove = (key: 'seasons' | 'specials', list: Season[], i: number) => put(key, list.filter((_, n) => n !== i));
  const move = (i: number, by: number) => {
    const next = [...seasons];
    [next[i], next[i + by]] = [next[i + by], next[i]];
    put('seasons', next);
  };
  const year = new Date().getFullYear() + 1;

  const full: Pricing = { defaultNightly: base, guestRates: pricing.guestRates, seasons, specials: specials.filter(s => s.from && s.to), fees: pricing.fees || [] };
  const quote = test.from && test.to && test.to > test.from ? calcPrice(parseISO(test.from), parseISO(test.to), full, test.guests) : null;

  const addButton = 'text-sm font-semibold text-sand-800 bg-sand-100 hover:bg-sand-200 px-3.5 py-2 rounded-xl transition-colors flex items-center gap-1.5 whitespace-nowrap';
  const icon = 'w-9 h-9 grid place-items-center rounded-lg text-stone-500 hover:bg-stone-200 disabled:opacity-30';
  const card = 'bg-stone-50 rounded-2xl p-4 border border-stone-200';

  return (
    <div className="space-y-8">
      <div>
        <p className="font-semibold text-stone-800">Standard price</p>
        <p className="text-sm text-stone-500 mb-3">Used on every date that has no season or special price.</p>
        <div className="max-w-[12rem]">
          <span className={small}>Per night</span>
          <Money label="Standard price per night" value={base} onChange={v => put('defaultNightly', v || 0)} />
        </div>
        <GuestRates name="Standard" rates={pricing.guestRates} standard={base} capacity={capacity} onChange={r => put('guestRates', r)} />
      </div>

      <div>
        <div className="flex flex-wrap items-start justify-between gap-3 mb-3">
          <div>
            <p className="font-semibold text-stone-800">Seasons</p>
            <p className="text-sm text-stone-500">Repeat every year. If two overlap, the higher one in the list applies.</p>
          </div>
          <button type="button" className={addButton}
            onClick={() => put('seasons', [...seasons, { name: 'New season', from: '06-01', to: '08-31', nightly: base }])}>
            <Plus size={15} /> Add season
          </button>
        </div>
        <div className="space-y-3">
          {seasons.map((s, i) => (
            <div key={i} className={card}>
              <div className="flex items-end gap-2 mb-3">
                <div className="flex-1"><span className={small}>Name</span>
                  <input aria-label="Season name" className={box} value={s.name || ''} onChange={e => edit('seasons', seasons, i, { name: e.target.value })} /></div>
                <button type="button" className={icon} disabled={i === 0} onClick={() => move(i, -1)} aria-label={`Move ${s.name} up`}><ChevronUp size={17} /></button>
                <button type="button" className={icon} disabled={i === seasons.length - 1} onClick={() => move(i, 1)} aria-label={`Move ${s.name} down`}><ChevronDown size={17} /></button>
                <button type="button" className={icon} onClick={() => remove('seasons', seasons, i)} aria-label={`Delete ${s.name}`}><Trash2 size={16} /></button>
              </div>
              <div className="grid sm:grid-cols-[1fr_1fr_8rem] gap-3">
                <MonthDay label="First night" value={s.from} onChange={v => edit('seasons', seasons, i, { from: v })} />
                <MonthDay label="Last night" value={s.to} onChange={v => edit('seasons', seasons, i, { to: v })} />
                <div><span className={small}>Per night</span>
                  <Money label={`${s.name}, price per night`} value={s.nightly} onChange={v => edit('seasons', seasons, i, { nightly: v || 0 })} /></div>
              </div>
              {s.from > s.to && <p className="text-xs text-stone-600 mt-2">Runs over New Year.</p>}
              <GuestRates name={s.name || 'Season'} rates={s.guestRates} standard={s.nightly} capacity={capacity} onChange={r => edit('seasons', seasons, i, { guestRates: r })} />
            </div>
          ))}
          {!seasons.length && <p className="text-sm text-stone-500">No seasons. Every date uses the standard price.</p>}
        </div>
      </div>

      <div>
        <div className="flex flex-wrap items-start justify-between gap-3 mb-3">
          <div>
            <p className="font-semibold text-stone-800">Special dates</p>
            <p className="text-sm text-stone-500">Exact dates in one year, such as a holiday or a last-minute offer. They win over seasons.</p>
          </div>
          <button type="button" className={addButton}
            onClick={() => put('specials', [...specials, { name: '', from: `${year}-07-01`, to: `${year}-07-07`, nightly: base }])}>
            <Plus size={15} /> Add special dates
          </button>
        </div>
        <div className="space-y-3">
          {specials.map((s, i) => (
            <div key={i} className={card}>
              <div className="flex items-end gap-2 mb-3">
                <div className="flex-1"><span className={small}>Note (only you see it)</span>
                  <input aria-label="Note" className={box} value={s.name || ''} placeholder="Easter" onChange={e => edit('specials', specials, i, { name: e.target.value })} /></div>
                <button type="button" className={icon} onClick={() => remove('specials', specials, i)} aria-label={`Delete special dates ${s.name || s.from}`}><Trash2 size={16} /></button>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <label><span className={small}>First night</span><input type="date" className={box} value={s.from} onChange={e => edit('specials', specials, i, { from: e.target.value })} /></label>
                <label><span className={small}>Last night</span><input type="date" className={box} value={s.to} onChange={e => edit('specials', specials, i, { to: e.target.value })} /></label>
                <div><span className={small}>Per night</span><Money label="Special price per night" value={s.nightly} onChange={v => edit('specials', specials, i, { nightly: v || 0 })} /></div>
                <label><span className={small}>Minimum nights</span><input type="number" min="1" className={box} value={s.minStay || ''} placeholder="As usual"
                  onChange={e => edit('specials', specials, i, { minStay: Number(e.target.value) || undefined })} /></label>
              </div>
              {(!s.from || !s.to || s.to < s.from) && <p className="text-sm text-red-700 mt-2">The last night must be on or after the first night. This price is ignored until then.</p>}
              <GuestRates name={s.name || 'Special dates'} rates={s.guestRates} standard={s.nightly} capacity={capacity} onChange={r => edit('specials', specials, i, { guestRates: r })} />
            </div>
          ))}
        </div>
      </div>

      <div className="rounded-2xl border-2 border-sand-200 p-4">
        <p className="font-semibold text-stone-800">Check a price</p>
        <p className="text-sm text-stone-500 mb-3">Shows what a guest would see with the prices above.</p>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          <label><span className={small}>Check-in</span><input type="date" className={box} value={test.from} onChange={e => setTest(t => ({ ...t, from: e.target.value }))} /></label>
          <label><span className={small}>Check-out</span><input type="date" className={box} value={test.to} onChange={e => setTest(t => ({ ...t, to: e.target.value }))} /></label>
          <label><span className={small}>Guests</span>
            <select className={box} value={test.guests} onChange={e => setTest(t => ({ ...t, guests: Number(e.target.value) }))}>
              {Array.from({ length: capacity }, (_, i) => <option key={i} value={i + 1}>{i + 1}</option>)}
            </select></label>
        </div>
        {quote && (
          <div className="mt-4 text-sm text-stone-700 space-y-1" aria-live="polite">
            {quote.nightGroups.map(g => <p key={g.rate}>{fmtEur(g.rate, 'en-GB')} × {g.nights} {g.nights === 1 ? 'night' : 'nights'} = {fmtEur(g.subtotal, 'en-GB')}</p>)}
            {quote.feesGuest.map(f => <p key={f.name}>{f.name}: {fmtEur(f.amount, 'en-GB')}</p>)}
            <p className="font-bold text-stone-900 text-base">Guest pays {fmtEur(quote.totalGuest, 'en-GB')}</p>
            {includedCosts(full.fees, quote.nights, test.guests) > 0 && (
              <p className="text-stone-500">Of this, {fmtEur(includedCosts(full.fees, quote.nights, test.guests), 'en-GB')} covers your included costs, such as cleaning.</p>
            )}
          </div>
        )}
      </div>

      {apartments.length > 1 && (
        <div className="flex flex-wrap items-center gap-3">
          <p className="text-sm text-stone-600">Copy these prices and costs to</p>
          {apartments.filter(a => a.id !== apt.id).map(a => (
            <button key={a.id} type="button" className={addButton}
              onClick={() => { if (confirm(`Replace all prices of ${a.name}?`)) { onCopy(a.id); setCopied(a.name); } }}>{a.name}</button>
          ))}
          {copied && <p className="text-sm text-emerald-700" role="status">Copied to {copied}. Press Save Changes to keep it.</p>}
        </div>
      )}
    </div>
  );
}
