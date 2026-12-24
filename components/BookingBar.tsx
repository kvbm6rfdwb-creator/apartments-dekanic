"use client";
import { useEffect, useState } from 'react';

/** Keeps "Check availability" in reach. Steps aside for the opening photo, the form and the footer. */
export default function BookingBar({ name, text, label, href }: { name: string; text: string; label: string; href: string }) {
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const blockers = ['booking', 'site-footer', 'contact'].map(id => document.getElementById(id)).filter(Boolean) as HTMLElement[];
    const visible = new Set<Element>();
    let past = false;
    const update = () => setShown(past && visible.size === 0);
    const observer = new IntersectionObserver(entries => {
      entries.forEach(e => (e.isIntersecting ? visible.add(e.target) : visible.delete(e.target)));
      update();
    });
    blockers.forEach(el => observer.observe(el));
    const onScroll = () => {
      const now = window.scrollY > window.innerHeight * 0.6;
      if (now !== past) { past = now; update(); }
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => { observer.disconnect(); window.removeEventListener('scroll', onScroll); };
  }, []);
  return (
    <div
      inert={shown ? undefined : ('' as any)}
      className={`pointer-events-none fixed inset-x-0 bottom-0 z-30 flex justify-center px-3 pb-[max(.75rem,env(safe-area-inset-bottom))] transition-all duration-500 ease-[cubic-bezier(.2,.8,.2,1)] ${shown ? '' : 'invisible translate-y-full opacity-0'}`}
    >
      <div className="pointer-events-auto flex w-full max-w-[34rem] items-center justify-between gap-4 rounded-full bg-white/80 py-2 pl-6 pr-2 shadow-[0_8px_40px_rgba(4,20,31,.22)] ring-1 ring-black/5 backdrop-blur-xl backdrop-saturate-150">
        <p className="min-w-0 leading-tight">
          <span className="block truncate font-semibold tracking-[-.01em]">{name}</span>
          {text && <span className="block text-[.95rem] text-ink-soft">{text}</span>}
        </p>
        <a href={href} className="btn-dark max-w-[58%] shrink-0 !px-5 !text-base sm:!px-7">{label}</a>
      </div>
    </div>
  );
}
