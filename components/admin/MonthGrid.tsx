"use client";
import { useState } from 'react';
import { addMonths, eachDayOfInterval, endOfMonth, startOfMonth } from 'date-fns';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { day, hrMonth } from '@/lib/admin';

/** One month with large days. The caller decides what each day shows and does. */
export default function MonthGrid({ render, start }: { render: (iso: string) => { className?: string; note?: React.ReactNode; label: string; onClick?: () => void; pressed?: boolean }; start?: Date }) {
  const [month, setMonth] = useState(() => startOfMonth(start || new Date()));
  const days = eachDayOfInterval({ start: month, end: endOfMonth(month) });
  const today = day(new Date());
  const nav = 'grid h-12 w-12 place-items-center rounded-full bg-karst-100 hover:bg-karst-200';
  return (
    <div>
      <div className="mb-3 flex items-center justify-between">
        <button type="button" onClick={() => setMonth(m => addMonths(m, -1))} aria-label="Prethodni mjesec" className={nav}><ChevronLeft aria-hidden="true" /></button>
        <p aria-live="polite" className="text-xl font-semibold tracking-[-.02em]">{hrMonth(month)}</p>
        <button type="button" onClick={() => setMonth(m => addMonths(m, 1))} aria-label="Sljedeći mjesec" className={nav}><ChevronRight aria-hidden="true" /></button>
      </div>
      <div className="grid grid-cols-7 gap-1">
        {['po', 'ut', 'sr', 'če', 'pe', 'su', 'ne'].map(d => <span key={d} aria-hidden="true" className="pb-1 text-center text-base text-ink-soft">{d}</span>)}
        {days.map((d, i) => {
          const iso = day(d);
          const cell = render(iso);
          return (
            <button key={iso} type="button" onClick={cell.onClick} disabled={!cell.onClick} aria-label={cell.label} aria-pressed={cell.pressed}
              style={i === 0 ? { gridColumnStart: ((d.getDay() + 6) % 7) + 1 } : undefined}
              className={`flex h-[3.4rem] flex-col items-center justify-center rounded-xl leading-none tabular-nums sm:h-16 ${cell.className || 'bg-karst-100'}`}>
              <span className={iso === today ? 'font-bold underline underline-offset-4' : 'font-semibold'}>{d.getDate()}</span>
              {cell.note && <span className="mt-1 text-[.8125rem] sm:text-sm">{cell.note}</span>}
            </button>
          );
        })}
      </div>
    </div>
  );
}
