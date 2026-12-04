"use client";

import { motion, useMotionValue, useReducedMotion, useScroll, useSpring, useTransform, type MotionValue } from "motion/react";
import { useEffect } from "react";

/** Wall-lamp positions in the render, as % of the image (4 per floor). */
const LAMPS = [
  [29.1, 26.3], [43.2, 26.3], [57.1, 26.3], [71.2, 26.1],
  [29.4, 55.9], [43.2, 55.7], [57.1, 55.7], [71.1, 56.1],
] as const;

const EASE = [0.22, 1, 0.36, 1] as const;

/**
 * Homepage cover: the 3D dormitory render (Blender), served as 1x and 2x WebP.
 * Centred by the building on every screen (owner's choice), so both corners
 * of the platform show equally; the roof's peak sits slightly right of centre
 * because the roof reaches further right over the outside stairs. Phones and
 * tablets (under 1280px): 96% wide; computers: up to 112% of the column.
 *
 * Motion: it rises into place once on load. As the page scrolls ("day to
 * dusk", owner's choice) the house stays put, the soft warm glow behind it
 * (already there on load) deepens to amber and its wall lamps switch on one by one (both reverse when
 * scrolling back up); with a mouse it follows the pointer a little. Nothing loops; for reduced motion only the resting glow shows. No CSS blur
 * filters (Safari draws them as pale boxes): shadow and glow are gradients.
 */
export function HeroDormitory() {
  const reduce = useReducedMotion();
  const px = useMotionValue(0);
  const py = useMotionValue(0);
  const sx = useSpring(px, { stiffness: 60, damping: 18 });
  const sy = useSpring(py, { stiffness: 60, damping: 18 });
  const shadowX = useTransform(sx, (v) => v * -0.5);

  const { scrollY } = useScroll();
  const smooth = useSpring(scrollY, { stiffness: 120, damping: 24 });
  // Day to dusk: a soft warm glow is already behind the house on load; as the page
  // scrolls it grows stronger and a deeper amber layer fades in, so the glow darkens.
  const glow = useTransform(smooth, [0, 420], [0.45, 1]);
  const dusk = useTransform(smooth, [0, 420], [0, 1]);

  useEffect(() => {
    if (reduce || !window.matchMedia("(pointer: fine)").matches) return;
    const move = (e: PointerEvent) => {
      px.set((e.clientX / window.innerWidth - 0.5) * 20);
      py.set((e.clientY / window.innerHeight - 0.5) * 10);
    };
    window.addEventListener("pointermove", move, { passive: true });
    return () => window.removeEventListener("pointermove", move);
  }, [reduce, px, py]);

  return (
    <div className="relative left-1/2 w-[96%] -translate-x-1/2 xl:w-[min(112%,90rem)]">
      {/* Light glow behind the building and its shadow on the page (gradients only). */}
      <div
        aria-hidden
        className="absolute inset-x-[-10%] inset-y-[8%] rounded-[50%] bg-[radial-gradient(closest-side,rgb(230_233_216/0.9),transparent)]"
      />
      <motion.div
        aria-hidden
        className="absolute inset-x-[-30%] -inset-y-[55%] rounded-[50%] bg-[radial-gradient(closest-side,rgb(250_178_100/0.75),rgb(252_200_140/0.5)_40%,rgb(255_225_185/0.22)_70%,transparent)]"
        style={{ opacity: reduce ? 0.45 : glow }}
      />
      <motion.div
        aria-hidden
        className="absolute inset-x-[-20%] -inset-y-[35%] rounded-[50%] bg-[radial-gradient(closest-side,rgb(214_118_44/0.55),rgb(226_146_70/0.32)_45%,rgb(236_170_100/0.12)_72%,transparent)]"
        style={{ opacity: reduce ? 0 : dusk }}
      />
      <motion.div
        aria-hidden
        className="absolute inset-x-[4%] -bottom-[7%] h-[22%] rounded-[50%] bg-[radial-gradient(closest-side,rgb(64_80_41/0.26),transparent)]"
        style={reduce ? undefined : { x: shadowX }}
        initial={{ opacity: 0, scaleX: 0.6 }}
        animate={{ opacity: 1, scaleX: 1 }}
        transition={{ duration: 1.1, delay: 0.25, ease: EASE }}
      />
      <div>
        <motion.div
          className="relative"
          style={reduce ? undefined : { x: sx, y: sy }}
          initial={{ opacity: 0, y: 44, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 1.1, delay: 0.25, ease: EASE }}
        >
          <div className="relative">
            {/* eslint-disable-next-line @next/next/no-img-element -- pre-sized 1x/2x WebP, sharper than re-encoding */}
            <img
              src="/images/hero-dormitory-1x.webp"
              srcSet="/images/hero-dormitory-1x.webp 1972w, /images/hero-dormitory-2x.webp 3944w"
              sizes="(min-width: 1290px) 1440px, (min-width: 1280px) 112vw, 96vw"
              width={1972}
              height={742}
              alt="A two-storey boarding house with balconies, a front fence and a gate"
              fetchPriority="high"
              decoding="async"
              className="relative h-auto w-full select-none"
              draggable={false}
            />
            {LAMPS.map(([x, y], i) => (
              <Lamp key={i} x={x} y={y} index={i} scroll={smooth} still={!!reduce} />
            ))}
          </div>
        </motion.div>
      </div>
    </div>
  );
}

/** One wall lamp's warm glow: switches on as the page scrolls (all on, softly, for reduced motion). */
function Lamp({ x, y, index, scroll, still }: { x: number; y: number; index: number; scroll: MotionValue<number>; still: boolean }) {
  const start = 40 + index * 32;
  const opacity = useTransform(scroll, [start, start + 60], [0, 1]);
  const size = useTransform(scroll, [start, start + 60], [0.4, 1]);
  return (
    <motion.span
      aria-hidden
      className="pointer-events-none absolute size-[3.2%] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(closest-side,rgb(255_214_140/0.9),rgb(255_190_100/0.3)_55%,transparent)]"
      style={{ left: `${x}%`, top: `${y}%`, ...(still ? { opacity: 0.8 } : { opacity, scale: size }) }}
    />
  );
}
