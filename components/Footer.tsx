import Link from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import type { PublicApartment } from '@/lib/publicData';
import { LogoMark } from './Logo';

export default function Footer({ name, apartments }: { name: string; apartments: PublicApartment[] }) {
  const t = useTranslations('footer');
  const locale = useLocale();
  return (
    <footer id="site-footer" className="on-dark bg-adria-900 py-10 text-white">
      <div className="wrap flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
        <Link href={`/${locale}`} className="flex items-center gap-3 self-start font-serif text-lg"><LogoMark size={32} />{name}</Link>
        <ul className="flex flex-wrap gap-x-7">
          {apartments.map(a => (
            <li key={a.id}>
              <Link href={`/${locale}/apartments/${a.slug}`} className="inline-block py-2.5 underline-offset-4 hover:underline">{a.name}</Link>
            </li>
          ))}
          <li><Link href={`/${locale}/privacy`} className="inline-block py-2.5 underline-offset-4 hover:underline">{t('privacy')}</Link></li>
        </ul>
        <p className="text-white/75">© {new Date().getFullYear()} {name}. {t('rights')}</p>
      </div>
    </footer>
  );
}
