"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { requestMotionPermission, watchJolts, type MotionPermission } from "@/lib/sensors/motion";

export type MotionState = MotionPermission | "unknown";

/**
 * Accelerometer jolts for sensor fusion. Call `request()` from a user tap
 * (required on iOS); jolts are reported while `active` and permission is granted.
 */
export function useMotion(active: boolean, onJolt: (time: number) => void) {
  const [permission, setPermission] = useState<MotionState>("unknown");
  const onJoltRef = useRef(onJolt);

  useEffect(() => {
    onJoltRef.current = onJolt;
  }, [onJolt]);

  const request = useCallback(async () => {
    const result = await requestMotionPermission();
    setPermission(result);
    return result;
  }, []);

  useEffect(() => {
    if (!active || permission !== "granted") return;
    return watchJolts((time) => onJoltRef.current(time));
  }, [active, permission]);

  return { permission, request };
}
