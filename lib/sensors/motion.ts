import { JOLT_COOLDOWN_MS, JOLT_THRESHOLD } from "@/lib/config";

export type MotionPermission = "granted" | "denied" | "unsupported";

/** iOS 13+ exposes DeviceMotionEvent.requestPermission(); other platforms don't. */
interface DeviceMotionEventWithPermission {
  requestPermission?: () => Promise<"granted" | "denied">;
}

export function isMotionSupported(): boolean {
  return typeof window !== "undefined" && "DeviceMotionEvent" in window;
}

/**
 * Asks for motion access where the platform requires it.
 * On iOS this MUST be called from a user tap (e.g. the "Start detection" button).
 */
export async function requestMotionPermission(): Promise<MotionPermission> {
  if (!isMotionSupported()) return "unsupported";
  const ctor = window.DeviceMotionEvent as unknown as DeviceMotionEventWithPermission;
  if (typeof ctor.requestPermission !== "function") return "granted";
  try {
    return (await ctor.requestPermission()) === "granted" ? "granted" : "denied";
  } catch {
    return "denied";
  }
}

/**
 * True when vertical acceleration changed by more than `threshold` m/s²
 * between two samples. Phones are held upright in a mount, so "vertical"
 * is the device z axis when lying flat and y when upright: use the larger change.
 */
export function isJolt(
  previous: { y: number; z: number },
  current: { y: number; z: number },
  threshold: number = JOLT_THRESHOLD,
): boolean {
  const change = Math.max(Math.abs(current.z - previous.z), Math.abs(current.y - previous.y));
  return change > threshold;
}

/** Listens for jolts. Returns a function that stops listening. */
export function watchJolts(
  onJolt: (time: number) => void,
  threshold: number = JOLT_THRESHOLD,
): () => void {
  if (!isMotionSupported()) return () => {};

  let previous: { y: number; z: number } | null = null;
  let lastJolt = 0;

  const handler = (event: DeviceMotionEvent) => {
    const a = event.accelerationIncludingGravity ?? event.acceleration;
    if (!a || a.y === null || a.z === null) return;
    const current = { y: a.y, z: a.z };
    const now = Date.now();
    if (previous && now - lastJolt > JOLT_COOLDOWN_MS && isJolt(previous, current, threshold)) {
      lastJolt = now;
      onJolt(now);
    }
    previous = current;
  };

  window.addEventListener("devicemotion", handler);
  return () => window.removeEventListener("devicemotion", handler);
}
