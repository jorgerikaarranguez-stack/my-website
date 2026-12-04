"use client";

import { motion, useMotionValue, useReducedMotion, useScroll, useSpring, useTransform } from "motion/react";
import { ChatCircleTextIcon, HouseLineIcon, MoneyIcon, type Icon } from "@phosphor-icons/react";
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
 * up a little as the page scrolls. A warm sun rises behind it, two clouds
 * drift once, and up to three fact cards (real numbers) pop in around it. No CSS blur filters (Safari draws them as
 * pale boxes); the shadow and glow are plain gradients.
 */
type HeroFact = { icon: "price" | "count" | "chat"; title: string; text: string };

const FACT_ICONS: Record<HeroFact["icon"], Icon> = { price: MoneyIcon, count: HouseLineIcon, chat: ChatCircleTextIcon };

/** Where each floating card sits around the building (computers only). */
const FACT_SPOTS = ["left-[9%] top-[30%]", "right-[9%] top-[10%]", "right-[11%] bottom-[24%]"] as const;

export function HeroDormitory({ facts = [] }: { facts?: HeroFact[] }) {
  const reduce = useReducedMotion();
  const px = useMotionValue(0);
  const py = useMotionValue(0);
  const sx = useSpring(px, { stiffness: 60, damping: 18 });
  const sy = useSpring(py, { stiffness: 60, damping: 18 });
  const shadowX = useTransform(sx, (v) => v * -0.5);
  // Floating cards sit "in front", so they move more than the building (depth).
  const cardX = useTransform(sx, (v) => v * 1.8);
  const cardY = useTransform(sy, (v) => v * 1.8);
  // The sun and clouds sit "behind", so they move less.
  const backX = useTransform(sx, (v) => v * 0.4);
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
      {/* Sky behind the house: a warm sun that rises as the building lands, and two clouds that drift once. */}
      <motion.div aria-hidden className="absolute inset-0" style={reduce ? undefined : { x: backX }}>
        <motion.div
          className="absolute top-[-30%] left-1/2 aspect-square w-[44%] -translate-x-1/2 rounded-full bg-[radial-gradient(closest-side,rgb(255_214_140/0.9),rgb(255_222_170/0.55)_45%,rgb(255_236_205/0.2)_70%,transparent)]"
          initial={{ opacity: 0, y: "30%" }}
          animate={{ opacity: 1, y: "0%" }}
          transition={{ duration: 1.6, delay: 0.35, ease: EASE }}
        />
        <motion.div
          className="absolute top-[4%] left-[8%] h-[13%] w-[22%] rounded-full bg-[radial-gradient(closest-side,rgb(255_255_255/0.95),rgb(255_255_255/0.5)_60%,transparent)]"
          initial={{ opacity: 0, x: "-40%" }}
          animate={{ opacity: 1, x: "25%" }}
          transition={{ opacity: { duration: 1, delay: 0.6 }, x: { duration: 9, delay: 0.6, ease: "easeOut" } }}
        />
        <motion.div
          className="absolute top-[14%] right-[10%] h-[10%] w-[17%] rounded-full bg-[radial-gradient(closest-side,rgb(255_255_255/0.9),rgb(255_255_255/0.45)_60%,transparent)]"
          initial={{ opacity: 0, x: "40%" }}
          animate={{ opacity: 1, x: "-20%" }}
          transition={{ opacity: { duration: 1, delay: 0.8 }, x: { duration: 9, delay: 0.8, ease: "easeOut" } }}
        />
      </motion.div>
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

      {/* Floating fact cards (real numbers from the database), in front of the building. */}
      {facts.length > 0 && (
        <motion.ul
          className="pointer-events-none absolute inset-0 hidden lg:block"
          style={reduce ? undefined : { x: cardX, y: cardY }}
        >
          {facts.slice(0, 3).map((fact, i) => {
            const FactIcon = FACT_ICONS[fact.icon];
            return (
              <motion.li
                key={fact.title}
                className={`absolute ${FACT_SPOTS[i]} flex items-center gap-3 rounded-2xl border border-border/70 bg-card/95 py-2.5 pr-4 pl-2.5 text-left shadow-[0_18px_40px_-18px_rgb(30_36_24/0.45)]`}
                initial={{ opacity: 0, y: 18, scale: 0.85 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ duration: 0.55, delay: 1.9 + i * 0.18, ease: EASE }}
              >
                <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-olive-muted text-olive-strong">
                  <FactIcon className="size-5" aria-hidden />
                </span>
                <span>
                  <span className="block text-sm leading-tight font-bold whitespace-nowrap text-foreground">{fact.title}</span>
                  <span className="block text-xs whitespace-nowrap text-muted-foreground">{fact.text}</span>
                </span>
              </motion.li>
            );
          })}
        </motion.ul>
      )}
    </div>
  );
}
