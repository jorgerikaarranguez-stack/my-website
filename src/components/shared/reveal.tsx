"use client";

import { motion, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";

type RevealProps = {
  children: React.ReactNode;
  className?: string;
  /** Seconds to wait before animating — used to stagger cards in a list. */
  delay?: number;
  /** Position in a list: adds a small stagger (usable from server components). */
  index?: number;
  as?: "div" | "li" | "section";
};

/**
 * Fades and lifts content in as it scrolls into view — once, in 0.45s.
 *
 * Built so content is NEVER hidden by accident:
 *  - The server renders it fully visible (works without JavaScript, for search
 *    engines and link previews).
 *  - Only content that starts below the screen is hidden, after the page has
 *    loaded, and only until it scrolls into view.
 *  - Visitors who prefer reduced motion see everything immediately.
 * Only opacity and position are animated (cheap for the browser).
 */
export function Reveal({ children, className, delay = 0, index, as = "div" }: RevealProps) {
  const totalDelay = delay + (index === undefined ? 0 : staggerDelay(index));
  const ref = useRef<HTMLElement>(null);
  const reduce = useReducedMotion();
  const [phase, setPhase] = useState<"visible" | "waiting" | "entering">("visible");

  useEffect(() => {
    const el = ref.current;
    if (!el || reduce || typeof IntersectionObserver === "undefined") return;
    // Already on screen at load: leave it alone (no flash).
    if (el.getBoundingClientRect().top < window.innerHeight * 0.92) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setPhase("entering");
          observer.disconnect();
        }
      },
      { rootMargin: "0px 0px -8% 0px" },
    );
    // Hide it now that we know it is below the screen and will be revealed.
    const frame = requestAnimationFrame(() => setPhase((p) => (p === "visible" ? "waiting" : p)));
    observer.observe(el);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [reduce]);

  const Component = motion[as];
  return (
    <Component
      ref={ref as never}
      data-reveal
      className={className}
      initial={false}
      animate={phase === "waiting" ? { opacity: 0, y: 14 } : { opacity: 1, y: 0 }}
      transition={phase === "entering" ? { duration: 0.45, delay: totalDelay } : { duration: 0 }}
    >
      {children}
    </Component>
  );
}

/** Delay for the n-th item of a list, so items appear one after another (max 6 steps). */
export const staggerDelay = (index: number) => Math.min(index, 6) * 0.06;
