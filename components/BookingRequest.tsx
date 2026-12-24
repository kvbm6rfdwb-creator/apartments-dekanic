"use client";
import { useEffect, useMemo, useRef, useState } from 'react';
import { DayPicker, type DateRange } from 'react-day-picker';
import { addDays, differenceInCalendarDays, startOfToday } from 'date-fns';
import { useLocale, useTranslations } from 'next-intl';
import { Check, ChevronLeft, ChevronRight, Loader2, Minus, Plus } from 'lucide-react';
import type { PublicApartment } from '@/lib/publicData';
import { calcPrice, fmtEur, minStayForDate, type PriceBreakdown } from '@/lib/pricing';
import { isNightBlocked, isValidEmail, isValidPhone, stayOverlaps, toDay, type BlockedRange } from '@/lib/booking';
import { WhatsAppIcon } from './Logo';

interface Props { apt: PublicApartment; whatsapp: string; email: string }
// Day before month, as everywhere in Europe
const dateLocale = (l: string) => (l === 'en' ? 'en-GB' : l);
type Field = 'name' | 'email' | 'phone';

function PriceSummary({ price }: { price: PriceBreakdown }) {
  const t = useTranslations('booking');
  const locale = dateLocale(useLocale());
  // Default fee names from the admin panel; anything the owner renamed is shown as typed
  const feeName = (name: string) =>
    /^tourist tax$/i.test(name) ? t('touristTax') : /^cleaning fee$/i.test(name) ? t('cleaningFee') : name;
  return (
    <dl className="space-y-2 border-t border-karst-200 pt-4">
      {price.nightGroups.map(g => (
        <div key={g.rate} className="flex justify-between gap-4 text-ink-soft">
          <dt>{fmtEur(g.rate, locale)} × {t('nightsCount', { count: g.nights })}</dt>
          <dd className="tabular-nums">{fmtEur(g.subtotal, locale)}</dd>
        </div>
      ))}
      {price.feesGuest.filter(f => f.amount > 0).map(f => (
        <div key={f.name} className="flex justify-between gap-4 text-ink-soft">
          <dt>{feeName(f.name)}</dt>
          <dd className="tabular-nums">{fmtEur(f.amount, locale)}</dd>
        </div>
      ))}
      <div className="flex items-baseline justify-between gap-4 pt-1">
        <dt className="font-semibold">{t('estimatedTotal')}</dt>
        <dd className="text-[1.75rem] font-semibold tracking-[-.03em] tabular-nums">{fmtEur(price.totalGuest, locale)}</dd>
      </div>
      <div className="text-ink-soft"><dt className="sr-only">{t('touristTax')}</dt><dd>{t('taxIncluded')}</dd></div>
    </dl>
  );
}

/** A request to the host in three steps. Nothing is reserved until the host confirms. */
export default function BookingRequest({ apt, whatsapp, email }: Props) {
  const t = useTranslations('booking');
  const tc = useTranslations('calendar');
  const siteLocale = useLocale();
  const locale = dateLocale(siteLocale);

  const capacity = apt.maxGuests + apt.extraGuests || 10;
  const [calendar, setCalendar] = useState<{ blocked: BlockedRange[]; complete: boolean } | null>(null);
  const [range, setRange] = useState<DateRange | undefined>();
  const [guests, setGuests] = useState(Math.min(2, capacity));
  const [step, setStep] = useState(0);
  const [form, setForm] = useState({ name: '', email: '', phone: '', message: '', website: '' });
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  const [notice, setNotice] = useState('');
  const [failure, setFailure] = useState<'' | 'delivery' | 'tooMany'>('');
  const [sending, setSending] = useState(false);
  const [done, setDone] = useState(false);
  const [reload, setReload] = useState(0);
  const heading = useRef<HTMLHeadingElement>(null);
  const moved = useRef(false);

  useEffect(() => {
    const abort = new AbortController();
    fetch(`/api/calendar?apt=${encodeURIComponent(apt.id)}`, { signal: abort.signal })
      .then(r => { if (!r.ok) throw new Error(String(r.status)); return r.json(); })
      .then(d => setCalendar({ blocked: d.blocked || [], complete: !!d.complete }))
      .catch(() => { if (!abort.signal.aborted) setCalendar({ blocked: [], complete: false }); });
    return () => abort.abort();
  }, [apt.id, reload]);

  // Move focus and view to the new step, but not on first load
  useEffect(() => {
    if (!moved.current) { moved.current = true; return; }
    heading.current?.focus({ preventScroll: true });
    heading.current?.scrollIntoView({ block: 'nearest' });
  }, [step, done]);

  const fmt = useMemo(() => {
    const make = (o: Intl.DateTimeFormatOptions) => {
      const f = new Intl.DateTimeFormat(locale, o);
      return (d: Date) => f.format(d);
    };
    return {
      day: make({ day: 'numeric', month: 'short', year: 'numeric' }),
      full: make({ weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }),
      month: make({ month: 'long', year: 'numeric' }),
      weekday: make({ weekday: 'short' }),
    };
  }, [locale]);

  const blocked = calendar?.blocked || [];
  const from = range?.from, to = range?.to;
  const nights = from && to ? differenceInCalendarDays(to, from) : 0;
  const price = from && to && apt.pricing ? calcPrice(from, to, apt.pricing, guests) : null;
  const today = startOfToday();

  // Open the calendar where the first free night is, not on months that are already full
  const firstFree = useMemo(() => {
    for (let i = 0; i < 540; i++) {
      const day = addDays(startOfToday(), i);
      if (!isNightBlocked(toDay(day), calendar?.blocked || [])) return day;
    }
    return startOfToday();
  }, [calendar]);

  // While check-out is still open, the day another guest arrives is a valid departure day
  const canCheckOut = (d: Date) => !!from && !to && d > from && !stayOverlaps(toDay(from), toDay(d), blocked);
  const isChosenEnd = (d: Date) => !!to && toDay(d) === toDay(to);
  const isBooked = (d: Date) => isNightBlocked(toDay(d), blocked) && !canCheckOut(d) && !isChosenEnd(d);
  const isDisabled = (d: Date) => d < today || isBooked(d);

  const pick = (day: Date) => {
    setNotice('');
    // The end of a finished selection may be another guest's arrival day, so it cannot start a stay
    if (isNightBlocked(toDay(day), blocked) && !canCheckOut(day)) return;
    if (!from || to || day <= from || !canCheckOut(day)) {
      setRange({ from: day, to: undefined });
      return;
    }
    const min = minStayForDate(from, apt.minStayRules, apt.pricing?.specials, apt.minStay);
    if (differenceInCalendarDays(day, from) < min) {
      setNotice(t('minStayWarning', { n: min }));
      return;
    }
    setRange({ from, to: day });
  };

  const set = (k: keyof typeof form, v: string) => {
    setForm(f => ({ ...f, [k]: v }));
    if (k in errors) setErrors(e => ({ ...e, [k]: undefined }));
  };

  const submitDetails = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const next: typeof errors = {};
    if (form.name.trim().length < 2) next.name = t('errName');
    if (!isValidEmail(form.email.trim())) next.email = t('errEmail');
    if (!isValidPhone(form.phone)) next.phone = t('errPhone');
    setErrors(next);
    const first = Object.keys(next)[0];
    if (first) (e.currentTarget.elements.namedItem(first) as HTMLElement | null)?.focus();
    else { setFailure(''); setStep(2); }
  };

  const send = async () => {
    if (!from || !to || sending) return;
    setSending(true); setFailure('');
    try {
      const res = await fetch('/api/booking', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, aptId: apt.id, locale: siteLocale, guests, checkIn: toDay(from), checkOut: toDay(to) }),
      });
      if (res.ok) { setDone(true); return; }
      if (res.status === 409) {
        setNotice(t('errTaken')); setRange(undefined); setStep(0); setReload(n => n + 1);
        return;
      }
      setFailure(res.status === 429 ? 'tooMany' : 'delivery');
    } catch {
      setFailure('delivery');
    } finally {
      setSending(false);
    }
  };

  const summary: [string, string][] = [
    [t('apartmentLabel'), apt.name],
    ...(from && to ? [
      [tc('checkIn'), fmt.day(from)], [tc('checkOut'), fmt.day(to)],
      [t('duration'), t('nightsCount', { count: nights })],
    ] as [string, string][] : []),
    [t('guests'), String(guests)],
  ];
  const contactRows: [string, string][] = [
    [t('name'), form.name], [t('email'), form.email],
    ...(form.phone ? [[t('phoneShort'), form.phone]] as [string, string][] : []),
    ...(form.message ? [[t('notes'), form.message]] as [string, string][] : []),
  ];
  const greeting = t('greeting', { name: apt.name });
  const fullMessage = [greeting, ...[...summary.slice(1), ...contactRows].map(([k, v]) => `${k}: ${v}`)].join('\n');
  const waLink = (text: string) => `https://wa.me/${whatsapp}?text=${encodeURIComponent(text)}`;

  const rows = (list: [string, string][]) => (
    <dl className="space-y-2.5">
      {list.map(([k, v]) => (
        <div key={k} className="flex justify-between gap-6">
          <dt className="shrink-0 text-ink-soft">{k}</dt>
          <dd className="whitespace-pre-line text-right font-medium [overflow-wrap:anywhere]">{v}</dd>
        </div>
      ))}
    </dl>
  );

  const input = (name: Field, label: string, type: string, autoComplete: string, required: boolean) => (
    <div>
      <label htmlFor={`b-${name}`} className="mb-1.5 block font-medium">{label}</label>
      <input
        id={`b-${name}`} name={name} type={type} autoComplete={autoComplete} required={required} className="field"
        value={form[name]} onChange={e => set(name, e.target.value)}
        aria-invalid={!!errors[name]} aria-describedby={errors[name] ? `b-${name}-error` : undefined}
      />
      {errors[name] && <p id={`b-${name}-error`} className="mt-1.5 text-red-700">{errors[name]}</p>}
    </div>
  );

  const card = 'scroll-mt-20 rounded-tile bg-white p-5 shadow-[0_10px_60px_rgba(4,20,31,.13)] ring-1 ring-black/5 sm:p-8';

  if (done) return (
    <section id="booking" className={card}>
      <span className="grid h-12 w-12 place-items-center rounded-full bg-adria-800 text-white"><Check aria-hidden="true" /></span>
      <h2 ref={heading} tabIndex={-1} className="mt-5 scroll-mt-28 text-4xl focus:outline-none">{t('requestSent')}</h2>
      <p className="mb-6 mt-2 text-ink-soft">
        {t.rich('confirmReply', { email: form.email, strong: c => <strong className="text-ink [overflow-wrap:anywhere]">{c}</strong> })}
      </p>
      {rows(summary)}
      {price && <div className="mt-5"><PriceSummary price={price} /></div>}
      {whatsapp && <a href={waLink(fullMessage)} target="_blank" rel="noopener noreferrer" className="btn-line mt-6 w-full"><WhatsAppIcon />{t('followUpWhatsapp')}</a>}
    </section>
  );

  return (
    <section id="booking" aria-labelledby="booking-title" className={card}>
      <h2 id="booking-title" ref={heading} tabIndex={-1} className="scroll-mt-28 text-3xl focus:outline-none">{t('requestTitle')}</h2>
      <ol className="mt-4 grid grid-cols-3 gap-2">
        {[0, 1, 2].map(i => (
          <li key={i} aria-current={i === step ? 'step' : undefined}
            className={`border-t-[3px] pt-2 ${i <= step ? 'border-adria-800' : 'border-karst-200 text-ink-soft'} ${i === step ? 'font-semibold' : ''}`}>
            {i + 1}. {t(`steps.${i}`)}
          </li>
        ))}
      </ol>

      {step === 0 && (
        <div className="mt-6">
          {!calendar ? (
            <div className="grid h-[23.5rem] place-items-center text-ink-soft">
              <p className="flex items-center gap-2.5"><Loader2 size={20} className="animate-spin" aria-hidden="true" />{tc('loading')}</p>
            </div>
          ) : (
            <div className="cal min-h-[23.5rem]">
              <DayPicker
                mode="range" defaultMonth={from || firstFree} selected={range} onSelect={(_, day) => pick(day)}
                disabled={isDisabled} startMonth={today} endMonth={addDays(today, 550)} weekStartsOn={1} fixedWeeks={false}
                modifiers={{ booked: d => d >= today && isBooked(d) }}
                modifiersClassNames={{ booked: 'is-booked' }}
                formatters={{ formatCaption: fmt.month, formatWeekdayName: fmt.weekday }}
                labels={{
                  labelNext: () => tc('nextMonth'), labelPrevious: () => tc('previousMonth'), labelGrid: fmt.month,
                  labelWeekday: d => new Intl.DateTimeFormat(locale, { weekday: 'long' }).format(d),
                  labelDayButton: (d, m) => `${fmt.full(d)}${m.booked ? `, ${tc('booked')}` : ''}`,
                }}
                components={{
                  Chevron: ({ orientation }) => orientation === 'left'
                    ? <ChevronLeft size={22} aria-hidden="true" /> : <ChevronRight size={22} aria-hidden="true" />,
                }}
                classNames={{
                  root: '', months: 'months', month: '', nav: 'nav', month_caption: 'caption', month_grid: '',
                  button_previous: '', button_next: '', weekdays: '', weekday: '', week: '', day: '', day_button: '',
                  caption_label: '', chevron: '', selected: '', outside: '', hidden: '',
                  today: 'is-today', disabled: 'is-disabled', range_start: 'is-start', range_middle: 'is-middle', range_end: 'is-end',
                }}
              />
            </div>
          )}

          <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-[.95rem] text-ink-soft" aria-hidden="true">
            <li className="flex items-center gap-2"><span className="h-4 w-4 rounded border border-karst-300" />{tc('available')}</li>
            <li className="flex items-center gap-2"><span className="h-4 w-4 rounded border border-karst-300 bg-[repeating-linear-gradient(135deg,#f2f5f7_0_4px,#b7c3ca_4px_6px)]" />{tc('booked')}</li>
            <li className="flex items-center gap-2"><span className="h-4 w-4 rounded bg-adria-600" />{tc('selected')}</li>
          </ul>

          <div aria-live="polite">
            {calendar && !calendar.complete && <p className="mt-4 rounded-2xl bg-apricot-100 px-4 py-3">{tc('incomplete')}</p>}
            {notice && <p className="mt-4 rounded-2xl bg-apricot-100 px-4 py-3">{notice}</p>}
          </div>

          <div className="mt-5 grid grid-cols-2 rounded-2xl border border-karst-300">
            {([[tc('checkIn'), from], [tc('checkOut'), to]] as const).map(([label, date], i) => (
              <div key={label} className={`px-4 py-3 ${i ? 'border-l border-karst-300' : ''}`}>
                <p className="text-[.95rem] text-ink-soft">{label}</p>
                <p className="font-semibold tabular-nums">{date ? fmt.day(date) : '–'}</p>
              </div>
            ))}
            <div className="col-span-2 flex items-center justify-between border-t border-karst-300 py-1.5 pl-4 pr-1.5">
              <p><span className="text-ink-soft">{t('guests')}</span></p>
              <div className="flex items-center">
                <button type="button" onClick={() => setGuests(g => g - 1)} disabled={guests <= 1} aria-label={t('fewerGuests')}
                  className="grid h-11 w-11 place-items-center rounded-full hover:bg-karst-100 disabled:opacity-30"><Minus size={18} aria-hidden="true" /></button>
                <output aria-live="polite" className="w-8 text-center font-semibold tabular-nums">{guests}</output>
                <button type="button" onClick={() => setGuests(g => g + 1)} disabled={guests >= capacity} aria-label={t('moreGuests')}
                  className="grid h-11 w-11 place-items-center rounded-full hover:bg-karst-100 disabled:opacity-30"><Plus size={18} aria-hidden="true" /></button>
              </div>
            </div>
          </div>
          {from && (
            <button type="button" onClick={() => { setRange(undefined); setNotice(''); }} className="link mt-1 py-2.5">{t('clearDates')}</button>
          )}

          {price && <div className="mt-3"><PriceSummary price={price} /></div>}
          <button type="button" onClick={() => setStep(1)} disabled={!from || !to} className="btn-dark mt-5 w-full">
            {from && to ? t('continue') : t('selectCheckDates')}
          </button>
        </div>
      )}

      {step === 1 && (
        <form onSubmit={submitDetails} noValidate className="mt-6 space-y-5">
          {input('name', t('fullNameRequired'), 'text', 'name', true)}
          {input('email', t('emailRequired'), 'email', 'email', true)}
          {input('phone', t('phoneShort'), 'tel', 'tel', false)}
          <div>
            <label htmlFor="b-message" className="mb-1.5 block font-medium">{t('specialRequests')}</label>
            <textarea id="b-message" name="message" rows={4} maxLength={2000} className="field" value={form.message} onChange={e => set('message', e.target.value)} />
          </div>
          {/* Trap for bots. Hidden from people and from assistive technology. */}
          <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
            <input name="website" tabIndex={-1} autoComplete="off" value={form.website} onChange={e => set('website', e.target.value)} />
          </div>
          <div className="flex gap-3">
            <button type="button" onClick={() => setStep(0)} className="btn-line">{t('back')}</button>
            <button type="submit" className="btn-dark flex-1">{t('review')}</button>
          </div>
        </form>
      )}

      {step === 2 && (
        <div className="mt-6 space-y-5">
          {rows([...summary, ...contactRows])}
          {price && <PriceSummary price={price} />}
          <p><a href={`/${siteLocale}/privacy`} target="_blank" className="link">{t('privacyLink')}</a></p>
          <p className="rounded-2xl bg-karst-100 px-4 py-3">{t('noPaymentNow')}</p>
          <div role="alert">
            {failure && (
              <div className="rounded-2xl bg-red-50 px-4 py-3 text-red-900">
                <p>{t(failure === 'tooMany' ? 'errTooMany' : 'errDelivery')}</p>
                {failure === 'delivery' && (
                  <div className="mt-3 flex flex-wrap gap-3">
                    {whatsapp && <a href={waLink(fullMessage)} target="_blank" rel="noopener noreferrer" className="btn-dark"><WhatsAppIcon />{t('sendByWhatsapp')}</a>}
                    <a href={`mailto:${email}?subject=${encodeURIComponent(apt.name)}&body=${encodeURIComponent(fullMessage)}`} className="btn-line">{t('sendByEmail')}</a>
                  </div>
                )}
              </div>
            )}
          </div>
          <div className="flex gap-3">
            <button type="button" onClick={() => { setFailure(''); setStep(1); }} disabled={sending} className="btn-line">{t('back')}</button>
            <button type="button" onClick={send} disabled={sending} className="btn-dark flex-1">
              {sending && <Loader2 size={18} className="animate-spin" aria-hidden="true" />}
              {sending ? t('pending') : t('submit')}
            </button>
          </div>
        </div>
      )}

      {whatsapp && step < 2 && (
        <a href={waLink(greeting)} target="_blank" rel="noopener noreferrer" className="btn-line mt-3 w-full"><WhatsAppIcon />{t('chatOnWhatsapp')}</a>
      )}
    </section>
  );
}
