"use client";

import { useSyncExternalStore } from "react";
import { detectPlatform, type Platform } from "@/lib/platform-detect";

function subscribe(callback: () => void): () => void {
  const query = window.matchMedia("(display-mode: standalone)");
  query.addEventListener("change", callback);
  return () => query.removeEventListener("change", callback);
}

/**
 * Current platform from lib/platform-detect. Renders as "web" on the server
 * and updates after hydration, so there is no hydration mismatch.
 */
export function usePlatform(): Platform {
  return useSyncExternalStore(subscribe, detectPlatform, () => "web");
}
