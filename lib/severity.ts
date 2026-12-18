import { SEVERITY_LOW_MAX_RATIO, SEVERITY_MEDIUM_MAX_RATIO } from "@/lib/config";
import type { Severity } from "@/types/report";

/**
 * Severity from how much of the frame the pothole covers:
 * < 2% low, 2–8% medium, > 8% high.
 */
export function severityFromRatio(ratio: number): Severity {
  if (!Number.isFinite(ratio) || ratio < SEVERITY_LOW_MAX_RATIO) return "low";
  if (ratio <= SEVERITY_MEDIUM_MAX_RATIO) return "medium";
  return "high";
}

export function severityFromArea(boxArea: number, frameArea: number): Severity {
  if (frameArea <= 0) return "low";
  return severityFromRatio(boxArea / frameArea);
}

export const SEVERITY_LABELS: Record<Severity, string> = {
  low: "Low",
  medium: "Medium",
  high: "High",
};

/** Marker / badge colours. Kept here so the map and the UI agree. */
export const SEVERITY_COLORS: Record<Severity, string> = {
  low: "#facc15",
  medium: "#f97316",
  high: "#ef4444",
};
