# AGENTS.md — Pothole Detection App (Frontend)

Instructions for AI coding agents (Claude Code, Codex, Cursor, Copilot, etc.) working on the **frontend** of this project. Read this file fully before making changes.

---

## 1. Project overview

A final-year project: a web app that detects potholes in real time from a phone camera, tags them with GPS, and shows them on a map. The same website is packaged as:

- a **PWA** (installable from the browser), and
- an **Android app** via a **Trusted Web Activity (TWA)** built with Bubblewrap.

The AI model runs **on the device, in the browser** (TensorFlow.js). There is no server-side inference.

**Scope of this file:** the frontend only (UI, camera, model inference, sensors, map, PWA). Backend rules (Firestore security rules, admin logic, Cloud Functions) are out of scope; do not change them unless asked.

---

## 2. Tech stack

| Area | Technology |
|---|---|
| Framework | Next.js (App Router) + React |
| Language | TypeScript (strict mode) |
| Styling | Tailwind CSS |
| ML inference | TensorFlow.js (`@tensorflow/tfjs`, WebGL backend, WASM fallback) |
| Model | YOLOv8n trained on potholes, exported to TF.js (`*_web_model/model.json`) |
| Auth / data | Firebase JS SDK (Auth, Firestore, Storage) — client side only |
| Map | Google Maps JavaScript API (or Leaflet + OpenStreetMap if `NEXT_PUBLIC_MAP_PROVIDER=leaflet`) |
| Offline storage | IndexedDB (via `idb`) for the offline report queue |
| PWA | `public/manifest.json` + `public/service-worker.js` |
| Android | TWA via Bubblewrap (in `android/`, not touched by frontend work) |

Do not add new major dependencies (state libraries, UI kits, other ML runtimes) without being asked.

---

## 3. Commands

```bash
npm install          # install dependencies
npm run dev          # dev server on http://localhost:3000
npm run build        # production build — must pass before you finish
npm run lint         # ESLint — must pass
npm run typecheck    # tsc --noEmit — must pass
```

Camera, GPS and motion sensors need **HTTPS** on a phone. To test on a real device during development, use `npm run dev -- --experimental-https` or a tunnel (e.g. ngrok / cloudflared). `localhost` works on desktop.

---

## 4. Folder structure

```
app/
  layout.tsx              # root layout, registers service worker
  page.tsx                # home / landing
  login/page.tsx          # Firebase login + signup
  detect/page.tsx         # live detection screen (camera + model)
  map/page.tsx            # map of all potholes
  history/page.tsx        # current user's reports
  report/page.tsx         # manual report (photo + location)
components/
  detection/              # CameraView, DetectionCanvas, DetectionStats
  map/                    # PotholeMap, PotholeMarker, SeverityLegend
  pwa/                    # ServiceWorkerRegister, InstallPrompt
  ui/                     # Button, Card, Badge, Toast, etc.
lib/
  firebase.ts             # Firebase app init (client only)
  model/
    loadModel.ts          # loads + warms up the TF.js model (singleton)
    preprocess.ts         # frame -> letterboxed tensor
    postprocess.ts        # raw output -> boxes (decode + NMS)
  sensors/
    location.ts           # GPS helpers (watchPosition)
    motion.ts             # DeviceMotion jolt detection
  reports/
    createReport.ts       # build + upload a report
    offlineQueue.ts       # IndexedDB queue, flush when online
    dedupe.ts             # distance check (haversine)
  platform-detect.ts      # isNativeApp(), detectPlatform()
  severity.ts             # box area -> low / medium / high
types/
  report.ts               # PotholeReport type
public/
  model/pothole_web_model/   # model.json + weight shards (do not edit)
  manifest.json
  service-worker.js
  .well-known/assetlinks.json  # do not edit unless asked
```

Keep this structure. New detection logic goes in `lib/model/`, new sensor logic in `lib/sensors/`.

---

## 5. Detection pipeline (most important part)

### Model facts
- Model: YOLOv8n, **1 class** (`pothole`).
- Input: `[1, S, S, 3]` float32, RGB, values **0–1**, where `S` = `MODEL_INPUT_SIZE` (default **416**; must match the export size).
- Output: `[1, 5, N]` → 4 box values (cx, cy, w, h in input-pixel units) + 1 class score per candidate. `N` depends on `S` (8400 at 640, 3549 at 416).
- The exported model has **no built-in NMS**: we do it in `postprocess.ts`.

### Pipeline per frame
1. Grab the current video frame.
2. `preprocess.ts`: letterbox to `S×S` (keep aspect ratio, pad with gray 114/255), normalise to 0–1. Return the scale and padding so boxes can be mapped back.
3. `model.executeAsync` / `model.predict`.
4. `postprocess.ts`: transpose to `[N, 5]`, keep scores ≥ `CONF_THRESHOLD` (default **0.5**), convert cx/cy/w/h → x1/y1/x2/y2, run `tf.image.nonMaxSuppressionAsync` (IoU **0.45**, max **20** boxes), then undo the letterbox to video coordinates.
5. Draw boxes on a `<canvas>` overlay (not on the video element).

### Performance rules (must follow)
- Load the model **once** (singleton in `loadModel.ts`) and **warm it up** with a zero tensor before the first frame.
- Wrap tensor work in `tf.tidy()`; call `.dispose()` on anything created outside it. Check `tf.memory().numTensors` does not grow while running.
- Run inference on **every 2nd or 3rd frame** (`FRAME_SKIP`, default 2), using `requestAnimationFrame`. Never run two inferences at once (use an `isBusy` flag).
- Backend order: `webgl` → fall back to `wasm` → `cpu`. Log the backend used.
- Pause inference when the tab is hidden (`visibilitychange`) and stop the camera stream on unmount.
- Show FPS and inference time (ms) in a small debug overlay (`DetectionStats`), hidden in production unless `?debug=1`.

### When a pothole is detected
1. Ignore detections below `CONF_THRESHOLD`.
2. Get the latest GPS fix from `location.ts` (ignore fixes with accuracy worse than **30 m**).
3. **Dedupe:** skip if the same user reported a pothole within **10 m** in the last **60 s** (`dedupe.ts`). Cross-user dedupe is the backend's job.
4. Compute severity in `severity.ts` from the box area / frame area: `< 2%` low, `2–8%` medium, `> 8%` high.
5. Capture a JPEG snapshot of the frame (max 1280 px wide, quality 0.7).
6. Call `createReport()`. If offline or the upload fails, push to `offlineQueue.ts`.

### Accelerometer (sensor fusion)
- `motion.ts` listens to `devicemotion` and flags a **jolt** when vertical acceleration change exceeds `JOLT_THRESHOLD` (default **6 m/s²**, configurable).
- On iOS, `DeviceMotionEvent.requestPermission()` **must** be called from a user tap (e.g. the "Start detection" button).
- If a camera detection and a jolt happen within **3 s** and **15 m**, set `confirmed: true` on the report.

---

## 6. Data shape (frontend writes this)

```ts
// types/report.ts
export type Severity = "low" | "medium" | "high";

export interface PotholeReport {
  id?: string;
  userId: string;
  lat: number;
  lng: number;
  accuracyM: number;
  confidence: number;      // 0–1, from the model
  severity: Severity;
  confirmed: boolean;      // camera + jolt
  source: "auto" | "manual";
  imageUrl?: string;       // Firebase Storage URL, set after upload
  status: "open" | "fixed";
  createdAt: number;       // Date.now(); server timestamp is set by backend
  platform: "web" | "pwa" | "twa";
}
```

Firestore collection: `potholes`. Images go to Storage at `potholes/{userId}/{timestamp}.jpg`. Do not change this shape without updating `types/report.ts` and noting it in your summary.

---

## 7. Platform detection (PWA / TWA)

- The Android app opens `https://<site>/?source=twa`.
- `lib/platform-detect.ts` exposes `isNativeApp()` and `detectPlatform()` using the `?source=` param (persist it in `sessionStorage`) and `display-mode: standalone`.
- Inside the app: hide the "Install app" banner and any "Get it on Play Store" promos.
- Always read platform with these helpers; never re-implement the check in components.

---

## 8. PWA rules

- `public/service-worker.js`: cache the app shell and **the model files** (`/model/**`) so detection works offline. Use a versioned cache name (`pothole-cache-vN`) and **bump N** whenever cached files change.
- Never cache Firebase API calls or map tiles in the service worker.
- `manifest.json` must keep: `name`, `short_name`, `start_url: "/?source=pwa"`, `display: "standalone"`, `theme_color`, and 192 px + 512 px icons (including a maskable one).
- Do not edit `public/.well-known/assetlinks.json` unless asked; breaking it brings the address bar back in the Android app.

---

## 9. Code conventions

- TypeScript strict; no `any` (use `unknown` + narrowing).
- Anything using `window`, `navigator`, camera, sensors or TF.js must be in a **client component** (`"use client"`) or loaded with `dynamic(() => import(...), { ssr: false })`. Never import `@tensorflow/tfjs` in server components.
- Functional components + hooks. Put camera/model logic in hooks (`useCamera`, `useDetector`, `useLocation`, `useMotion`), not inside JSX components.
- Tailwind only for styling; no inline style objects except for dynamic canvas sizing.
- Mobile first: design for 360–412 px wide screens, large tap targets (≥ 44 px), works in portrait and landscape.
- All UI text in sentence case. Errors say what happened and what to do ("Camera access is blocked. Allow it in your browser settings.").
- Config values (thresholds, sizes) live in `lib/config.ts`, not hard-coded in components.
- Env vars: only `NEXT_PUBLIC_*` on the client (`NEXT_PUBLIC_FIREBASE_*`, `NEXT_PUBLIC_MAPS_API_KEY`, `NEXT_PUBLIC_MAP_PROVIDER`). Never commit `.env.local`.

---

## 10. Permissions and errors

Handle each of these with a clear message and a retry button, never a blank screen:

- Camera denied / no camera / camera in use by another app
- Location denied / GPS unavailable / low accuracy
- Motion permission denied (detection still works, just no fusion)
- Model failed to load (show retry; log the reason)
- WebGL unavailable (fall back to WASM and show a "slower mode" notice)
- Offline (queue reports, show a "Will upload when online" badge with the queue count)

Use the rear camera: `facingMode: { ideal: "environment" }`, resolution `{ ideal: 1280 }×{ ideal: 720 }`.

---

## 11. Testing checklist (before you say a task is done)

1. `npm run lint`, `npm run typecheck` and `npm run build` all pass.
2. Detection page: model loads, boxes line up with potholes on a test video/image, no tensor leak after 1 minute (`tf.memory()`).
3. Works on a **real Android phone in Chrome** over HTTPS (emulators can't test camera/sensors properly).
4. Offline: turn on airplane mode, detect, turn it off → queued reports upload.
5. Installed PWA / TWA: no install banner, no address bar.
6. Lighthouse PWA check has no errors.

For model logic, add unit tests for `postprocess.ts`, `severity.ts` and `dedupe.ts` (pure functions, easy to test with Vitest).

---

## 12. Do not

- Do not change model files in `public/model/` or retrain anything.
- Do not move inference to a server or call external AI APIs.
- Do not commit API keys, `.env` files or signing keys.
- Do not edit `android/`, Firestore rules or backend code unless asked.
- Do not add analytics, ads or tracking.
- Do not remove error handling or permission prompts to "simplify" code.

When unsure about a requirement, leave a `// TODO(question): ...` comment and mention it in your summary instead of guessing.

---

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
