import { useTranslations } from 'next-intl';
import type { PublicSite } from '@/lib/publicData';
import { WhatsAppIcon } from './Logo';

export default function Contact({ property }: { property: PublicSite['property'] }) {
  const t = useTranslations('contact');
  const rows: [string, string, string][] = [
    [t('phone'), property.phone, `tel:${property.phone.replace(/[^+\d]/g, '')}`],
    [t('email'), property.email, `mailto:${property.email}`],
    [t('address'), property.address, `https://www.google.com/maps/search/?api=1&query=${property.lat},${property.lng}`],
  ];
  return (
    <section id="contact" className="section on-dark bg-adria-800 text-white">
      <div className="wrap grid gap-x-12 gap-y-10 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <h2 className="heading">{t('title')}</h2>
          {property.whatsapp && (
            <a href={`https://wa.me/${property.whatsapp}`} target="_blank" rel="noopener noreferrer" className="btn-apricot mt-8 w-full sm:w-auto">
              <WhatsAppIcon /> {t('whatsapp')}
            </a>
          )}
        </div>
        <dl className="lg:col-span-7">
          {rows.map(([label, value, href]) => (
            <div key={label} className="border-t border-white/20 py-5 last:border-b sm:flex sm:items-baseline sm:gap-8">
              <dt className="w-32 shrink-0 text-white/75">{label}</dt>
              <dd className="min-w-0">
                <a href={href} {...(href.startsWith('http') && { target: '_blank', rel: 'noopener noreferrer' })}
                  className="inline-block py-1 font-serif text-[1.35rem] leading-snug [overflow-wrap:anywhere] hover:text-apricot-300 sm:text-3xl">
                  {value}
                </a>
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
