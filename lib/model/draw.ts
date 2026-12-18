import type { Detection } from "@/lib/model/postprocess";
import { SEVERITY_COLORS, severityFromArea } from "@/lib/severity";

let cachedFont: string | null = null;

/** The UI font loaded by next/font (falls back to the system font). */
function labelFont(): string {
  if (cachedFont === null) {
    const family = getComputedStyle(document.documentElement).getPropertyValue("--font-geist").trim();
    cachedFont = family ? `${family}, system-ui, sans-serif` : "system-ui, sans-serif";
  }
  return cachedFont;
}

/**
 * Draws detections on the overlay canvas. The canvas uses the video's
 * intrinsic size, so boxes in video pixels line up without extra maths.
 */
export function drawDetections(
  canvas: HTMLCanvasElement,
  detections: readonly Detection[],
  frameWidth: number,
  frameHeight: number,
): void {
  if (canvas.width !== frameWidth) canvas.width = frameWidth;
  if (canvas.height !== frameHeight) canvas.height = frameHeight;
  const context = canvas.getContext("2d");
  if (!context) return;

  context.clearRect(0, 0, canvas.width, canvas.height);
  const lineWidth = Math.max(2, Math.round(frameWidth / 320));
  const fontSize = Math.max(14, Math.round(frameWidth / 45));
  context.lineWidth = lineWidth;
  context.font = `600 ${fontSize}px ${labelFont()}`;
  context.textBaseline = "top";

  for (const detection of detections) {
    const severity = severityFromArea(detection.width * detection.height, frameWidth * frameHeight);
    const color = SEVERITY_COLORS[severity];
    context.strokeStyle = color;
    context.strokeRect(detection.x1, detection.y1, detection.width, detection.height);

    const label = `Pothole ${Math.round(detection.score * 100)}%`;
    const padding = Math.round(fontSize / 4);
    const textWidth = context.measureText(label).width + padding * 2;
    const labelHeight = fontSize + padding * 2;
    const labelY = detection.y1 >= labelHeight ? detection.y1 - labelHeight : detection.y1;
    context.fillStyle = color;
    context.fillRect(detection.x1, labelY, textWidth, labelHeight);
    context.fillStyle = "#0a0c10";
    context.fillText(label, detection.x1 + padding, labelY + padding);
  }
}

export function clearCanvas(canvas: HTMLCanvasElement): void {
  canvas.getContext("2d")?.clearRect(0, 0, canvas.width, canvas.height);
}
