"use client";
import { useMemo, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { day, eur, finance, hrDate, newId, nightsText, PLATFORM_NAMES, type Platform } from '@/lib/admin';
import { Card, Choice, Field, Fold, Page, Select, Sheet, updateProperty, useAdmin } from './ui';

// Saved names stay as they were, so older entries keep their group
const CATEGORIES: [string, string][] = [
  ['Cleaning', 'Čišćenje'], ['Maintenance & Repairs', 'Popravci i održavanje'], ['Utilities (Electric/Water/Gas)', 'Struja, voda, plin'], ['Internet & TV', 'Internet i TV'],
  ['Platform Fees (Airbnb/Booking)', 'Provizije platformi'], ['Linen & Supplies', 'Posteljina i potrošni materijal'], ['Insurance', 'Osiguranje'], ['Property Tax', 'Porezi i pristojbe'],
  ['Accountant/Legal', 'Računovođa i odvjetnik'], ['Marketing', 'Oglašavanje'], ['Other', 'Ostalo'],
];
const categoryName = (key: string) => CATEGORIES.find(c => c[0] === key)?.[1] || key;
const MONTHS = ['sij', 'velj', 'ožu', 'tra', 'svi', 'lip', 'srp', 'kol', 'ruj', 'lis', 'stu', 'pro'];
const pct = (n: number) => `${Math.round(n)} %`;
const whole = (n: number) => eur(Math.round(n));

function Rows({ rows }: { rows: [string, string, string?][] }) {
  return (
    <dl className="divide-y divide-karst-200">
      {rows.map(([label, value, help]) => (
        <div key={label} className="flex items-baseline justify-between gap-5 py-3.5 first:pt-0 last:pb-0">
          <dt>{label}{help && <span className="block text-base text-ink-soft">{help}</span>}</dt>
          <dd className="whitespace-nowrap text-xl font-semibold tabular-nums">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

export default function Finance() {
  const { data, change, commit } = useAdmin();
  const thisYear = String(new Date().getFullYear());
  const years = useMemo(() => [...new Set([thisYear, ...(data.bookings || []).map((b: any) => b.checkIn?.slice(0, 4)), ...(data.expenses || []).map((e: any) => e.date?.slice(0, 4))])].filter(Boolean).sort().reverse(), [data.bookings, data.expenses, thisYear]);
  const [year, setYear] = useState(thisYear);
  const [apt, setApt] = useState('all');
  const [expense, setExpense] = useState<any>(null);
  const k = useMemo(() => finance(data, year, apt), [data, year, apt]);
  const top = Math.max(...k.months, 1);
  const name = (id: string) => (id === 'all' ? 'Svi apartmani' : data.apartments.find(a => a.id === id)?.name || id);
  const rates = data.property.platformFeeRates || {};
  const apts: [string, string][] = [['all', 'Svi apartmani'], ...data.apartments.map(a => [a.id, a.name] as [string, string])];

  return (
    <Page title="Zarada i troškovi" lead="Računaju se potvrđene rezervacije upisane u ovoj aplikaciji. Rezervacije s Airbnba i Booking.com upišite same, jer platforme ne šalju iznos." back="vise">
      <Choice hideLabel label="Godina" value={year} options={years.map(y => [y, `${y}.`])} onChange={setYear} />
      {data.apartments.length > 1 && <Choice hideLabel label="Apartman" value={apt} options={apts} onChange={setApt} />}

      <section className="rounded-3xl bg-adria-900 p-6 text-white sm:p-8">
        <h2 className="text-xl font-medium">Ostaje vam {year}.</h2>
        <p className="display mt-1 text-6xl tabular-nums">{whole(k.profit)}</p>
        <p className="mt-3 text-white/80">{k.income ? `Od 100 € prihoda ostaje vam ${whole(k.margin)}.` : 'Za ovu godinu još nema upisanih rezervacija.'}</p>
      </section>
      <Card title="Kako smo to izračunali">
        <Rows rows={[
          ['Platili su gosti', whole(k.income)], ['Provizije platformi', `− ${whole(k.fees)}`], ['Čišćenje i pristojbe', `− ${whole(k.included)}`, 'Troškovi iz cjenika, po rezervaciji'],
          ['Ostali troškovi', `− ${whole(k.costs)}`, 'Oni koje upišete niže'], ['Ostaje vam', whole(k.profit)],
        ]} />
      </Card>
      <Card title="Popunjenost">
        <Rows rows={[
          ['Iznajmljeno', `${pct(k.occupancy)}`, `${nightsText(k.nights)} u godini`], ['Prosječna cijena noći', whole(k.average), 'Prihod podijeljen s iznajmljenim noćima'],
          ['Prihod po danu u godini', whole(k.perDay), 'Računa i prazne dane. Raste kad imate više gostiju ili višu cijenu.'],
        ]} />
      </Card>
      <Card title="Prihod po mjesecima" help="Prema danu dolaska">
        <ul className="space-y-2">
          {k.months.map((v, i) => (
            <li key={i} className="grid grid-cols-[3rem_1fr_5.5rem] items-center gap-3">
              <span>{MONTHS[i]}</span>
              <span className="h-5 rounded-full bg-karst-100"><span className="block h-full rounded-full bg-adria-600" style={{ width: `${(v / top) * 100}%` }} /></span>
              <span className="text-right font-semibold tabular-nums">{v ? whole(v) : ''}</span>
            </li>
          ))}
        </ul>
      </Card>
      {k.bookings.length > 0 && (
        <Card title="Odakle dolaze gosti">
          <Rows rows={Object.entries(k.byPlatform).map(([p, g]: any) => [PLATFORM_NAMES[p as Platform], whole(g.income), `${nightsText(g.nights)}, provizija ${whole(g.fee)}`])} />
        </Card>
      )}
      {apt === 'all' && Object.keys(k.byApartment).length > 1 && (
        <Card title="Po apartmanima"><Rows rows={Object.entries(k.byApartment).map(([id, g]: any) => [name(id), whole(g.income), nightsText(g.nights)])} /></Card>
      )}

      <Card title="Troškovi" help="Struja, popravci, osiguranje i drugo. Čišćenje iz cjenika već je uračunato, ne upisujte ga ponovno.">
        <button type="button" className="btn-dark w-full" onClick={() => setExpense({ id: newId('e'), aptId: apt, category: CATEGORIES[1][0], description: '', amount: '', date: day(new Date()), notes: '' })}><Plus aria-hidden="true" />Dodaj trošak</button>
        {Object.keys(k.byCategory).length > 0 && <div className="mt-6"><Rows rows={Object.entries(k.byCategory).sort((a, b) => b[1] - a[1]).map(([c, v]) => [categoryName(c), whole(v)])} /></div>}
      </Card>
      {k.expenses.length > 0 && (
        <Fold title={`Svi troškovi (${k.expenses.length})`}>
          <ul className="space-y-2.5">
            {[...k.expenses].sort((a: any, b: any) => b.date.localeCompare(a.date)).map((e: any) => (
              <li key={e.id} className="flex items-center gap-3 rounded-2xl bg-karst-100 py-2.5 pl-4 pr-2">
                <span className="flex-1"><span className="block font-semibold">{e.description || categoryName(e.category)}, {eur(Number(e.amount))}</span><span className="block text-base text-ink-soft">{hrDate(e.date)}, {name(e.aptId)}</span></span>
                <button type="button" aria-label={`Obriši trošak ${e.description || categoryName(e.category)}`} className="grid h-12 w-12 place-items-center rounded-full text-red-700 hover:bg-red-50"
                  onClick={() => { if (confirm('Obrisati ovaj trošak?')) commit(d => ({ ...d, expenses: d.expenses.filter((x: any) => x.id !== e.id) }), 'Trošak je obrisan.'); }}><Trash2 size={20} aria-hidden="true" /></button>
              </li>
            ))}
          </ul>
        </Fold>
      )}
      <Fold title="Provizije platformi" help="Koliko uzimaju Airbnb i Booking.com">
        <Field label="Airbnb" type="number" min="0" suffix="%" value={rates.airbnb ?? 3} onChange={v => change(updateProperty({ platformFeeRates: { ...rates, airbnb: Number(v) || 0 } }))} />
        <Field label="Booking.com" type="number" min="0" suffix="%" value={rates.booking ?? 15} onChange={v => change(updateProperty({ platformFeeRates: { ...rates, booking: Number(v) || 0 } }))} />
      </Fold>

      {expense && (
        <Sheet title="Novi trošak" onClose={() => setExpense(null)}>
          <Card>
            <div className="space-y-5">
              <Field label="Iznos" type="number" min="0" suffix="€" value={expense.amount} onChange={v => setExpense({ ...expense, amount: v })} />
              <Select label="Vrsta" value={expense.category} options={CATEGORIES} onChange={v => setExpense({ ...expense, category: v })} />
              <Field label="Opis" optional value={expense.description} onChange={v => setExpense({ ...expense, description: v })} />
              <Field label="Datum" type="date" value={expense.date} onChange={v => setExpense({ ...expense, date: v })} />
              <Select label="Za koji apartman" value={expense.aptId} options={apts} onChange={v => setExpense({ ...expense, aptId: v })} />
            </div>
          </Card>
          <button type="button" className="btn-dark w-full" disabled={!(Number(expense.amount) > 0) || !expense.date} onClick={async () => {
            if (await commit(d => ({ ...d, expenses: [...(d.expenses || []), { ...expense, amount: Number(expense.amount) }] }), 'Trošak je spremljen.')) setExpense(null);
          }}>Spremi trošak</button>
        </Sheet>
      )}
    </Page>
  );
}
