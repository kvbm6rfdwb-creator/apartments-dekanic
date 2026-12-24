"use client";
import { createContext, useContext, useEffect, useId, useRef } from 'react';
import { ChevronLeft, Minus, Plus, X } from 'lucide-react';
import type { SiteData } from '@/lib/admin';

export interface Admin {
  data: SiteData;
  /** Changes that wait for the "Spremi" button */
  change: (update: (d: SiteData) => SiteData) => void;
  /** Changes that are saved at once. Resolves to false if saving failed. */
  commit: (update: (d: SiteData) => SiteData, done?: string) => Promise<boolean>;
  /** Takes over what the server just stored, such as guests and requests */
  absorb: (part: Partial<SiteData>) => void;
  notify: (text: string, bad?: boolean) => void;
  open: (page: string) => void;
}
export const AdminContext = createContext<Admin>(null as any);
export const useAdmin = () => useContext(AdminContext);

export const updateApt = (id: string, patch: any) => (d: SiteData): SiteData =>
  ({ ...d, apartments: d.apartments.map(a => (a.id === id ? { ...a, ...(typeof patch === 'function' ? patch(a) : patch) } : a)) });
export const updateProperty = (patch: any) => (d: SiteData): SiteData => ({ ...d, property: { ...d.property, ...patch } });
export const updateSite = (patch: any) => (d: SiteData): SiteData => ({ ...d, site: { ...d.site, ...patch } });

export function Page({ title, lead, back, children }: { title: string; lead?: string; back?: string; children: React.ReactNode }) {
  return (
    <div>
      {back && <a href={`#${back}`} className="-ml-1 mb-2 inline-flex min-h-11 items-center gap-1 font-semibold text-adria-600"><ChevronLeft size={22} aria-hidden="true" />Natrag</a>}
      <h1 className="text-[2.1rem] leading-tight lg:text-5xl">{title}</h1>
      {lead && <p className="mt-2 max-w-2xl text-ink-soft">{lead}</p>}
      <div className="mt-6 space-y-5 lg:mt-8">{children}</div>
    </div>
  );
}

export function Card({ title, help, children, className = '' }: { title?: string; help?: string; children?: React.ReactNode; className?: string }) {
  return (
    <section className={`rounded-3xl bg-white p-5 sm:p-7 ${className}`}>
      {title && <h2 className="text-2xl">{title}</h2>}
      {help && <p className="mt-1.5 text-ink-soft">{help}</p>}
      {children && <div className={title || help ? 'mt-5' : ''}>{children}</div>}
    </section>
  );
}

/** Rarely needed settings stay folded away. */
export function Fold({ title, help, children }: { title: string; help?: string; children: React.ReactNode }) {
  return (
    <details className="group rounded-3xl bg-white">
      <summary className="flex min-h-[4.25rem] cursor-pointer list-none items-center justify-between gap-4 p-5 sm:px-7">
        <span><span className="block text-xl font-semibold tracking-[-.02em]">{title}</span>{help && <span className="block text-ink-soft">{help}</span>}</span>
        <Plus aria-hidden="true" className="shrink-0 transition-transform group-open:rotate-45" />
      </summary>
      <div className="space-y-5 px-5 pb-6 sm:px-7">{children}</div>
    </details>
  );
}

interface FieldProps { label: string; help?: string; value: any; onChange: (v: string) => void; type?: string; placeholder?: string; rows?: number; suffix?: string; min?: number | string; optional?: boolean }
export function Field({ label, help, value, onChange, type = 'text', placeholder, rows, suffix, min, optional }: FieldProps) {
  const id = useId();
  const props = {
    id, placeholder, value: value ?? '', className: `field ${suffix ? 'pr-14' : ''}`, 'aria-describedby': help ? `${id}-h` : undefined,
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => onChange(e.target.value),
  };
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block font-semibold">{label}{optional && <span className="font-normal text-ink-soft"> (nije obavezno)</span>}</label>
      {rows ? <textarea rows={rows} {...props} /> : (
        <div className="relative">
          <input type={type} min={min} inputMode={type === 'number' ? 'decimal' : undefined} step={type === 'number' ? 'any' : undefined} {...props} />
          {suffix && <span aria-hidden="true" className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-ink-soft">{suffix}</span>}
        </div>
      )}
      {help && <p id={`${id}-h`} className="mt-1.5 text-base text-ink-soft">{help}</p>}
    </div>
  );
}

export function Select({ label, value, onChange, options }: { label: string; value: any; onChange: (v: string) => void; options: [string, string][] }) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block font-semibold">{label}</label>
      <select id={id} value={value} onChange={e => onChange(e.target.value)} className="field appearance-auto">
        {options.map(([v, text]) => <option key={v} value={v}>{text}</option>)}
      </select>
    </div>
  );
}

export function Stepper({ label, value, onChange, min = 0, max = 99, step = 1, suffix = '' }: { label: string; value: number; onChange: (n: number) => void; min?: number; max?: number; step?: number; suffix?: string }) {
  const button = 'grid h-12 w-12 place-items-center rounded-full bg-karst-100 hover:bg-karst-200 disabled:opacity-30';
  return (
    <div className="flex items-center justify-between gap-4 py-2">
      <span className="font-semibold">{label}</span>
      <div className="flex items-center gap-1">
        <button type="button" className={button} disabled={value <= min} onClick={() => onChange(Math.max(min, value - step))} aria-label={`${label}: manje`}><Minus size={20} aria-hidden="true" /></button>
        <output aria-live="polite" className="min-w-[4.2rem] text-center text-xl font-semibold tabular-nums">{value}{suffix}</output>
        <button type="button" className={button} disabled={value >= max} onClick={() => onChange(Math.min(max, value + step))} aria-label={`${label}: više`}><Plus size={20} aria-hidden="true" /></button>
      </div>
    </div>
  );
}

export function Toggle({ label, help, checked, onChange }: { label: string; help?: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <button type="button" role="switch" aria-checked={checked} onClick={() => onChange(!checked)} className="flex min-h-14 w-full items-center justify-between gap-5 py-2 text-left">
      <span><span className="block font-semibold">{label}</span>{help && <span className="block text-base text-ink-soft">{help}</span>}</span>
      <span className={`relative h-8 w-14 shrink-0 rounded-full transition-colors ${checked ? 'bg-adria-600' : 'bg-[#8b99a2]'}`}>
        <span className={`absolute left-1 top-1 h-6 w-6 rounded-full bg-white shadow transition-transform ${checked ? 'translate-x-6' : ''}`} />
      </span>
    </button>
  );
}

/** One choice out of a few, as large buttons. */
export function Choice<T extends string>({ label, value, options, onChange, hideLabel }: { label: string; value: T; options: [T, string][]; onChange: (v: T) => void; hideLabel?: boolean }) {
  return (
    <fieldset>
      <legend className={hideLabel ? 'sr-only' : 'mb-2 font-semibold'}>{label}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map(([v, text]) => (
          <button key={v} type="button" aria-pressed={v === value} onClick={() => onChange(v)}
            className={`min-h-12 rounded-full px-5 font-semibold ${v === value ? 'bg-ink text-white' : 'bg-white ring-1 ring-inset ring-karst-300 hover:bg-karst-200'}`}>{text}</button>
        ))}
      </div>
    </fieldset>
  );
}

export function AptChoice({ value, onChange }: { value: string; onChange: (id: string) => void }) {
  const { data } = useAdmin();
  if (data.apartments.length < 2) return null;
  return <Choice hideLabel label="Apartman" value={value} onChange={onChange} options={data.apartments.map(a => [a.id, a.name])} />;
}

export function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { const el = ref.current!; el.showModal(); return () => el.close(); }, []);
  return (
    <dialog ref={ref} aria-label={title} onCancel={e => { e.preventDefault(); onClose(); }}
      className="sheet m-0 h-dvh max-h-none w-screen max-w-none bg-karst-100 text-ink backdrop:bg-black/50 sm:m-auto sm:h-auto sm:max-h-[92dvh] sm:max-w-xl sm:rounded-3xl">
      <div className="sticky top-0 z-10 flex items-center justify-between gap-4 bg-karst-100/95 px-5 py-3 backdrop-blur sm:px-7">
        <h2 className="text-2xl">{title}</h2>
        <button type="button" onClick={onClose} aria-label="Zatvori" className="grid h-12 w-12 place-items-center rounded-full bg-white"><X aria-hidden="true" /></button>
      </div>
      <div className="space-y-5 px-5 pb-10 pt-2 sm:px-7">{children}</div>
    </dialog>
  );
}
