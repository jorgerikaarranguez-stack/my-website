"use client";

import { motion } from "motion/react";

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
 * opacity 0): text stays readable even before JavaScript loads. The same element
 * is rendered on server and client (no branching), and for visitors who prefer
 * reduced motion a CSS rule in globals.css ([data-fade-in]) shows it at full
 * opacity with no movement — CSS applies before any script runs.
 */
export function FadeIn({ children, className, delay = 0 }: FadeInProps) {
  return (
    <motion.div
      data-fade-in
      className={className}
      initial={{ opacity: 0.4, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}
