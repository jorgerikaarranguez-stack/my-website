"use client";

import { motion, useMotionValue, useReducedMotion, useScroll, useSpring, useTransform } from "motion/react";
import { useEffect } from "react";

/** Wall-lamp positions in the render, as % of the image (4 per floor). */
const LAMPS = [
  [29.1, 26.3], [43.2, 26.3], [57.1, 26.3], [71.2, 26.1],
  [29.4, 55.9], [43.2, 55.7], [57.1, 55.7], [71.1, 56.1],
] as const;

const EASE = [0.22, 1, 0.36, 1] as const;

/**
 * Homepage cover: the 3D dormitory render (Blender). Served as a 1x and a
 * 2x WebP so it stays sharp on high-resolution screens. The picture is shifted
 * left by 2.609% so the roof's peak sits under the centred headline (the roof
 * reaches further right over the outside stairs).
 *
 * Motion (all one-time or pointer/scroll driven, nothing loops; off for
 * reduced motion): it rises into place while its shadow spreads, the wall
 * lamps switch on one by one, it follows a mouse pointer slightly, and drifts
 * up a little as the page scrolls. No CSS blur filters (Safari draws them as
 * pale boxes); the shadow and glow are plain gradients.
 */
export function HeroDormitory() {
  const reduce = useReducedMotion();
  const px = useMotionValue(0);
  const py = useMotionValue(0);
  const sx = useSpring(px, { stiffness: 60, damping: 18 });
  const sy = useSpring(py, { stiffness: 60, damping: 18 });
  const shadowX = useTransform(sx, (v) => v * -0.5);
  const { scrollY } = useScroll();
  const drift = useTransform(scrollY, [0, 700], [0, -36]);

  useEffect(() => {
    if (reduce || !window.matchMedia("(pointer: fine)").matches) return;
    const move = (e: PointerEvent) => {
      px.set((e.clientX / window.innerWidth - 0.5) * 24);
      py.set((e.clientY / window.innerHeight - 0.5) * 12);
    };
    window.addEventListener("pointermove", move, { passive: true });
    return () => window.removeEventListener("pointermove", move);
  }, [reduce, px, py]);

  return (
    <div className="relative left-1/2 w-[min(112%,90rem)] -translate-x-1/2">
      {/* Light glow behind the building and its shadow on the page (gradients only, no blur filters). */}
      <div
        aria-hidden
        className="absolute inset-x-[-10%] inset-y-[8%] rounded-[50%] bg-[radial-gradient(closest-side,rgb(230_233_216/0.9),transparent)]"
      />
      <motion.div
        aria-hidden
        className="absolute inset-x-[4%] -bottom-[7%] h-[22%] rounded-[50%] bg-[radial-gradient(closest-side,rgb(64_80_41/0.26),transparent)]"
        style={reduce ? undefined : { x: shadowX }}
        initial={{ opacity: 0, scaleX: 0.6 }}
        animate={{ opacity: 1, scaleX: 1 }}
        transition={{ duration: 1.1, delay: 0.25, ease: EASE }}
      />
      <motion.div style={reduce ? undefined : { y: drift }}>
        <motion.div
          className="relative"
          style={reduce ? undefined : { x: sx, y: sy }}
          initial={{ opacity: 0, y: 44, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 1.1, delay: 0.25, ease: EASE }}
        >
          <div className="relative -translate-x-[2.609%]">
            {/* eslint-disable-next-line @next/next/no-img-element -- pre-sized 1x/2x WebP, sharper than re-encoding */}
            <img
              src="/images/hero-dormitory-1x.webp"
              srcSet="/images/hero-dormitory-1x.webp 1987w, /images/hero-dormitory-2x.webp 3974w"
              sizes="(min-width: 1290px) 1440px, 112vw"
              width={1987}
              height={752}
              alt="A two-storey boarding house with balconies, a front fence and a gate"
              fetchPriority="high"
              decoding="async"
              className="relative h-auto w-full select-none"
              draggable={false}
            />
            {/* The wall lamps switch on one after another once the building has landed. */}
            {LAMPS.map(([x, y], i) => (
              <motion.span
                key={i}
                aria-hidden
                className="pointer-events-none absolute size-[3.2%] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(closest-side,rgb(255_214_140/0.85),rgb(255_190_100/0.25)_55%,transparent)]"
                style={{ left: `${x}%`, top: `${y}%` }}
                initial={{ opacity: 0, scale: 0.4 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.6, delay: 1.35 + i * 0.08, ease: EASE }}
              />
            ))}
          </div>
        </motion.div>
      </motion.div>
    </div>
  );
}
