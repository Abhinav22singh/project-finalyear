"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { PixelIcon } from "@/components/ui/PixelIcon";
import { usePlatform } from "@/lib/hooks/usePlatform";

/** Chrome's install prompt event (not in the TS DOM lib yet). */
interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

const DISMISSED_KEY = "pothole:install-dismissed";

function wasDismissed(): boolean {
  try {
    return window.localStorage.getItem(DISMISSED_KEY) === "1";
  } catch {
    return false;
  }
}

/** "Install app" banner for browser visitors. Hidden in the installed PWA and the Android app. */
export function InstallPrompt() {
  const platform = usePlatform();
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(null);

  useEffect(() => {
    const onPrompt = (event: Event) => {
      event.preventDefault();
      if (!wasDismissed()) setDeferred(event as BeforeInstallPromptEvent);
    };
    const onInstalled = () => setDeferred(null);
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  if (platform !== "web" || !deferred) return null;

  const install = async () => {
    await deferred.prompt();
    await deferred.userChoice;
    setDeferred(null);
  };

  const dismiss = () => {
    try {
      window.localStorage.setItem(DISMISSED_KEY, "1");
    } catch {
      // Ignore: the banner just comes back next visit.
    }
    setDeferred(null);
  };

  return (
    <div className="glass flex flex-wrap items-center gap-3 rounded-2xl p-3 pl-4">
      <PixelIcon name="plus" size={16} className="text-accent-soft" />
      <p className="min-w-40 flex-1 text-sm leading-snug text-white/75">Install the app for full-screen detection and offline use.</p>
      <Button variant="ghost" onClick={dismiss}>
        Not now
      </Button>
      <Button onClick={install}>Install</Button>
    </div>
  );
}
