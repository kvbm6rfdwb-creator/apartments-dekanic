import type { PublicApartment, PublicSite } from './publicData';
import { SITE_URL } from './siteUrl';

// Google's own names for the amenities it understands
const AMENITIES: Record<string, string> = {
  ac: 'ac', garden: 'patio', terrace: 'balcony', bbq: 'outdoorGrill', crib: 'crib', fireplace: 'fireplace', heating: 'heating', kitchen: 'kitchen',
  microwave: 'microwave', oven: 'ovenStove', pool: 'pool', tv: 'tv', washer: 'washerDryer', wifi: 'wifi', petFriendly: 'petsAllowed', beachAccess: 'beachAccess',
};

const absolute = (src: string) => (src.startsWith('/') ? SITE_URL + src : src);

/** Google's "vacation rental" format. Only facts from the admin panel; no ratings, because those belong to Google. */
export function vacationRental(apt: PublicApartment, property: PublicSite['property'], locale: string, description: string) {
  const guests = apt.maxGuests + apt.extraGuests;
  return {
    '@context': 'https://schema.org',
    '@type': 'VacationRental',
    '@id': `${SITE_URL}/#${apt.id}`,
    identifier: apt.id,
    additionalType: 'Apartment',
    name: apt.name,
    url: `${SITE_URL}/${locale}/apartments/${apt.slug}`,
    ...(description && { description }),
    ...(apt.images.length > 0 && { image: apt.images.slice(0, 20).map(absolute) }),
    latitude: property.lat.toFixed(5),
    longitude: property.lng.toFixed(5),
    address: {
      '@type': 'PostalAddress', streetAddress: property.address.split(',')[0], addressLocality: 'Baška',
      addressRegion: 'Primorsko-goranska županija', postalCode: '51523', addressCountry: 'HR',
    },
    containsPlace: {
      '@type': 'Accommodation',
      additionalType: 'EntirePlace',
      ...(guests > 0 && { occupancy: { '@type': 'QuantitativeValue', value: guests } }),
      ...(apt.bedrooms > 0 && { numberOfBedrooms: apt.bedrooms }),
      ...(apt.bathrooms > 0 && { numberOfBathroomsTotal: apt.bathrooms }),
      ...(apt.sizeSqm > 0 && { floorSize: { '@type': 'QuantitativeValue', value: apt.sizeSqm, unitCode: 'MTK' } }),
      amenityFeature: Object.entries(AMENITIES).filter(([k]) => apt.amenities.includes(k))
        .map(([, name]) => ({ '@type': 'LocationFeatureSpecification', name, value: true })),
    },
  };
}
