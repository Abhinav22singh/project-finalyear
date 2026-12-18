"use client";

import { useEffect } from "react";

/**
 * Registers /service-worker.js in production builds.
 * In development it is skipped (it would cache hot-reloaded files) unless the
 * URL has ?sw=1, which is handy for testing offline mode with `npm run dev`.
 */
export function ServiceWorkerRegister() {
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    const forced = new URLSearchParams(window.location.search).get("sw") === "1";
    if (process.env.NODE_ENV !== "production" && !forced) return;

    navigator.serviceWorker
      .register("/service-worker.js", { scope: "/", updateViaCache: "none" })
      .catch((error: unknown) => console.warn("[sw] Registration failed", error));
  }, []);

  return null;
}
