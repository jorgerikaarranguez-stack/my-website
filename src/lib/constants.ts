/**
 * Site-wide constants.
 *
 * Abodee covers a single city, so city and province live here instead of being
 * repeated on every property row (see docs/project-plan.md §4.5, 3NF).
 */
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
