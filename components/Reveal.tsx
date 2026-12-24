"use client";
import { useEffect } from 'react';
import { usePathname } from 'next/navigation';

/**
 * Brings [data-rise] elements in once, as they enter the screen. Only elements that are
 * still below the screen are held back, so the page is complete without JavaScript.
 */
export default function Reveal() {
  const pathname = usePathname();
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const waiting = [...document.querySelectorAll<HTMLElement>('[data-rise]')]
      .filter(el => el.getBoundingClientRect().top > window.innerHeight * 0.92);
    const observer = new IntersectionObserver(entries => entries.forEach(({ isIntersecting, target }) => {
      if (!isIntersecting) return;
      target.classList.add('rise-go');
      target.classList.remove('rise-wait');
      observer.unobserve(target);
    }), { rootMargin: '0px 0px -8% 0px' });
    waiting.forEach(el => { el.classList.add('rise-wait'); observer.observe(el); });
    return () => { observer.disconnect(); waiting.forEach(el => el.classList.remove('rise-wait')); };
  }, [pathname]);
  return null;
}
