"use client";
import React from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { DEFAULT_NEARBY, type NearbyPlace } from '@/lib/nearby';

const box = 'w-full px-3 py-2.5 rounded-xl border border-stone-200 bg-white text-stone-800 text-sm focus:outline-none focus:ring-2 focus:ring-sand-400 disabled:bg-stone-100';

export default function NearbyEditor({ value, onChange }: { value: unknown; onChange: (v: NearbyPlace[]) => void }) {
  const places: NearbyPlace[] = Array.isArray(value) ? value : DEFAULT_NEARBY;
  const edit = (i: number, change: Partial<NearbyPlace>) => onChange(places.map((p, n) => (n === i ? { ...p, ...change } : p)));
  return (
    <div className="space-y-2">
      <p className="text-sm text-stone-500 mb-3">Shown in the Location section. The first four are already translated. Places you add are translated only if Google Translate is set up.</p>
      {places.map((p, i) => (
        <div key={i} className="grid grid-cols-[1fr_5.5rem_7.5rem_2.5rem] gap-2 items-center">
          <input aria-label="Place" className={box} value={p.label} disabled={!!p.key} onChange={e => edit(i, { label: e.target.value })} placeholder="Bus station" />
          <input aria-label={`${p.label}: minutes`} type="number" min="1" className={box} value={p.minutes || ''} onChange={e => edit(i, { minutes: Number(e.target.value) })} />
          <select aria-label={`${p.label}: how`} className={box} value={p.mode} onChange={e => edit(i, { mode: e.target.value as NearbyPlace['mode'] })}>
            <option value="walk">min walk</option>
            <option value="drive">min drive</option>
          </select>
          <button type="button" aria-label={`Delete ${p.label}`} onClick={() => onChange(places.filter((_, n) => n !== i))}
            className="w-10 h-10 grid place-items-center rounded-lg text-stone-500 hover:bg-stone-200"><Trash2 size={16} /></button>
        </div>
      ))}
      <button type="button" onClick={() => onChange([...places, { label: '', minutes: 5, mode: 'walk' }])}
        className="text-sm font-semibold text-sand-800 bg-sand-100 hover:bg-sand-200 px-3.5 py-2 rounded-xl flex items-center gap-1.5"><Plus size={15} /> Add place</button>
    </div>
  );
}
