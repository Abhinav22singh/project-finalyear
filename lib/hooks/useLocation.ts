"use client";

import { useEffect, useRef, useState } from "react";
import { MAX_GPS_ACCURACY_M } from "@/lib/config";
import { watchLocation, type LocationError, type LocationFix } from "@/lib/sensors/location";

export type LocationStatus = "off" | "searching" | "low-accuracy" | "ok" | "error";

export interface LocationState {
  fix: LocationFix | null;
  error: LocationError | null;
}

export function locationStatus(active: boolean, state: LocationState): LocationStatus {
  if (!active) return "off";
  if (state.error && !state.fix) return "error";
  if (!state.fix) return "searching";
  return state.fix.accuracyM <= MAX_GPS_ACCURACY_M ? "ok" : "low-accuracy";
}

/**
 * Watches GPS while `active`. `latestFixRef` always holds the newest fix so
 * per-frame code can read it without re-rendering.
 */
export function useLocation(active: boolean, attempt = 0) {
  const [state, setState] = useState<LocationState>({ fix: null, error: null });
  const latestFixRef = useRef<LocationFix | null>(null);

  useEffect(() => {
    if (!active) return;
    return watchLocation(
      (fix) => {
        latestFixRef.current = fix;
        setState({ fix, error: null });
      },
      (error) => setState((previous) => ({ fix: previous.fix, error })),
    );
  }, [active, attempt]);

  return { ...state, status: locationStatus(active, state), latestFixRef };
}
