"use client";
import { useCallback, useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { useTranslations } from 'next-intl';
import { ChevronLeft, ChevronRight, Images, X } from 'lucide-react';
import Photo from './Photo';

const behavior = (): ScrollBehavior =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';

/** Index of the slide in view for a full-width scroll-snap track. */
const slideIndex = (el: HTMLElement) => Math.round(el.scrollLeft / el.clientWidth);

/** The tapped photo grows into the full screen and shrinks back, where the browser supports it. */
function morph(from: HTMLElement | null, update: () => void, to: () => HTMLElement | null) {
  const start = (document as any).startViewTransition?.bind(document);
  if (!start || !from || window.matchMedia('(prefers-reduced-motion: reduce)').matches) { update(); return; }
  from.style.viewTransitionName = 'photo';
  let target: HTMLElement | null = null;
  const transition = start(() => {
    from.style.viewTransitionName = '';
    flushSync(update);
    target = to();
    if (target) target.style.viewTransitionName = 'photo';
  });
  transition.finished.finally(() => { if (target) target.style.viewTransitionName = ''; });
}
const lightboxPhoto = () => document.querySelector<HTMLElement>('dialog[data-lightbox] li[aria-hidden="false"] img');

function Lightbox({ images, name, start, onClose }: { images: string[]; name: string; start: number; onClose: () => void }) {
  const t = useTranslations('gallery');
  const dialog = useRef<HTMLDialogElement>(null);
  const track = useRef<HTMLUListElement>(null);
  const [index, setIndex] = useState(start);

  useEffect(() => {
    const el = dialog.current!;
    el.showModal();
    document.documentElement.style.overflow = 'hidden';
    track.current!.scrollTo({ left: start * track.current!.clientWidth, behavior: 'instant' });
    return () => { document.documentElement.style.overflow = ''; el.close(); };
  }, [start]);

  const go = useCallback((step: number) => {
    const el = track.current!;
    const target = Math.min(images.length - 1, Math.max(0, slideIndex(el) + step));
    el.scrollTo({ left: target * el.clientWidth, behavior: behavior() });
  }, [images.length]);

  const arrow = 'grid h-12 w-12 place-items-center rounded-full bg-white/15 transition hover:bg-white/30 disabled:opacity-30';
  return (
    <dialog
      ref={dialog} aria-label={name} data-lightbox
      onCancel={e => { e.preventDefault(); onClose(); }}
      onKeyDown={e => {
        if (e.key === 'ArrowRight') { e.preventDefault(); go(1); }
        if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1); }
      }}
      className="on-dark m-0 h-dvh max-h-none w-screen max-w-none bg-black text-white backdrop:bg-black"
    >
      <div className="flex h-full flex-col">
        <div className="flex h-16 shrink-0 items-center justify-between px-5">
          <p aria-live="polite" className="tabular-nums">{index + 1} / {images.length}</p>
          <button type="button" autoFocus onClick={onClose} aria-label={t('close')} className="-mr-2 grid h-12 w-12 place-items-center">
            <X size={26} aria-hidden="true" />
          </button>
        </div>
        <ul
          ref={track} onScroll={e => setIndex(slideIndex(e.currentTarget))}
          className="no-scrollbar flex min-h-0 flex-1 snap-x snap-mandatory overflow-x-auto overscroll-x-contain"
        >
          {images.map((src, i) => (
            <li key={src} aria-hidden={i !== index} className="relative h-full w-full shrink-0 snap-center">
              {Math.abs(i - index) <= 2 && (
                <Photo src={src} alt={t('photo', { name, n: i + 1 })} fill sizes="100vw" className="object-contain" />
              )}
            </li>
          ))}
        </ul>
        <div className="flex h-20 shrink-0 items-center justify-center gap-4">
          <button type="button" onClick={() => go(-1)} disabled={index === 0} aria-label={t('previous')} className={arrow}><ChevronLeft aria-hidden="true" /></button>
          <button type="button" onClick={() => go(1)} disabled={index === images.length - 1} aria-label={t('next')} className={arrow}><ChevronRight aria-hidden="true" /></button>
        </div>
      </div>
    </dialog>
  );
}

export default function ApartmentGallery({ images, name }: { images: string[]; name: string }) {
  const t = useTranslations('gallery');
  const [open, setOpen] = useState<number | null>(null);
  const [slide, setSlide] = useState(0);
  const opener = useRef<HTMLElement | null>(null);
  const show = (i: number, button: HTMLElement) => {
    opener.current = button;
    morph(button.querySelector('img'), () => setOpen(i), lightboxPhoto);
  };
  const hide = useCallback(() => {
    morph(lightboxPhoto(), () => setOpen(null), () => opener.current?.querySelector('img') || null);
    requestAnimationFrame(() => opener.current?.focus({ preventScroll: true }));
  }, []);

  const alt = (i: number) => t('photo', { name, n: i + 1 });
  // Fill the frame whatever the number of photos
  const tiles = images.length >= 5 ? 5 : images.length >= 3 ? 3 : 1;

  return (
    <section aria-label={name}>
      {/* Phones: swipe through every photo */}
      <div className="relative md:hidden">
        <ul onScroll={e => setSlide(slideIndex(e.currentTarget))} className="no-scrollbar flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain">
          {images.map((src, i) => (
            <li key={src} className="w-full shrink-0 snap-center">
              <button type="button" onClick={e => show(i, e.currentTarget)} className="relative block aspect-[4/3] w-full bg-karst-200 focus-visible:!outline-offset-[-6px]">
                <Photo src={src} alt={alt(i)} fill sizes="(min-width: 768px) 1px, 100vw" priority={i === 0} className="object-cover" />
              </button>
            </li>
          ))}
        </ul>
        <button type="button" onClick={e => show(slide, e.currentTarget)} aria-label={`${slide + 1} / ${images.length}, ${t('viewAll', { count: images.length })}`}
          className="absolute bottom-3 right-3 flex min-h-11 items-center gap-2 rounded-full bg-black/70 px-3.5 text-white">
          <Images size={18} aria-hidden="true" /><span className="tabular-nums">{slide + 1} / {images.length}</span>
        </button>
      </div>

      {/* Larger screens: one lead photo and up to four more */}
      <div className="wrap relative hidden md:block">
        <div className={`grid h-[clamp(26rem,48vw,42rem)] gap-3 ${tiles === 5 ? 'grid-cols-4 grid-rows-2' : tiles === 3 ? 'grid-cols-3 grid-rows-2' : ''}`}>
          {images.slice(0, tiles).map((src, i) => (
            <button key={src} type="button" onClick={e => show(i, e.currentTarget)}
              className={`group tile bg-karst-200 ${i === 0 && tiles > 1 ? 'col-span-2 row-span-2' : ''}`}>
              <Photo src={src} alt={alt(i)} fill priority={i === 0}
                sizes={i === 0 ? '(max-width: 767px) 1px, (min-width: 1344px) 670px, 50vw' : '(max-width: 767px) 1px, (min-width: 1344px) 335px, 25vw'}
                className="object-cover transition-transform duration-700 ease-[cubic-bezier(.2,.7,.2,1)] group-hover:scale-[1.03]" />
            </button>
          ))}
        </div>
        {images.length > tiles && (
          <button type="button" onClick={e => show(0, e.currentTarget)} className="btn-light absolute bottom-4 right-9 shadow-lg sm:right-12 lg:right-16">
            <Images size={18} aria-hidden="true" />{t('viewAll', { count: images.length })}
          </button>
        )}
      </div>

      {open !== null && <Lightbox images={images} name={name} start={open} onClose={hide} />}
    </section>
  );
}
