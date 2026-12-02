import { siteConfig } from "@/lib/constants";

const pesoFormatter = new Intl.NumberFormat(siteConfig.locale, {
  style: "currency",
  currency: siteConfig.currency,
  maximumFractionDigits: 0,
});

/** Formats a number as Philippine pesos, e.g. 3500 → "₱3,500". */
export function formatPeso(amount: number): string {
  return pesoFormatter.format(amount);
}
