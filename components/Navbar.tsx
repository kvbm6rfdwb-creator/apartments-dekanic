"use client";
import { useEffect, useRef, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { usePathname } from 'next/navigation';
import { ChevronDown, Menu, X } from 'lucide-react';
import { locales } from '@/routing';
import { LogoMark, WhatsAppIcon } from './Logo';

const LANGUAGES: Record<string, string> = {
  hr: 'Hrvatski', en: 'English', de: 'Deutsch', it: 'Italiano', fr: 'Français',
  es: 'Español', hu: 'Magyar', cs: 'Čeština', pl: 'Polski', sl: 'Slovenščina',
};

interface Props { logoText: string; phone: string; whatsapp: string; sections: string[] }

export default function Navbar({ logoText, phone, whatsapp, sections }: Props) {
  const t = useTranslations('nav');
  const locale = useLocale();
  const pathname = usePathname();
  const home = `/${locale}`;
  const isHome = pathname === home || pathname === '/';
  const isApartment = pathname.startsWith(`${home}/apartments/`);

  const [scrolled, setScrolled] = useState(false);
  const [langOpen, setLangOpen] = useState(false);
  const langRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!langOpen) return;
    const onDown = (e: MouseEvent) => {
      if (!langRef.current?.contains(e.target as Node)) setLangOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      setLangOpen(false);
      langRef.current?.querySelector('button')?.focus();
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('mousedown', onDown); document.removeEventListener('keydown', onKey); };
  }, [langOpen]);

  // Close the full-screen menu if the window grows to the desktop layout
  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1280px)');
    const onChange = () => { if (mq.matches) menuRef.current?.close(); };
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const overPhoto = (isHome || pathname.includes('/baska/')) && !scrolled;
  // Further down the home page the floating bar carries this button
  const barTakesOver = `overflow-hidden whitespace-nowrap !transition-all duration-500 ${isHome && scrolled ? 'invisible !-ml-7 !max-w-0 !px-0 opacity-0' : 'max-w-xs'}`;
  const section = (id: string) => (isHome ? `#${id}` : `${home}#${id}`);
  const links = ['apartments', 'reviews', 'location', 'contact'].filter(id => sections.includes(id));
  const bookHref = isApartment ? '#booking' : section('apartments');
  // Keep the visitor on the same page when the language changes
  const inLanguage = (loc: string) => pathname.replace(/^\/[a-z]{2}(?=\/|$)/, `/${loc}`);
  const closeMenu = () => menuRef.current?.close();

  const brand = (
    <>
      <LogoMark />
      <span className="whitespace-nowrap text-[1.1rem] font-semibold leading-tight tracking-[-.025em] sm:text-xl">{logoText}</span>
    </>
  );

  return (
    <header
      className={`fixed inset-x-0 top-0 z-40 transition-colors duration-300 ${
        overPhoto ? 'on-dark text-white' : 'bg-white/80 text-ink shadow-[0_1px_0_rgba(4,20,31,.08)] backdrop-blur-xl backdrop-saturate-150'}`}
    >
      <a href="#main" className="btn-dark absolute left-4 top-2 z-10 -translate-y-24 focus:translate-y-0">{t('skip')}</a>
      <div className="wrap flex h-16 items-center justify-between gap-6">
        <a href={home} className="flex items-center gap-3">{brand}</a>

        <nav className="hidden items-center gap-7 whitespace-nowrap xl:flex 2xl:gap-9">
          {links.map(id => (
            <a key={id} href={section(id)} className="py-3 font-medium underline-offset-8 hover:underline">{t(id)}</a>
          ))}
          <div className="relative" ref={langRef}>
            <button
              type="button" onClick={() => setLangOpen(v => !v)} aria-expanded={langOpen} aria-controls="language-list"
              aria-label={`${t('language')}: ${LANGUAGES[locale]}`}
              className="flex items-center gap-1.5 py-3 font-medium"
            >
              {LANGUAGES[locale]}
              <ChevronDown size={16} aria-hidden="true" className={`transition-transform ${langOpen ? 'rotate-180' : ''}`} />
            </button>
            {langOpen && (
              <ul id="language-list" className="absolute right-0 top-full w-48 overflow-hidden rounded-2xl bg-white py-2 text-ink shadow-[0_12px_50px_rgba(4,20,31,.25)]">
                {locales.map(loc => (
                  <li key={loc}>
                    <a href={inLanguage(loc)} hrefLang={loc} lang={loc} aria-current={loc === locale ? 'true' : undefined}
                      className="block px-4 py-2 hover:bg-karst-100 aria-[current]:font-bold">
                      {LANGUAGES[loc]}
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <a href={bookHref} className={`${overPhoto ? 'btn-light' : 'btn-dark'} ${barTakesOver} !min-h-10 !px-5 !py-2 !text-base`}>{t('checkAvailability')}</a>
        </nav>

        <div className="flex items-center gap-3 xl:hidden">
          <a href={bookHref} className={`${overPhoto ? 'btn-light' : 'btn-dark'} ${barTakesOver} !hidden !min-h-10 !px-5 !py-2 !text-base sm:!inline-flex`}>{t('checkAvailability')}</a>
          <button
            type="button" onClick={() => menuRef.current?.showModal()} aria-label={t('openMenu')} aria-haspopup="dialog"
            className="-mr-2.5 grid h-12 w-12 place-items-center"
          >
            <Menu size={26} aria-hidden="true" />
          </button>
        </div>
      </div>

      <dialog
        ref={menuRef} aria-label={t('openMenu')}
        className="sheet on-dark m-0 h-dvh max-h-none w-screen max-w-none bg-adria-900 text-white backdrop:bg-adria-900"
      >
        <div className="flex min-h-full flex-col px-5 pb-8 sm:px-8">
          <div className="flex h-16 shrink-0 items-center justify-between">
            <a href={home} onClick={closeMenu} className="flex items-center gap-3">{brand}</a>
            <button type="button" onClick={closeMenu} aria-label={t('closeMenu')} className="-mr-2.5 grid h-12 w-12 place-items-center">
              <X size={26} aria-hidden="true" />
            </button>
          </div>
          <nav className="mt-4 flex flex-col">
            {links.map(id => (
              <a key={id} href={section(id)} onClick={closeMenu} className="border-b border-white/15 py-4 text-4xl font-semibold tracking-[-.03em]">{t(id)}</a>
            ))}
          </nav>
          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            <a href={bookHref} onClick={closeMenu} className="btn-light">{t('checkAvailability')}</a>
            <a href={`https://wa.me/${whatsapp}`} target="_blank" rel="noopener noreferrer" className="btn-ghost">
              <WhatsAppIcon /> {phone}
            </a>
          </div>
          <div className="mt-auto pt-8">
            <p className="mb-2 text-white/75" id="menu-language">{t('language')}</p>
            <ul aria-labelledby="menu-language" className="grid grid-cols-2 gap-x-6 sm:grid-cols-5">
              {locales.map(loc => (
                <li key={loc}>
                  <a href={inLanguage(loc)} hrefLang={loc} lang={loc} aria-current={loc === locale ? 'true' : undefined}
                    className="block py-2.5 aria-[current]:font-bold aria-[current]:text-apricot-300">
                    {LANGUAGES[loc]}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </dialog>
    </header>
  );
}
