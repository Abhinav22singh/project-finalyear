"use client";

import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import { CONF_THRESHOLD, FUSION_WINDOW_MS } from "@/lib/config";
import type { FrameInfo } from "@/lib/hooks/useDetector";
import type { Detection } from "@/lib/model/postprocess";
import type { Platform } from "@/lib/platform-detect";
import { RecentReports, type TimedPoint } from "@/lib/reports/dedupe";
import { captureJpeg } from "@/lib/reports/snapshot";
import { submitReport, type SubmitOutcome } from "@/lib/reports/submitReport";
import { isConfirmedByJolt } from "@/lib/sensors/fusion";
import { isUsableFix, type LocationFix } from "@/lib/sensors/location";
import { severityFromArea } from "@/lib/severity";
import type { Severity } from "@/types/report";

export type ReportEvent =
  | { kind: "reported"; outcome: SubmitOutcome; severity: Severity; confirmed: boolean; time: number }
  | { kind: "no-gps"; time: number }
  | { kind: "failed"; time: number };

export interface ReporterCounts {
  uploaded: number;
  queued: number;
}

interface UseAutoReporterOptions {
  userId: string;
  platform: Platform;
  videoRef: RefObject<HTMLVideoElement | null>;
  latestFixRef: RefObject<LocationFix | null>;
  onEvent?: (event: ReportEvent) => void;
}

const JOLT_HISTORY_MS = FUSION_WINDOW_MS * 4;
const NO_GPS_NOTICE_INTERVAL_MS = 10_000;

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Turns detections into reports:
 * threshold → accurate GPS → same-user dedupe → severity → snapshot →
 * wait for a possible jolt (fusion) → upload or queue offline.
 */
export function useAutoReporter({
  userId,
  platform,
  videoRef,
  latestFixRef,
  onEvent,
}: UseAutoReporterOptions) {
  const [counts, setCounts] = useState<ReporterCounts>({ uploaded: 0, queued: 0 });
  const recentRef = useRef(new RecentReports());
  const joltsRef = useRef<TimedPoint[]>([]);
  const lastNoGpsNoticeRef = useRef(0);
  const onEventRef = useRef(onEvent);

  useEffect(() => {
    onEventRef.current = onEvent;
  }, [onEvent]);

  /** Record a jolt at the current position (ignored without a usable GPS fix). */
  const recordJolt = useCallback(
    (time: number) => {
      const fix = latestFixRef.current;
      if (!isUsableFix(fix, time)) return;
      joltsRef.current = [
        ...joltsRef.current.filter((jolt) => time - jolt.time <= JOLT_HISTORY_MS),
        { lat: fix.lat, lng: fix.lng, time },
      ];
    },
    [latestFixRef],
  );

  const handleDetections = useCallback(
    (detections: Detection[], frame: FrameInfo) => {
      const best = detections.reduce<Detection | null>(
        (top, d) => (d.score >= CONF_THRESHOLD && (!top || d.score > top.score) ? d : top),
        null,
      );
      if (!best) return;

      const fix = latestFixRef.current;
      if (!isUsableFix(fix, frame.time)) {
        if (frame.time - lastNoGpsNoticeRef.current > NO_GPS_NOTICE_INTERVAL_MS) {
          lastNoGpsNoticeRef.current = frame.time;
          onEventRef.current?.({ kind: "no-gps", time: frame.time });
        }
        return;
      }

      const point: TimedPoint = { lat: fix.lat, lng: fix.lng, time: frame.time };
      if (recentRef.current.isDuplicate(point)) return;
      // Claim the spot now so later frames of the same pothole are skipped.
      recentRef.current.add(point);

      const severity = severityFromArea(best.width * best.height, frame.width * frame.height);
      const video = videoRef.current;

      void (async () => {
        try {
          const image = video ? await captureJpeg(video).catch(() => undefined) : undefined;
          // A jolt may arrive just after the camera sees the pothole.
          await wait(FUSION_WINDOW_MS);
          const confirmed = isConfirmedByJolt(point, joltsRef.current);
          const outcome = await submitReport(
            {
              lat: fix.lat,
              lng: fix.lng,
              accuracyM: fix.accuracyM,
              confidence: best.score,
              severity,
              confirmed,
              source: "auto",
              platform,
              createdAt: frame.time,
              image,
            },
            userId,
          );
          setCounts((c) =>
            outcome === "uploaded" ? { ...c, uploaded: c.uploaded + 1 } : { ...c, queued: c.queued + 1 },
          );
          onEventRef.current?.({ kind: "reported", outcome, severity, confirmed, time: Date.now() });
        } catch (error) {
          console.error("[autoReporter] Could not save report", error);
          onEventRef.current?.({ kind: "failed", time: Date.now() });
        }
      })();
    },
    [latestFixRef, platform, userId, videoRef],
  );

  return { counts, handleDetections, recordJolt };
}
