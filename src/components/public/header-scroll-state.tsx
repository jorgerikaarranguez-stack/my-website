"use client";

import { useEffect, useRef } from "react";

/**
 * Marks the site header with data-scrolled once the page is scrolled, so the
 * glass header over the homepage photo turns solid. Renders nothing visible.
 */
export function HeaderScrollState() {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const header = ref.current?.closest("[data-site-header]");
    if (!header) return;
    const update = () => header.toggleAttribute("data-scrolled", window.scrollY > 24);
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);

  return <span ref={ref} hidden />;
}
