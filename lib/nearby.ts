/** Travel times shown in the Location section. Edited in the admin panel under Property Info. */
export type TravelMode = 'walk' | 'drive';
export interface NearbyPlace { key?: NearbyKey; label: string; minutes: number; mode: TravelMode }

export const NEARBY_KEYS = ['supermarket', 'beach', 'ferry', 'airport'] as const;
export type NearbyKey = (typeof NEARBY_KEYS)[number];

// Google Maps routes from Skopalj 19, December 2026. The car ferry to Rab sails from Valbiska.
export const DEFAULT_NEARBY: NearbyPlace[] = [
  { key: 'supermarket', label: 'Supermarket', minutes: 3, mode: 'walk' },
  { key: 'beach', label: 'Baška beach', minutes: 14, mode: 'walk' },
  { key: 'ferry', label: 'Car ferry to Rab (Valbiska)', minutes: 38, mode: 'drive' },
  { key: 'airport', label: 'Rijeka Airport', minutes: 45, mode: 'drive' },
];

export function toNearby(value: unknown): NearbyPlace[] {
  if (!Array.isArray(value)) return DEFAULT_NEARBY;
  return value
    .map((n: any) => ({
      ...(NEARBY_KEYS.includes(n?.key) && { key: n.key as NearbyKey }),
      label: String(n?.label || '').trim().slice(0, 80),
      minutes: Math.round(Number(n?.minutes)) || 0,
      mode: n?.mode === 'drive' ? 'drive' as const : 'walk' as const,
    }))
    .filter(n => n.label && n.minutes > 0);
}
