"use client";

import { PLAY_STORE_URL } from "@/lib/config";
import { usePlatform } from "@/lib/hooks/usePlatform";

/** "Get it on Google Play" link. Hidden inside the app or when no store URL is set. */
export function StorePromo() {
  const platform = usePlatform();
  if (platform !== "web" || !PLAY_STORE_URL) return null;

  return (
    <a
      href={PLAY_STORE_URL}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex min-h-11 items-center justify-center rounded-xl px-4 text-[15px] font-medium text-accent-soft hover:bg-white/6"
    >
      Get it on Google Play
    </a>
  );
}
