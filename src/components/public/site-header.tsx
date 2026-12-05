import Link from "next/link";

import { HeaderScrollState } from "@/components/public/header-scroll-state";
import { MobileNav } from "@/components/public/mobile-nav";
import { SavedPlaces } from "@/components/public/saved-places";
import { Logo } from "@/components/shared/logo";
import { Button } from "@/components/ui/button";

export const publicNav = [
  { href: "/properties", label: "Browse listings" },
  { href: "/#faq", label: "FAQ" },
  { href: "/register", label: "For landlords" },
];

/**
 * Sticky site header.
 *
 * On pages that start with a full-width photo (the homepage hero, marked with
 * data-photo-hero) it sits clear on top of the photo with white text, then turns solid once the visitor scrolls. The `over-photo:` styles are
 * defined in globals.css, so the right look is there from the first paint.
 */
export function SiteHeader() {
  return (
    <header
      data-site-header
      className="sticky top-0 z-40 border-b border-border/70 bg-background/95 transition-colors duration-300 supports-[backdrop-filter]:bg-background/85 supports-[backdrop-filter]:backdrop-blur over-photo:border-transparent over-photo:bg-transparent over-photo:text-white over-photo:supports-[backdrop-filter]:bg-transparent over-photo:supports-[backdrop-filter]:backdrop-blur-none"
    >
      <HeaderScrollState />
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-6 px-4 sm:px-6">
        <Logo className="over-photo:text-white over-photo:[&_svg]:text-white" />
        <div className="flex items-center gap-1">
          <nav aria-label="Main" className="hidden items-center gap-1 md:flex">
            {publicNav.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="rounded-md px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none over-photo:text-white over-photo:[text-shadow:0_1px_3px_rgb(0_0_0/0.45)] over-photo:hover:bg-white/15"
              >
                {item.label}
              </Link>
            ))}
            <Button
              asChild
              variant="outline"
              size="sm"
              className="ml-2 px-4 over-photo:border-white over-photo:bg-white over-photo:text-foreground over-photo:hover:bg-white/90"
            >
              <Link href="/login">Log in</Link>
            </Button>
          </nav>
          <SavedPlaces className="md:order-first" />
          <MobileNav
            items={publicNav}
            triggerClassName="over-photo:text-white over-photo:hover:bg-white/15 over-photo:hover:text-white"
          />
        </div>
      </div>
    </header>
  );
}
