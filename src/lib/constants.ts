/**
 * Site-wide constants.
 *
 * Abodee covers a single city, so city and province live here instead of being
 * repeated on every property row (see docs/project-plan.md §4.5, 3NF).
 */
/**
 * The site's public address, used for absolute links in share previews.
 * Set NEXT_PUBLIC_SITE_URL for a custom domain; on Vercel the production
 * domain is detected automatically.
 */
export const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL ??
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : "http://localhost:3000");

export const siteConfig = {
  name: "Abodee",
  description:
    "Find boarding houses and rooms for rent in Mati City, Davao Oriental. Compare prices, check availability, and contact landlords directly.",
  city: "Mati City",
  province: "Davao Oriental",
  country: "Philippines",
  currency: "PHP",
  locale: "en-PH",
} as const;
