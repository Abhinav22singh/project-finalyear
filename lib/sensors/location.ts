import { MAX_GPS_ACCURACY_M, MAX_GPS_AGE_MS } from "@/lib/config";

export interface LocationFix {
  lat: number;
  lng: number;
  accuracyM: number;
  timestamp: number;
}

export type LocationErrorKind = "unsupported" | "insecure" | "denied" | "unavailable" | "timeout";

export class LocationError extends Error {
  constructor(readonly kind: LocationErrorKind, message: string) {
    super(message);
    this.name = "LocationError";
  }
}

export const LOCATION_ERROR_MESSAGES: Record<LocationErrorKind, string> = {
  unsupported: "This browser can't share your location. Try Chrome on Android.",
  insecure: "Location needs a secure (HTTPS) connection. Open the site over HTTPS.",
  denied: "Location access is blocked. Allow it in your browser settings, then try again.",
  unavailable: "Your GPS position isn't available. Move to an open area and try again.",
  timeout: "Getting your location took too long. Check that GPS is on and try again.",
};

const WATCH_OPTIONS: PositionOptions = {
  enableHighAccuracy: true,
  maximumAge: 2_000,
  timeout: 20_000,
};

function toFix(position: GeolocationPosition): LocationFix {
  return {
    lat: position.coords.latitude,
    lng: position.coords.longitude,
    accuracyM: position.coords.accuracy,
    timestamp: position.timestamp,
  };
}

function toError(error: GeolocationPositionError): LocationError {
  switch (error.code) {
    case error.PERMISSION_DENIED:
      return new LocationError("denied", LOCATION_ERROR_MESSAGES.denied);
    case error.TIMEOUT:
      return new LocationError("timeout", LOCATION_ERROR_MESSAGES.timeout);
    default:
      return new LocationError("unavailable", LOCATION_ERROR_MESSAGES.unavailable);
  }
}

function precheck(): LocationError | null {
  if (typeof navigator === "undefined" || !("geolocation" in navigator)) {
    return new LocationError("unsupported", LOCATION_ERROR_MESSAGES.unsupported);
  }
  if (typeof window !== "undefined" && !window.isSecureContext) {
    return new LocationError("insecure", LOCATION_ERROR_MESSAGES.insecure);
  }
  return null;
}

/** Streams GPS fixes. Returns a function that stops watching. */
export function watchLocation(
  onFix: (fix: LocationFix) => void,
  onError: (error: LocationError) => void,
): () => void {
  const problem = precheck();
  if (problem) {
    onError(problem);
    return () => {};
  }
  const id = navigator.geolocation.watchPosition(
    (position) => onFix(toFix(position)),
    (error) => onError(toError(error)),
    WATCH_OPTIONS,
  );
  return () => navigator.geolocation.clearWatch(id);
}

/** One-off position, for the manual report form. */
export function getCurrentLocation(): Promise<LocationFix> {
  const problem = precheck();
  if (problem) return Promise.reject(problem);
  return new Promise((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(
      (position) => resolve(toFix(position)),
      (error) => reject(toError(error)),
      { ...WATCH_OPTIONS, maximumAge: 0 },
    );
  });
}

/** Accurate enough to tag a report with (≤ 30 m). */
export function isAccurate(fix: LocationFix, maxAccuracyM: number = MAX_GPS_ACCURACY_M): boolean {
  return fix.accuracyM <= maxAccuracyM;
}

/** Accurate and recent enough to use for an automatic report. */
export function isUsableFix(fix: LocationFix | null, now: number): fix is LocationFix {
  return fix !== null && isAccurate(fix) && now - fix.timestamp <= MAX_GPS_AGE_MS;
}
