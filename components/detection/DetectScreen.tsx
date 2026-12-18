"use client";

import type { User } from "firebase/auth";
import { useCallback, useRef, useState } from "react";
import { RequireAuth } from "@/components/auth/RequireAuth";
import { CameraView } from "@/components/detection/CameraView";
import { DetectionStats } from "@/components/detection/DetectionStats";
import { Badge } from "@/components/ui/Badge";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Card, Heading } from "@/components/ui/Card";
import { PixelIcon } from "@/components/ui/PixelIcon";
import { Notice } from "@/components/ui/Notice";
import { useToast } from "@/components/ui/Toast";
import { useAutoReporter, type ReportEvent } from "@/lib/hooks/useAutoReporter";
import { useCamera } from "@/lib/hooks/useCamera";
import { useDetector } from "@/lib/hooks/useDetector";
import { useLocation } from "@/lib/hooks/useLocation";
import { useMotion } from "@/lib/hooks/useMotion";
import { usePlatform } from "@/lib/hooks/usePlatform";
import { SEVERITY_LABELS } from "@/lib/severity";

function isDebugEnabled(): boolean {
  if (process.env.NODE_ENV !== "production") return true;
  return new URLSearchParams(window.location.search).get("debug") === "1";
}

export default function DetectScreen() {
  return (
    <RequireAuth next="/detect" reason="Sign in so the potholes you find are saved to your account.">
      {(user) => <DetectSession user={user} />}
    </RequireAuth>
  );
}

function DetectSession({ user }: { user: User }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const platform = usePlatform();
  const { show } = useToast();
  const [debug] = useState(isDebugEnabled);
  const [running, setRunning] = useState(false);
  const [gpsAttempt, setGpsAttempt] = useState(0);

  const camera = useCamera(videoRef);
  const location = useLocation(running, gpsAttempt);

  const onEvent = useCallback(
    (event: ReportEvent) => {
      switch (event.kind) {
        case "reported": {
          const severity = `${SEVERITY_LABELS[event.severity]} severity`;
          const confirmed = event.confirmed ? ", confirmed by a road bump" : "";
          if (event.outcome === "uploaded") show(`Pothole reported (${severity}${confirmed}).`, "success");
          else show(`Pothole saved on this device (${severity}). It will upload when you're online.`, "info");
          break;
        }
        case "no-gps":
          show("Pothole seen, but your location isn't accurate enough yet. Waiting for a better GPS fix.", "warning");
          break;
        case "failed":
          show("The report couldn't be saved. Check your device storage, then keep driving.", "error");
          break;
      }
    },
    [show],
  );

  const reporter = useAutoReporter({
    userId: user.uid,
    platform,
    videoRef,
    latestFixRef: location.latestFixRef,
    onEvent,
  });

  const cameraActive = camera.state.status === "active";
  const detector = useDetector({
    videoRef,
    canvasRef,
    running: running && cameraActive,
    onDetections: reporter.handleDetections,
  });
  const motion = useMotion(running, reporter.recordJolt);

  const start = async () => {
    // iOS only allows the motion permission prompt from a tap, so ask first.
    if (motion.permission === "unknown") await motion.request();
    setRunning(true);
    await camera.start();
  };

  const stop = () => {
    setRunning(false);
    camera.stop();
  };

  const model = detector.model;

  const scanning = running && cameraActive && model.status === "ready";

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3">
        <Heading as="h1" eyebrow="Detection">
          Live detection
        </Heading>
        <div className="flex flex-wrap gap-1.5">
          <ModelBadge model={model} />
          {running && <GpsBadge status={location.status} accuracyM={location.fix?.accuracyM} />}
          {running && motion.permission === "granted" && (
            <Badge tone="success" icon="bolt">
              Motion sensor on
            </Badge>
          )}
        </div>
      </div>

      <CameraView videoRef={videoRef} canvasRef={canvasRef} live={scanning}>
        {debug && running && model.status === "ready" && (
          <DetectionStats stats={detector.stats} backend={model.backend} />
        )}
        {!running && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-ink-950/70 p-6 text-center">
            <span className="grid size-12 place-items-center rounded-xl border border-white/10 bg-white/5 text-accent-soft">
              <PixelIcon name="camera" size={24} />
            </span>
            <div className="flex max-w-xs flex-col gap-1">
              <p className="font-semibold text-white">Ready when you are</p>
              <p className="text-sm leading-snug text-white/60">
                Mount your phone facing the road. Potholes are reported automatically with their location.
              </p>
            </div>
            <Button onClick={() => void start()} className="px-5">
              <PixelIcon name="detect" size={16} />
              Start detection
            </Button>
          </div>
        )}
        {running && camera.state.status === "starting" && (
          <p className="absolute inset-x-0 bottom-5 text-center text-sm text-white/80">Starting camera…</p>
        )}
      </CameraView>

      {running && (
        <Card className="flex items-center justify-between gap-3 p-4">
          <div>
            <p className="eyebrow">This session</p>
            <p className="mt-1 text-white">
              <span className="font-mono">{reporter.counts.uploaded}</span> reported
              {reporter.counts.queued > 0 && (
                <span className="text-white/60">
                  {" "}
                  · <span className="font-mono">{reporter.counts.queued}</span> saved offline
                </span>
              )}
            </p>
          </div>
          <Button variant="danger" onClick={stop}>
            Stop
          </Button>
        </Card>
      )}

      {model.status === "error" && (
        <Notice title="The model didn't load" onRetry={detector.retry}>
          {model.message}
        </Notice>
      )}
      {model.status === "ready" && model.backend !== "webgl" && (
        <Notice tone="warning" title="Slower mode">
          WebGL isn&apos;t available on this device, so detection runs on {model.backend.toUpperCase()} and
          may be slower. Close other apps for better speed.
        </Notice>
      )}
      {camera.state.status === "error" && (
        <Notice
          title="Camera problem"
          onRetry={() => void start()}
          action={
            <ButtonLink href="/report" variant="ghost">
              Report manually
            </ButtonLink>
          }
        >
          {camera.state.message}
        </Notice>
      )}
      {running && location.error && (
        <Notice tone="warning" title="Location problem" onRetry={() => setGpsAttempt((n) => n + 1)}>
          {location.error.message} Detection keeps running, but potholes can&apos;t be reported without
          your location.
        </Notice>
      )}
      {running && location.status === "low-accuracy" && !location.error && (
        <Notice tone="info">
          GPS accuracy is low (±{Math.round(location.fix?.accuracyM ?? 0)} m). Reports wait until it&apos;s
          within 30 m. Move to an open area if this lasts.
        </Notice>
      )}
      {motion.permission === "denied" && (
        <Notice tone="info" title="Motion sensor is off">
          Motion access was denied, so reports won&apos;t be confirmed by road bumps. Detection still works. To
          turn it on, allow motion access in your browser settings.
        </Notice>
      )}
    </div>
  );
}

function ModelBadge({ model }: { model: ReturnType<typeof useDetector>["model"] }) {
  if (model.status === "loading") return <Badge tone="info">Loading model…</Badge>;
  if (model.status === "error") return <Badge tone="danger" icon="alert">Model unavailable</Badge>;
  return <Badge tone="success" icon="check">Model ready</Badge>;
}

function GpsBadge({ status, accuracyM }: { status: ReturnType<typeof useLocation>["status"]; accuracyM?: number }) {
  const accuracy = accuracyM === undefined ? "" : ` ±${Math.round(accuracyM)} m`;
  switch (status) {
    case "ok":
      return <Badge tone="success" icon="signal">GPS{accuracy}</Badge>;
    case "low-accuracy":
      return <Badge tone="warning" icon="signal">Weak GPS{accuracy}</Badge>;
    case "error":
      return <Badge tone="danger" icon="signal">No GPS</Badge>;
    case "searching":
      return <Badge tone="info" icon="signal">Finding GPS…</Badge>;
    case "off":
      return null;
  }
}
