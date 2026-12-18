import { SEVERITY_COLORS, SEVERITY_LABELS } from "@/lib/severity";
import type { PotholeReport } from "@/types/report";

export function markerColor(report: PotholeReport): string {
  return report.status === "fixed" ? "#22c55e" : SEVERITY_COLORS[report.severity];
}

export function markerRadius(report: PotholeReport): number {
  return report.severity === "high" ? 10 : report.severity === "medium" ? 8 : 6;
}

const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" });

function line(text: string, className = ""): HTMLElement {
  const p = document.createElement("p");
  p.textContent = text;
  if (className) p.className = className;
  return p;
}

/**
 * Popup content built from DOM nodes (textContent), never HTML strings,
 * so report data can't inject markup.
 */
export function buildPopup(report: PotholeReport): HTMLElement {
  const root = document.createElement("div");
  root.className = "pothole-popup";
  root.append(
    line(`${SEVERITY_LABELS[report.severity]} severity pothole`, "pothole-popup__title"),
    line(report.status === "fixed" ? "Status: fixed" : "Status: open"),
    line(`Reported ${dateFormat.format(report.createdAt)}`),
    line(
      `${report.source === "auto" ? "Detected automatically" : "Reported manually"}` +
        (report.confirmed ? " · confirmed by a jolt" : ""),
    ),
  );
  if (report.source === "auto") {
    root.append(line(`Model confidence ${Math.round(report.confidence * 100)}%`));
  }
  if (report.imageUrl) {
    const img = document.createElement("img");
    img.src = report.imageUrl;
    img.alt = "Photo of the pothole";
    img.loading = "lazy";
    img.className = "pothole-popup__image";
    root.append(img);
  }
  return root;
}
