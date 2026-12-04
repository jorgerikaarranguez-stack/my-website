"use client";

import { motion } from "motion/react";
import Image from "next/image";

/**
 * Homepage cover: the 3D dormitory render (built and rendered in Blender, see
 * docs). The roof reaches further right to cover the outside stairs, so the
 * picture is shifted left by 2.609% of its width: that puts the roof's peak
 * exactly under the centred headline. It rises gently into place once on load
 * (transform only; shown in place for visitors who prefer reduced motion).
 */
export function HeroDormitory() {
  return (
    <div className="relative left-1/2 w-[min(112%,90rem)] -translate-x-1/2">
      {/* Soft olive ground shadow and a light glow behind, so it sits on the page. */}
      <div
        aria-hidden
        className="absolute inset-x-[6%] -bottom-[2%] h-[22%] rounded-[50%] bg-[radial-gradient(ellipse_at_center,rgb(64_80_41/0.22),transparent_70%)] blur-[18px]"
      />
      <div
        aria-hidden
        className="absolute inset-x-[-10%] inset-y-[8%] -z-10 rounded-[50%] bg-[radial-gradient(ellipse_at_center,rgb(230_233_216/0.9),transparent_68%)]"
      />
      <motion.div
        initial={{ y: 24, opacity: 0.6 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 1.2, ease: [0.22, 1, 0.36, 1] }}
      >
        <Image
          src="/images/hero-dormitory.webp"
          alt="A two-storey boarding house with balconies, a front fence and a gate"
          width={1974}
          height={744}
          priority
          sizes="(min-width: 1440px) 1440px, 112vw"
          className="relative h-auto w-full -translate-x-[2.609%] drop-shadow-[0_18px_22px_rgb(30_36_24/0.18)]"
        />
      </motion.div>
    </div>
  );
}
