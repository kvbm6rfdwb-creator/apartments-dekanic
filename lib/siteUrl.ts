/** Address used in canonical links, the sitemap and social previews. */
export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL && `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`) ||
  'https://dekanic-apartments.vercel.app'
).replace(/\/$/, '');
