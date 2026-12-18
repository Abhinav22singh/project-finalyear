import { DEDUPE_RADIUS_M, DEDUPE_WINDOW_MS } from "@/lib/config";

export interface LatLng {
  lat: number;
  lng: number;
}

export interface TimedPoint extends LatLng {
  time: number;
}

const EARTH_RADIUS_M = 6_371_000;

function toRadians(degrees: number): number {
  return (degrees * Math.PI) / 180;
}

/** Great-circle distance between two points, in metres. */
export function haversineMeters(a: LatLng, b: LatLng): number {
  const dLat = toRadians(b.lat - a.lat);
  const dLng = toRadians(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRadians(a.lat)) * Math.cos(toRadians(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_M * Math.asin(Math.min(1, Math.sqrt(h)));
}

/**
 * True when `candidate` is within `radiusM` of a point in `recent`
 * that happened at most `windowMs` before it.
 */
export function isDuplicate(
  candidate: TimedPoint,
  recent: readonly TimedPoint[],
  radiusM: number = DEDUPE_RADIUS_M,
  windowMs: number = DEDUPE_WINDOW_MS,
): boolean {
  return recent.some((point) => {
    const age = candidate.time - point.time;
    return age >= 0 && age <= windowMs && haversineMeters(candidate, point) <= radiusM;
  });
}

/**
 * The current user's recent reports, kept in memory for same-user dedupe.
 * Cross-user dedupe is the backend's job.
 */
export class RecentReports {
  private points: TimedPoint[] = [];

  constructor(
    private readonly radiusM: number = DEDUPE_RADIUS_M,
    private readonly windowMs: number = DEDUPE_WINDOW_MS,
  ) {}

  isDuplicate(candidate: TimedPoint): boolean {
    this.prune(candidate.time);
    return isDuplicate(candidate, this.points, this.radiusM, this.windowMs);
  }

  add(point: TimedPoint): void {
    this.prune(point.time);
    this.points.push(point);
  }

  private prune(now: number): void {
    this.points = this.points.filter((p) => now - p.time <= this.windowMs);
  }
}
