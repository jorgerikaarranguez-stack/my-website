import Link from "next/link";

import { Logo } from "@/components/shared/logo";
import { siteConfig } from "@/lib/constants";

export function SiteFooter() {
  return (
    <footer className="mt-auto bg-sidebar text-sidebar-foreground">
      <div className="mx-auto grid w-full max-w-6xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-[2fr_1fr_1fr]">
        <div className="space-y-3">
          <Logo inverted />
          <p className="max-w-sm text-sm text-sidebar-foreground/80">
            Boarding houses and rooms for rent in {siteConfig.city}, {siteConfig.province}. Browse freely — no
            account needed — and message landlords directly.
          </p>
        </div>
        <FooterColumn
          title="Renters"
          links={[
            { href: "/properties", label: "Browse listings" },
            { href: "/#faq", label: "Questions (FAQ)" },
          ]}
        />
        <FooterColumn
          title="Landlords"
          links={[
            { href: "/register", label: "List your property" },
            { href: "/login", label: "Landlord log in" },
          ]}
        />
      </div>
      <div className="border-t border-sidebar-border">
        <p className="mx-auto w-full max-w-6xl px-4 py-5 text-xs text-sidebar-foreground/75 sm:px-6">
          © {2026} {siteConfig.name}. Abodee lists boarding houses only; rent and deposits are arranged directly with landlords.
        </p>
      </div>
    </footer>
  );
}

function FooterColumn({ title, links }: { title: string; links: { href: string; label: string }[] }) {
  return (
    <div>
      <h2 className="text-sm font-semibold text-sidebar-primary">{title}</h2>
      <ul className="mt-3 space-y-2 text-sm">
        {links.map((link) => (
          <li key={link.href}>
            <Link href={link.href} className="text-sidebar-foreground/85 hover:text-sidebar-foreground hover:underline">
              {link.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
