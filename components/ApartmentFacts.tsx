import { useTranslations } from 'next-intl';
import type { PublicApartment } from '@/lib/publicData';

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** Label and value pairs. Only facts the owner has filled in. */
export default function ApartmentFacts({ apt, className = '' }: { apt: PublicApartment; className?: string }) {
  const t = useTranslations('apartments');
  const tb = useTranslations('booking');
  const facts: [string, string][] = [];
  if (apt.maxGuests) facts.push([tb('guests'), apt.extraGuests ? `${apt.maxGuests} + ${apt.extraGuests}` : `${apt.maxGuests}`]);
  if (apt.bedrooms) facts.push([t('bedrooms'), `${apt.bedrooms}`]);
  if (apt.bathrooms) facts.push([t('bathrooms'), `${apt.bathrooms}`]);
  if (apt.sizeSqm) facts.push([t('size'), `${apt.sizeSqm} m²`]);
  if (!facts.length) return null;
  return (
    <dl className={className}>
      {facts.map(([label, value]) => (
        <div key={label} className="flex flex-col-reverse justify-end gap-2">
          <dt className="text-lg text-ink-soft">{cap(label)}</dt>
          <dd className="display whitespace-nowrap text-[2.6rem] tabular-nums sm:text-6xl">{value}</dd>
        </div>
      ))}
    </dl>
  );
}
