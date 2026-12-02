"use client";

import { MotionConfig } from "motion/react";

/**
 * App-wide motion settings: every Motion animation follows the visitor's
 * "reduce motion" setting automatically, and uses one gentle easing curve.
 */
export function MotionProvider({ children }: { children: React.ReactNode }) {
  return (
    <MotionConfig reducedMotion="user" transition={{ ease: [0.22, 1, 0.36, 1] }}>
      {children}
    </MotionConfig>
  );
}
