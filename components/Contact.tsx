import { useTranslations } from 'next-intl';
import type { PublicSite } from '@/lib/publicData';
import Photo from './Photo';
import { WhatsAppIcon } from './Logo';

export default function Contact({ property, photo }: { property: PublicSite['property']; photo: string }) {
  const t = useTranslations('contact');
  const rows: [string, string, string][] = [
    [t('phone'), property.phone, `tel:${property.phone.replace(/[^+\d]/g, '')}`],
    [t('email'), property.email, `mailto:${property.email}`],
    [t('address'), property.address, `https://www.google.com/maps/search/?api=1&query=${property.lat},${property.lng}`],
  ];
  return (
    <section id="contact" className="on-dark relative overflow-hidden bg-adria-900 text-white">
      <Photo src={photo} alt="" fill sizes="100vw" className="object-cover object-[50%_62%]" />
      <div className="absolute inset-0 bg-[linear-gradient(to_bottom,rgba(4,20,31,.35)_0,rgba(4,20,31,.6)_45%,rgba(4,20,31,.96)_100%)]" />
      <div className="wrap relative flex min-h-[100svh] flex-col items-center justify-end pb-20 pt-40 text-center lg:pb-28">
        <h2 data-rise className="heading lg:!text-8xl">{t('title')}</h2>
        {property.whatsapp && (
          <a href={`https://wa.me/${property.whatsapp}`} target="_blank" rel="noopener noreferrer" className="btn-light mt-9"><WhatsAppIcon /> {t('whatsapp')}</a>
        )}
        <dl className="mt-14 grid w-full gap-7 lg:mt-20 lg:grid-cols-3">
          {rows.map(([label, value, href]) => (
            <div key={label}>
              <dt className="text-white/80">{label}</dt>
              <dd>
                <a href={href} {...(href.startsWith('http') && { target: '_blank', rel: 'noopener noreferrer' })}
                  className="inline-block py-1.5 text-xl font-semibold leading-snug tracking-[-.015em] underline-offset-4 [overflow-wrap:anywhere] hover:underline xl:text-2xl">{value}</a>
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
