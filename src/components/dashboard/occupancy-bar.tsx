"use client";

import { motion } from "motion/react";

/**
 * Thin occupancy bar. It fills from the left once when the page opens, so the
 * number reads as a quantity (only transform is animated; reduced motion shows
 * it full at once through MotionProvider).
 */
export function OccupancyBar({ occupied, total }: { occupied: number; total: number }) {
  const share = total ? occupied / total : 0;
  return (
    <div aria-hidden className="mt-2 h-2 overflow-hidden rounded-full bg-muted">
      <motion.div
        className="h-full origin-left rounded-full bg-olive"
        style={{ width: `${Math.round(share * 100)}%` }}
        initial={{ scaleX: 0 }}
        animate={{ scaleX: 1 }}
        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1], delay: 0.1 }}
      />
    </div>
  );
}
