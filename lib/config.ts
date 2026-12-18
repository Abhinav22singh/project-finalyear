/**
 * All tunable values for detection, sensors and reporting live here.
 * Components and hooks must read from this file instead of hard-coding numbers.
 */

function numberFromEnv(value: string | undefined, fallback: number): number {
  if (value === undefined || value.trim() === "") return fallback;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

// ---------------------------------------------------------------------------
// Model
// ---------------------------------------------------------------------------

/** Path to the exported YOLOv8n TF.js graph model (served from /public). */
export const MODEL_URL = "/model/pothole_web_model/model.json";

/**
 * Square input size `S` the model was exported with. Must match the export.
 * If the model declares a fixed input shape, that value wins at load time.
 */
export const MODEL_INPUT_SIZE = 416;

/** Letterbox padding colour (YOLO's gray 114), already normalised to 0–1. */
export const LETTERBOX_PAD_VALUE = 114 / 255;

/** Minimum class score for a candidate box to be kept. */
export const CONF_THRESHOLD = 0.5;

/** IoU threshold used by non-max suppression. */
export const IOU_THRESHOLD = 0.45;

/** Maximum number of boxes kept after non-max suppression. */
export const MAX_DETECTIONS = 20;

/** Run inference on every Nth animation frame. */
export const FRAME_SKIP = 2;

/** Backends tried in order when initialising TF.js. */
export const TF_BACKEND_ORDER = ["webgl", "wasm", "cpu"] as const;

/** Where the TF.js WASM binaries are served from (copied on `npm install`). */
export const TFJS_WASM_PATH = "/tfjs-wasm/";

// ---------------------------------------------------------------------------
// Camera
// ---------------------------------------------------------------------------

export const CAMERA_CONSTRAINTS: MediaStreamConstraints = {
  audio: false,
  video: {
    facingMode: { ideal: "environment" },
    width: { ideal: 1280 },
    height: { ideal: 720 },
  },
};

// ---------------------------------------------------------------------------
// Location
// ---------------------------------------------------------------------------

/** GPS fixes with accuracy worse than this (in metres) are ignored. */
export const MAX_GPS_ACCURACY_M = 30;

/** A fix older than this is treated as stale when a pothole is detected. */
export const MAX_GPS_AGE_MS = 10_000;

// ---------------------------------------------------------------------------
// Reporting
// ---------------------------------------------------------------------------

/** Same-user dedupe: skip a report within this distance... */
export const DEDUPE_RADIUS_M = 10;
/** ...of another report made within this time window. */
export const DEDUPE_WINDOW_MS = 60_000;

/** Box area / frame area below this is "low" severity. */
export const SEVERITY_LOW_MAX_RATIO = 0.02;
/** Box area / frame area up to this is "medium"; above it is "high". */
export const SEVERITY_MEDIUM_MAX_RATIO = 0.08;

/** Snapshot JPEG settings. */
export const SNAPSHOT_MAX_WIDTH = 1280;
export const SNAPSHOT_QUALITY = 0.7;

/** Firestore collection reports are written to. */
export const REPORTS_COLLECTION = "potholes";

/** Maximum number of potholes loaded on the map. */
export const MAP_MAX_POTHOLES = 500;

// ---------------------------------------------------------------------------
// Motion (sensor fusion)
// ---------------------------------------------------------------------------

/** Vertical acceleration change (m/s²) that counts as a jolt. */
export const JOLT_THRESHOLD = numberFromEnv(
  process.env.NEXT_PUBLIC_JOLT_THRESHOLD,
  6,
);

/** Ignore further jolts for this long after one is detected. */
export const JOLT_COOLDOWN_MS = 500;

/** A detection and a jolt within this time... */
export const FUSION_WINDOW_MS = 3_000;
/** ...and this distance mark the report as confirmed. */
export const FUSION_RADIUS_M = 15;

// ---------------------------------------------------------------------------
// Map
// ---------------------------------------------------------------------------

export type MapProvider = "google" | "leaflet";

export const MAP_PROVIDER: MapProvider =
  process.env.NEXT_PUBLIC_MAP_PROVIDER === "leaflet" ? "leaflet" : "google";

export const MAPS_API_KEY = process.env.NEXT_PUBLIC_MAPS_API_KEY ?? "";

/** Map centre used before the user's location or any pothole is known. */
export const DEFAULT_MAP_CENTER = { lat: 20.5937, lng: 78.9629 };
export const DEFAULT_MAP_ZOOM = 5;

// ---------------------------------------------------------------------------
// Misc
// ---------------------------------------------------------------------------

/** Optional Play Store listing; the promo is hidden when empty or in the app. */
export const PLAY_STORE_URL = process.env.NEXT_PUBLIC_PLAY_STORE_URL ?? "";
