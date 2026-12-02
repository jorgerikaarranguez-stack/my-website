import Link from "next/link";

import { MobileNav } from "@/components/public/mobile-nav";
import { Logo } from "@/components/shared/logo";
import { Button } from "@/components/ui/button";

export const publicNav = [
  { href: "/properties", label: "Browse listings" },
  { href: "/#how-it-works", label: "How it works" },
  { href: "/register", label: "For landlords" },
];

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-border/70 bg-background/90 backdrop-blur supports-[backdrop-filter]:bg-background/75">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-6 px-4 sm:px-6">
        <Logo />
        <nav aria-label="Main" className="hidden items-center gap-1 md:flex">
          {publicNav.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="rounded-md px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
            >
              {item.label}
            </Link>
          ))}
          <Button asChild variant="outline" className="ml-2 h-9 px-4">
            <Link href="/login">Log in</Link>
          </Button>
        </nav>
        <MobileNav items={publicNav} />
      </div>
    </header>
  );
}
