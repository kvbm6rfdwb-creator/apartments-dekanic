import Link from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import type { PublicApartment } from '@/lib/publicData';
import { GUIDE_TOPICS, guideLocale } from '@/lib/guide';
import { LogoMark } from './Logo';

export default function Footer({ name, apartments }: { name: string; apartments: PublicApartment[] }) {
  const t = useTranslations();
  const locale = useLocale();
  const guide = guideLocale(locale);
  const links: [string, string][] = [
    ...apartments.map(a => [a.name, `/${locale}/apartments/${a.slug}`] as [string, string]),
    ...GUIDE_TOPICS.map(g => [t(`guide.${g.key}`), `/${guide}/baska/${g.slug}`] as [string, string]),
    [t('footer.legal'), `/${locale}/legal`],
    [t('footer.privacy'), `/${locale}/privacy`],
  ];
  return (
    <footer id="site-footer" className="on-dark bg-adria-900 pb-28 pt-10 text-white">
      <div className="wrap flex flex-col gap-6 border-t border-white/20 pt-10">
        <Link href={`/${locale}`} className="flex items-center gap-3 self-start text-lg font-semibold tracking-[-.02em]"><LogoMark size={32} />{name}</Link>
        <ul className="flex flex-wrap gap-x-7">
          {links.map(([label, href]) => (
            <li key={href}><Link href={href} className="inline-block py-2.5 underline-offset-4 hover:underline">{label}</Link></li>
          ))}
        </ul>
        <p className="text-white/75">© {new Date().getFullYear()} {name}. {t('footer.rights')}</p>
      </div>
    </footer>
  );
}
