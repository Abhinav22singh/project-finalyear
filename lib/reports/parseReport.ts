import type { PotholeReport, Severity } from "@/types/report";

const SEVERITIES: readonly Severity[] = ["low", "medium", "high"];
const PLATFORMS: readonly PotholeReport["platform"][] = ["web", "pwa", "twa"];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

/** Timestamps may be numbers or Firestore Timestamps (set by the backend). */
function toMillis(value: unknown): number | null {
  if (isNumber(value)) return value;
  if (isRecord(value) && typeof value.toMillis === "function") {
    const millis: unknown = (value.toMillis as () => unknown)();
    return isNumber(millis) ? millis : null;
  }
  return null;
}

/** Validates a Firestore document into a PotholeReport. Returns null if it doesn't fit. */
export function parseReport(id: string, data: unknown): PotholeReport | null {
  if (!isRecord(data)) return null;
  const createdAt = toMillis(data.createdAt);
  if (
    typeof data.userId !== "string" ||
    !isNumber(data.lat) ||
    !isNumber(data.lng) ||
    createdAt === null
  ) {
    return null;
  }

  const severity = SEVERITIES.includes(data.severity as Severity)
    ? (data.severity as Severity)
    : "low";
  const platform = PLATFORMS.includes(data.platform as PotholeReport["platform"])
    ? (data.platform as PotholeReport["platform"])
    : "web";

  const report: PotholeReport = {
    id,
    userId: data.userId,
    lat: data.lat,
    lng: data.lng,
    accuracyM: isNumber(data.accuracyM) ? data.accuracyM : 0,
    confidence: isNumber(data.confidence) ? data.confidence : 0,
    severity,
    confirmed: data.confirmed === true,
    source: data.source === "manual" ? "manual" : "auto",
    status: data.status === "fixed" ? "fixed" : "open",
    createdAt,
    platform,
  };
  if (typeof data.imageUrl === "string" && data.imageUrl.startsWith("https://")) {
    report.imageUrl = data.imageUrl;
  }
  return report;
}
