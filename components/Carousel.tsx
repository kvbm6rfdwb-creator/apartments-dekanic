"use client";
import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

/** A row that is swiped on phones and moved with buttons on larger screens. */
export default function Carousel({ children, label, previous, next }: { children: React.ReactNode; label: string; previous: string; next: string }) {
  const track = useRef<HTMLUListElement>(null);
  const [edge, setEdge] = useState({ start: true, end: false });
  const measure = () => {
    const el = track.current!;
    setEdge({ start: el.scrollLeft < 8, end: el.scrollLeft + el.clientWidth > el.scrollWidth - 8 });
  };
  useEffect(() => {
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, []);
  const go = (dir: number) => {
    const el = track.current!;
    el.scrollBy({ left: dir * ((el.firstElementChild as HTMLElement).offsetWidth + 20), behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  };
  const button = 'grid h-12 w-12 place-items-center rounded-full bg-white/15 transition hover:bg-white/30 disabled:opacity-30';
  return (
    <>
      <ul
        ref={track} onScroll={measure} tabIndex={0} aria-label={label}
        className="no-scrollbar mt-12 flex snap-x snap-mandatory gap-4 overflow-x-auto overscroll-x-contain px-5 [scroll-padding-inline:1.25rem] focus-visible:!outline-offset-[-4px] sm:gap-5 sm:px-8 sm:[scroll-padding-inline:2rem] lg:px-[max(3rem,calc((100vw-80rem)/2+3rem))] lg:[scroll-padding-inline:max(3rem,calc((100vw-80rem)/2+3rem))]"
      >
        {children}
      </ul>
      {!(edge.start && edge.end) && (
        <div className="wrap mt-7 hidden justify-end gap-3 sm:flex">
          <button type="button" onClick={() => go(-1)} disabled={edge.start} aria-label={previous} className={button}><ChevronLeft aria-hidden="true" /></button>
          <button type="button" onClick={() => go(1)} disabled={edge.end} aria-label={next} className={button}><ChevronRight aria-hidden="true" /></button>
        </div>
      )}
    </>
  );
}
