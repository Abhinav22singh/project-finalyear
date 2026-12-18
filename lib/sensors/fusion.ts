import { FUSION_RADIUS_M, FUSION_WINDOW_MS } from "@/lib/config";
import { haversineMeters, type TimedPoint } from "@/lib/reports/dedupe";

/**
 * A camera detection is "confirmed" when a jolt happened within
 * 3 s (before or after) and 15 m of it.
 */
export function isConfirmedByJolt(
  detection: TimedPoint,
  jolts: readonly TimedPoint[],
  windowMs: number = FUSION_WINDOW_MS,
  radiusM: number = FUSION_RADIUS_M,
): boolean {
  return jolts.some(
    (jolt) =>
      Math.abs(jolt.time - detection.time) <= windowMs &&
      haversineMeters(jolt, detection) <= radiusM,
  );
}
