"use client";

import { motion, useReducedMotion } from "motion/react";

type FadeInProps = {
  children: React.ReactNode;
  className?: string;
  /** Seconds to wait before animating (for gentle staggering). */
  delay?: number;
};

/**
 * Gentle entrance for above-the-fold content (the homepage hero).
 *
 * The server renders the starting state, so it begins partly visible (not at
 * opacity 0): text stays readable even before JavaScript loads. Don't use it
 * for lists or below-the-fold sections. Respects "reduce motion".
 */
export function FadeIn({ children, className, delay = 0 }: FadeInProps) {
  const reduce = useReducedMotion();
  if (reduce) return <div className={className}>{children}</div>;

  return (
    <motion.div
      className={className}
      initial={{ opacity: 0.4, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}
