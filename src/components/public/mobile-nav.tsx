"use client";

import { ListIcon } from "@phosphor-icons/react";
import Link from "next/link";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

export function MobileNav({
  items,
  triggerClassName,
}: {
  items: { href: string; label: string }[];
  triggerClassName?: string;
}) {
  const [open, setOpen] = useState(false);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button variant="ghost" size="icon-lg" className={cn("md:hidden", triggerClassName)} aria-label="Open menu">
          <ListIcon className="size-6" />
        </Button>
      </SheetTrigger>
      <SheetContent side="right" className="w-72 bg-background">
        <SheetHeader>
          <SheetTitle className="font-heading text-xl">Menu</SheetTitle>
        </SheetHeader>
        <nav aria-label="Mobile" className="flex flex-col gap-1 px-4">
          {items.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setOpen(false)}
              className="rounded-md px-3 py-3 text-base font-medium hover:bg-accent"
            >
              {item.label}
            </Link>
          ))}
          <Button asChild className="mt-4 h-11">
            <Link href="/login" onClick={() => setOpen(false)}>
              Log in
            </Link>
          </Button>
        </nav>
      </SheetContent>
    </Sheet>
  );
}
