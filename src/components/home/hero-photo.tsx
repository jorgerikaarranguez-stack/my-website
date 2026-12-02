"use client";

import { motion } from "motion/react";
import Image from "next/image";

/** The hero photograph settles from a slight zoom once on load (transform only; still under reduced motion). */
export function HeroPhoto({ src, alt }: { src: string; alt: string }) {
  return (
    <motion.div
      className="absolute inset-0"
      initial={{ scale: 1.06 }}
      animate={{ scale: 1 }}
      transition={{ duration: 1.4, ease: [0.22, 1, 0.36, 1] }}
    >
      <Image src={src} alt={alt} fill priority sizes="100vw" className="object-cover object-[50%_35%]" />
    </motion.div>
  );
}
