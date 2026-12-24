"use client";
import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { CalendarDays, CircleCheck, CircleAlert, Euro, Home as HouseIcon, Loader2, Menu, Undo2 } from 'lucide-react';
import type { SiteData } from '@/lib/admin';
import { AdminContext, Page } from '@/components/admin/ui';
import Home from '@/components/admin/Home';
import Reservations from '@/components/admin/Reservations';
import Prices from '@/components/admin/Prices';
import Finance from '@/components/admin/Finance';
import Guests from '@/components/admin/Guests';
import { Apartment, Apartments, Contact, Help, Legal, Links, ReviewsEditor, SitePhotos, SiteText } from '@/components/admin/Settings';

const TABS = [['pocetna', 'Početna', HouseIcon], ['rezervacije', 'Rezervacije', CalendarDays], ['cijene', 'Cijene', Euro], ['vise', 'Više', Menu]] as const;
const MORE: [string, [string, string, string?][]][] = [
  ['Stranica', [['Apartmani', '#apartmani', 'Fotografije, opis, oprema, kalendari'], ['Fotografije Baške', '#fotografije'], ['Tekst na stranici', '#tekst'], ['Recenzije', '#recenzije'], ['Kontakt i adresa', '#kontakt'], ['Obavezni podaci', '#zakon', 'Vlasnik, kategorija, registracijski broj']]],
  ['Posao', [['Gosti', '#gosti'], ['Zarada i troškovi', '#zarada']]],
  ['Ostalo', [['Pogledaj web stranicu', '/hr'], ['Pomoć', '#pomoc']]],
];

export default function AdminPage() {
  const router = useRouter();
  const [data, setData] = useState<SiteData | null>(null);
  const [failed, setFailed] = useState(false);
  const [page, setPage] = useState('pocetna');
  const [undo, setUndo] = useState<SiteData[]>([]);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ text: string; bad?: boolean } | null>(null);
  const current = useRef<SiteData | null>(null);   // the newest data, also between renders
  const lastChange = useRef(0);
  const toastBox = useRef<HTMLDivElement>(null);
  const dirty = undo.length > 0;

  const store = (d: SiteData) => { current.current = d; setData(d); };
  const load = useCallback(async () => {
    setFailed(false);
    const res = await fetch('/api/admin/data', { cache: 'no-store' }).catch(() => null);
    if (res?.status === 401) return router.push('/admin/login');
    if (!res?.ok) return setFailed(true);
    store(await res.json()); setUndo([]);
  }, [router]);
  useEffect(() => { load(); }, [load]);

  // The address keeps the open page, so the phone's back button works
  useEffect(() => {
    const read = () => { setPage(decodeURIComponent(window.location.hash.slice(1)) || 'pocetna'); window.scrollTo({ top: 0, behavior: 'instant' }); };
    read();
    window.addEventListener('hashchange', read);
    return () => window.removeEventListener('hashchange', read);
  }, []);
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);
  useEffect(() => {
    // The top layer keeps the message above an open form
    const box = toastBox.current as any;
    if (!box?.showPopover) return;
    if (box.matches(':popover-open')) box.hidePopover();
    if (!toast) return;
    box.showPopover();
    const timer = setTimeout(() => setToast(null), toast.bad ? 9000 : 4500);
    return () => clearTimeout(timer);
  }, [toast]);

  const notify = useCallback((text: string, bad?: boolean) => setToast({ text, bad }), []);

  const send = async (next: SiteData, done: string): Promise<boolean> => {
    setSaving(true);
    const res = await fetch('/api/admin/save', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(next) }).catch(() => null);
    setSaving(false);
    if (res?.ok) {
      const { rev } = await res.json();
      // Anything typed while saving stays, and still waits to be saved
      const typed = current.current !== next && current.current !== data;
      store({ ...(typed ? current.current! : next), rev });
      setUndo(typed ? [next] : []);
      notify(done);
      return true;
    }
    if (res?.status === 401) notify('Prijava je istekla. Otvorite prijavu u novoj kartici, prijavite se, pa ovdje ponovno dodirnite „Spremi”.', true);
    else if (res?.status === 409) notify('Netko je u međuvremenu spremio druge izmjene. Osvježite stranicu pa ponovite svoju izmjenu.', true);
    else notify('Nije spremljeno. Provjerite internet i pokušajte ponovno. Vaše izmjene su još ovdje.', true);
    return false;
  };

  const admin = {
    data: data!,
    change: (update: (d: SiteData) => SiteData) => {
      const before = current.current!;
      // One undo step for a run of typing, not one for each letter
      const now = Date.now(), sameStep = now - lastChange.current < 900;
      lastChange.current = now;
      setUndo(u => (sameStep && u.length ? u : [...u.slice(-49), before]));
      store(update(before));
    },
    commit: (update: (d: SiteData) => SiteData, done = 'Spremljeno.') => send(update(current.current!), done),
    absorb: (part: Partial<SiteData>) => {
      store({ ...current.current!, ...part } as SiteData);
      setUndo(u => u.map(d => ({ ...d, ...part }) as SiteData));
    },
    notify,
    open: (to: string) => { window.location.hash = to; },
  };
  const logout = async () => {
    if (dirty && !confirm('Imate nespremljene izmjene. Svejedno se odjaviti?')) return;
    setUndo([]);
    await fetch('/api/admin/auth', { method: 'DELETE' });
    router.push('/admin/login');
  };

  if (!data) return (
    <main className="grid min-h-dvh place-items-center p-6 text-center">
      {failed ? <div><p className="mb-5 text-xl">Podaci se nisu učitali.</p><button type="button" className="btn-dark" onClick={load}>Pokušaj ponovno</button></div>
        : <p className="flex items-center gap-3 text-ink-soft"><Loader2 className="animate-spin" aria-hidden="true" />Učitavam…</p>}
    </main>
  );

  const [key, id] = page.split('/');
  const screens: Record<string, React.ReactNode> = {
    pocetna: <Home />, rezervacije: <Reservations />, cijene: <Prices />, apartmani: <Apartments />, apartman: <Apartment key={id} id={id} />, fotografije: <SitePhotos />, tekst: <SiteText />,
    recenzije: <ReviewsEditor />, kontakt: <Contact />, zakon: <Legal />, gosti: <Guests />, zarada: <Finance />, pomoc: <Help />,
    vise: (
      <Page title="Više">
        {MORE.map(([title, items]) => <div key={title}><h2 className="mb-2.5 text-2xl">{title}</h2><Links items={items} /></div>)}
        <button type="button" onClick={logout} className="btn-line w-full !bg-white">Odjavi se</button>
      </Page>
    ),
  };
  const tab = TABS.some(t => t[0] === key) ? key : 'vise';
  const fresh = (data.inquiries || []).filter((q: any) => q.status === 'inquiry').length;

  return (
    <AdminContext.Provider value={admin}>
      <div className="lg:pl-64">
        <nav aria-label="Izbornik" className="fixed inset-x-0 bottom-0 z-30 border-t border-karst-200 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:inset-y-0 lg:right-auto lg:w-64 lg:border-r lg:border-t-0 lg:p-5">
          <p className="hidden px-4 pb-6 pt-2 text-xl font-semibold tracking-[-.02em] lg:block">Apartments Dekanić</p>
          <ul className="grid grid-cols-4 lg:grid-cols-1 lg:gap-1.5">
            {TABS.map(([to, label, Icon]) => (
              <li key={to}>
                <a href={`#${to}`} aria-current={tab === to ? 'page' : undefined}
                  className="relative flex min-h-[4.25rem] flex-col items-center justify-center gap-1 text-[.95rem] font-semibold text-ink-soft aria-[current]:text-adria-600 lg:min-h-14 lg:flex-row lg:justify-start lg:gap-3.5 lg:rounded-2xl lg:px-4 lg:text-lg lg:hover:bg-karst-100 lg:aria-[current]:bg-adria-100 lg:aria-[current]:text-adria-700">
                  <Icon size={25} aria-hidden="true" />{label}
                  {to === 'pocetna' && fresh > 0 && <span className="absolute left-1/2 top-1.5 ml-1.5 grid h-6 min-w-6 place-items-center rounded-full bg-red-700 px-1.5 text-sm text-white lg:static lg:ml-auto"><span className="sr-only">Novi upiti: </span>{fresh}</span>}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <main className={`mx-auto max-w-3xl px-4 pt-7 sm:px-8 lg:pt-12 ${dirty ? 'pb-64' : 'pb-36'} lg:pb-40`}>{screens[key] || <Home />}</main>

        {dirty && (
          <div className="fixed inset-x-0 bottom-[calc(4.25rem+env(safe-area-inset-bottom))] z-20 border-t border-karst-200 bg-apricot-100 px-4 py-3 lg:bottom-0 lg:left-64">
            <div className="mx-auto flex max-w-3xl flex-wrap items-center gap-2.5 sm:px-4">
              <p className="w-full font-semibold sm:w-auto sm:flex-1">Izmjene još nisu spremljene.</p>
              <button type="button" disabled={saving} className="btn flex-1 bg-white sm:flex-none" onClick={() => { store(undo[undo.length - 1]); setUndo(undo.slice(0, -1)); lastChange.current = 0; }}><Undo2 size={20} aria-hidden="true" />Vrati</button>
              <button type="button" disabled={saving} className="btn-dark flex-1 sm:flex-none" onClick={() => send(current.current!, 'Spremljeno. Stranica je osvježena.')}>{saving ? 'Spremam…' : 'Spremi'}</button>
            </div>
          </div>
        )}
      </div>
      <div ref={toastBox} {...{ popover: 'manual' }} role={toast?.bad ? 'alert' : 'status'} className="pointer-events-none fixed inset-x-0 top-4 m-0 w-auto justify-center border-0 bg-transparent px-4 [&:popover-open]:flex">
        {toast && (
          <p className={`pointer-events-auto flex max-w-xl items-center gap-3 rounded-2xl px-5 py-4 font-semibold text-white shadow-xl ${toast.bad ? 'bg-red-800' : 'bg-ink'}`}>
            {toast.bad ? <CircleAlert className="shrink-0" aria-hidden="true" /> : <CircleCheck className="shrink-0" aria-hidden="true" />}{toast.text}
          </p>
        )}
      </div>
    </AdminContext.Provider>
  );
}
