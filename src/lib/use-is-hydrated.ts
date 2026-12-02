"use client";

import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

/**
 * False during server rendering and before React has hydrated the page, true
 * afterwards. Use it to keep controls disabled until their event handlers are
 * attached (otherwise an early interaction, like choosing a file, is lost).
 */
export function useIsHydrated(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
}
