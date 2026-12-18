"use client";

import type { User } from "firebase/auth";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { RequireAuth } from "@/components/auth/RequireAuth";
import { Button } from "@/components/ui/Button";
import { Card, Heading } from "@/components/ui/Card";
import { PixelIcon, type PixelIconName } from "@/components/ui/PixelIcon";
import { Notice } from "@/components/ui/Notice";
import { useToast } from "@/components/ui/Toast";
import { MAX_GPS_ACCURACY_M } from "@/lib/config";
import { usePlatform } from "@/lib/hooks/usePlatform";
import { compressImageFile } from "@/lib/reports/snapshot";
import { submitReport } from "@/lib/reports/submitReport";
import { getCurrentLocation, LocationError, type LocationFix } from "@/lib/sensors/location";
import { SEVERITY_LABELS } from "@/lib/severity";
import type { Severity } from "@/types/report";

const SEVERITIES: Severity[] = ["low", "medium", "high"];

const SEVERITY_DOTS: Record<Severity, string> = {
  low: "bg-yellow-400",
  medium: "bg-orange-500",
  high: "bg-red-500",
};

function StepTitle({ n, icon, children }: { n: number; icon: PixelIconName; children: React.ReactNode }) {
  return (
    <h2 className="flex items-center gap-3">
      <span className="font-mono text-sm text-accent-soft">0{n}</span>
      <span className="font-semibold text-white">{children}</span>
      <PixelIcon name={icon} size={14} className="ml-auto text-white/30" />
    </h2>
  );
}

export default function ReportScreen() {
  return (
    <RequireAuth next="/report" reason="Sign in so your report is saved to your account.">
      {(user) => <ReportForm user={user} />}
    </RequireAuth>
  );
}

type LocationState =
  | { status: "idle" }
  | { status: "locating" }
  | { status: "ok"; fix: LocationFix }
  | { status: "error"; message: string };

function ReportForm({ user }: { user: User }) {
  const router = useRouter();
  const platform = usePlatform();
  const { show } = useToast();
  const [photo, setPhoto] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [severity, setSeverity] = useState<Severity>("medium");
  const [location, setLocation] = useState<LocationState>({ status: "idle" });
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  // Revoke the old preview URL when the photo changes or the form unmounts.
  useEffect(() => {
    if (!previewUrl) return;
    return () => URL.revokeObjectURL(previewUrl);
  }, [previewUrl]);

  const pickPhoto = (file: File | null) => {
    setPhoto(file);
    setPreviewUrl(file ? URL.createObjectURL(file) : null);
  };

  const locate = async () => {
    setLocation({ status: "locating" });
    try {
      setLocation({ status: "ok", fix: await getCurrentLocation() });
    } catch (error) {
      const message =
        error instanceof LocationError ? error.message : "Your location couldn't be found. Try again.";
      setLocation({ status: "error", message });
    }
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (location.status !== "ok") return;
    setSubmitting(true);
    setSubmitError(null);
    try {
      const image = photo ? await compressImageFile(photo) : undefined;
      const outcome = await submitReport(
        {
          lat: location.fix.lat,
          lng: location.fix.lng,
          accuracyM: location.fix.accuracyM,
          // TODO(question): manual reports have no model score. Using 1 (a person saw it); confirm with the backend team.
          confidence: 1,
          severity,
          confirmed: false,
          source: "manual",
          platform,
          createdAt: Date.now(),
          image,
        },
        user.uid,
      );
      show(
        outcome === "uploaded"
          ? "Thanks! Your report was sent."
          : "Saved on this device. It will upload when you're online.",
        outcome === "uploaded" ? "success" : "info",
      );
      router.push("/history");
    } catch (error) {
      console.error("[report] Could not submit", error);
      setSubmitError("Your report couldn't be saved. Check your device storage, then try again.");
      setSubmitting(false);
    }
  };

  const fix = location.status === "ok" ? location.fix : null;
  const lowAccuracy = fix !== null && fix.accuracyM > MAX_GPS_ACCURACY_M;

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <div>
        <Heading as="h1" eyebrow="Manual report">
          Report a pothole
        </Heading>
        <p className="mt-2 text-sm text-white/55">Three quick steps. A photo helps, but it&apos;s optional.</p>
      </div>

      <Card className="flex flex-col gap-3">
        <StepTitle n={1} icon="photo">Photo (optional)</StepTitle>
        <label className="flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-white/20 bg-white/4 px-4 text-[15px] font-medium hover:bg-white/8 has-focus-visible:outline-2 has-focus-visible:outline-accent-soft">
          <PixelIcon name="camera" size={16} />
          {photo ? "Change photo" : "Take or choose a photo"}
          <input
            type="file"
            accept="image/*"
            capture="environment"
            className="sr-only"
            onChange={(e) => pickPhoto(e.target.files?.[0] ?? null)}
          />
        </label>
        {previewUrl && (
          // A local blob preview: next/image can't optimise object URLs.
          // eslint-disable-next-line @next/next/no-img-element
          <img src={previewUrl} alt="Selected pothole photo" className="max-h-64 w-full rounded-xl object-cover" />
        )}
      </Card>

      <Card className="flex flex-col gap-3">
        <StepTitle n={2} icon="pin">Location</StepTitle>
        {fix ? (
          <p className="flex items-center gap-2 font-mono text-sm text-ok">
            <PixelIcon name="check" size={14} />
            {fix.lat.toFixed(5)}, {fix.lng.toFixed(5)} (±{Math.round(fix.accuracyM)} m)
          </p>
        ) : (
          <p className="text-sm text-white/55">Stand next to the pothole, then use your location.</p>
        )}
        {lowAccuracy && (
          <Notice tone="warning">
            Your location is only accurate to ±{Math.round(fix.accuracyM)} m. Move to an open area and try
            again for a better fix.
          </Notice>
        )}
        {location.status === "error" && <Notice onRetry={() => void locate()}>{location.message}</Notice>}
        <Button
          variant="secondary"
          onClick={() => void locate()}
          disabled={location.status === "locating"}
        >
          {location.status === "locating" ? "Finding you…" : fix ? "Update location" : "Use my location"}
        </Button>
      </Card>

      <Card className="flex flex-col gap-3">
        <StepTitle n={3} icon="alert">How bad is it?</StepTitle>
        <div role="radiogroup" aria-label="Severity" className="grid grid-cols-3 gap-2">
          {SEVERITIES.map((value) => (
            <label
              key={value}
              className={`flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-xl border text-[15px] font-medium has-focus-visible:outline-2 has-focus-visible:outline-accent-soft ${
                severity === value ? "border-accent bg-accent/15 text-white" : "border-white/10 bg-white/4 text-white/70 hover:bg-white/8"
              }`}
            >
              <input
                type="radio"
                name="severity"
                value={value}
                checked={severity === value}
                onChange={() => setSeverity(value)}
                className="sr-only"
              />
              <span aria-hidden className={`size-2 rounded-[2px] ${SEVERITY_DOTS[value]}`} />
              {SEVERITY_LABELS[value]}
            </label>
          ))}
        </div>
      </Card>

      {submitError && <Notice>{submitError}</Notice>}

      <Button type="submit" className="min-h-12" disabled={!fix || lowAccuracy || submitting}>
        {submitting ? "Sending…" : "Send report"}
      </Button>
    </form>
  );
}
