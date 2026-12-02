"use client";

import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";

/**
 * Phone-only bar at the bottom of a listing: the starting price and a button
 * that jumps to the inquiry form. It steps aside while the form itself is on
 * screen, so it never covers what the visitor is typing.
 */
export function MobileInquiryBar({ price, targetId }: { price: React.ReactNode; targetId: string }) {
  const [formVisible, setFormVisible] = useState(false);

  useEffect(() => {
    const target = document.getElementById(targetId);
    if (!target || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(([entry]) => setFormVisible(entry.isIntersecting), { threshold: 0.1 });
    observer.observe(target);
    return () => observer.disconnect();
  }, [targetId]);

  return (
    <div
      className="fixed inset-x-0 bottom-0 z-30 border-t bg-card/95 px-4 py-3 transition-transform duration-200 supports-[backdrop-filter]:bg-card/90 supports-[backdrop-filter]:backdrop-blur lg:hidden data-[hidden=true]:translate-y-full motion-reduce:transition-none"
      data-hidden={formVisible}
      aria-hidden={formVisible}
    >
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4">
        <div className="min-w-0">{price}</div>
        <Button asChild tabIndex={formVisible ? -1 : undefined}>
          <a href={`#${targetId}`}>Send an inquiry</a>
        </Button>
      </div>
    </div>
  );
}
