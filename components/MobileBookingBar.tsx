"use client";
import { useEffect, useState } from 'react';

/** Keeps the request button in reach on phones. Steps aside while the form is on screen. */
export default function MobileBookingBar({ text, label }: { text: string; label: string }) {
  const [hidden, setHidden] = useState(false);
  useEffect(() => {
    const targets = ['booking', 'site-footer'].map(id => document.getElementById(id)).filter(Boolean) as HTMLElement[];
    const visible = new Set<Element>();
    const observer = new IntersectionObserver(entries => {
      entries.forEach(e => (e.isIntersecting ? visible.add(e.target) : visible.delete(e.target)));
      setHidden(visible.size > 0);
    });
    targets.forEach(el => observer.observe(el));
    return () => observer.disconnect();
  }, []);
  return (
    <div className={`fixed inset-x-0 bottom-0 z-30 flex items-center justify-between gap-4 border-t border-karst-200 bg-white px-5 pb-[max(.75rem,env(safe-area-inset-bottom))] pt-3 transition-transform duration-300 lg:hidden ${hidden ? 'invisible translate-y-full' : ''}`}>
      <p className="font-serif text-lg leading-tight">{text}</p>
      <a href="#booking" className="btn-dark max-w-[62%] shrink-0 !px-5">{label}</a>
    </div>
  );
}
