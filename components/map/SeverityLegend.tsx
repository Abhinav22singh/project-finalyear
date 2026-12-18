import { SEVERITY_LABELS } from "@/lib/severity";
import type { Severity } from "@/types/report";

const ORDER: Severity[] = ["low", "medium", "high"];

/** Tailwind equivalents of SEVERITY_COLORS in lib/severity.ts. */
const DOT_CLASSES: Record<Severity, string> = {
  low: "bg-yellow-400",
  medium: "bg-orange-500",
  high: "bg-red-500",
};

export function SeverityLegend() {
  return (
    <ul aria-label="Map legend" className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-white/65">
      {ORDER.map((severity) => (
        <li key={severity} className="flex items-center gap-1.5">
          <span aria-hidden className={`size-2.5 rounded-[2px] ${DOT_CLASSES[severity]}`} />
          {SEVERITY_LABELS[severity]}
        </li>
      ))}
      <li className="flex items-center gap-1.5">
        <span aria-hidden className="size-2.5 rounded-[2px] bg-green-500" />
        Fixed
      </li>
    </ul>
  );
}
