import type { PotholeReport } from "@/types/report";

export type Platform = PotholeReport["platform"];

const SOURCE_KEY = "pothole:source";

function readSourceParam(): Platform | null {
  const source = new URLSearchParams(window.location.search).get("source");
  return source === "twa" || source === "pwa" ? source : null;
}

function safeSessionGet(): string | null {
  try {
    return window.sessionStorage.getItem(SOURCE_KEY);
  } catch {
    return null;
  }
}

function safeSessionSet(value: Platform): void {
  try {
    window.sessionStorage.setItem(SOURCE_KEY, value);
  } catch {
    // Storage can be blocked (private mode); the URL param still works for this page.
  }
}

function isStandaloneDisplay(): boolean {
  const iosStandalone = (window.navigator as Navigator & { standalone?: boolean }).standalone;
  return window.matchMedia("(display-mode: standalone)").matches || iosStandalone === true;
}

/**
 * Where the app is running:
 * - "twa": the Android app (opened with ?source=twa)
 * - "pwa": installed from the browser (?source=pwa start_url, or standalone display)
 * - "web": a normal browser tab
 * The ?source= value is kept in sessionStorage so it survives in-app navigation.
 */
export function detectPlatform(): Platform {
  if (typeof window === "undefined") return "web";

  const fromUrl = readSourceParam();
  if (fromUrl) safeSessionSet(fromUrl);

  const stored = fromUrl ?? safeSessionGet();
  if (stored === "twa") return "twa";
  if (stored === "pwa" || isStandaloneDisplay()) return "pwa";
  return "web";
}

/** True inside the Android (TWA) app. */
export function isNativeApp(): boolean {
  return detectPlatform() === "twa";
}

/** True when running as an installed app (TWA or PWA): hide install / store promos. */
export function isInstalledApp(): boolean {
  return detectPlatform() !== "web";
}
