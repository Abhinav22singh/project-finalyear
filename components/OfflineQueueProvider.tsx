"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { useToast } from "@/components/ui/Toast";
import { useOnline } from "@/lib/hooks/useOnline";
import { createReport } from "@/lib/reports/createReport";
import { flushQueue, onQueueChange, queueCount } from "@/lib/reports/offlineQueue";

interface OfflineQueueValue {
  online: boolean;
  /** Reports saved on this device that haven't uploaded yet. */
  queued: number;
}

const OfflineQueueContext = createContext<OfflineQueueValue>({ online: true, queued: 0 });

/** Tracks the offline queue and uploads it when the device is online and signed in. */
export function OfflineQueueProvider({ children }: { children: ReactNode }) {
  const online = useOnline();
  const { auth } = useAuth();
  const { show } = useToast();
  const [queued, setQueued] = useState(0);
  const signedIn = auth.status === "signed-in";

  useEffect(() => {
    let cancelled = false;
    queueCount().then(
      (count) => {
        if (!cancelled) setQueued(count);
      },
      (error: unknown) => console.warn("[offlineQueue] IndexedDB unavailable", error),
    );
    const unsubscribe = onQueueChange(setQueued);
    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!online || !signedIn || queued === 0) return;
    flushQueue((item) => createReport(item.draft, item.userId)).then(
      ({ uploaded }) => {
        if (uploaded > 0) {
          show(`Uploaded ${uploaded} saved ${uploaded === 1 ? "report" : "reports"}.`, "success");
        }
      },
      (error: unknown) => console.warn("[offlineQueue] Flush failed", error),
    );
  }, [online, signedIn, queued, show]);

  return (
    <OfflineQueueContext.Provider value={{ online, queued }}>{children}</OfflineQueueContext.Provider>
  );
}

export function useOfflineQueue(): OfflineQueueValue {
  return useContext(OfflineQueueContext);
}
