"use client";

import { useSyncExternalStore } from "react";

/** A place a visitor saved with the heart. Kept only in this browser (no account needed). */
export type SavedPlace = {
  slug: string;
  name: string;
  barangay: string;
  photo: string | null;
  price: string;
};

const KEY = "abodee:saved";
const EVENT = "abodee:saved-change";
const EMPTY: SavedPlace[] = [];
let cache: { raw: string | null; list: SavedPlace[] } = {
  raw: null,
  list: EMPTY,
};

function read(): SavedPlace[] {
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(KEY);
  } catch {
    return EMPTY;
  }
  if (raw === cache.raw) return cache.list;
  let list: SavedPlace[] = EMPTY;
  try {
    const parsed = raw ? JSON.parse(raw) : [];
    list = Array.isArray(parsed)
      ? parsed.filter((p) => p && typeof p.slug === "string")
      : EMPTY;
  } catch {
    list = EMPTY;
  }
  cache = { raw, list };
  return list;
}

function write(list: SavedPlace[]) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(list));
  } catch {
    // Private mode or storage blocked: saving just doesn't stick.
  }
  window.dispatchEvent(new Event(EVENT));
}

function subscribe(onChange: () => void) {
  window.addEventListener(EVENT, onChange);
  window.addEventListener("storage", onChange); // other tabs
  return () => {
    window.removeEventListener(EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

export function useSavedPlaces(): SavedPlace[] {
  return useSyncExternalStore(subscribe, read, () => EMPTY);
}

export function toggleSaved(place: SavedPlace): boolean {
  const list = read();
  const exists = list.some((p) => p.slug === place.slug);
  write(
    exists
      ? list.filter((p) => p.slug !== place.slug)
      : [place, ...list].slice(0, 50),
  );
  return !exists;
}

export function removeSaved(slug: string) {
  write(read().filter((p) => p.slug !== slug));
}
