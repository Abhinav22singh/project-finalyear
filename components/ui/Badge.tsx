import type { ReactNode } from "react";
import { PixelIcon, type PixelIconName } from "@/components/ui/PixelIcon";
import { SEVERITY_LABELS } from "@/lib/severity";
import type { Severity } from "@/types/report";

type Tone = "neutral" | "success" | "warning" | "danger" | "info";

const TONES: Record<Tone, string> = {
  neutral: "border-white/12 bg-white/6 text-white/80",
  success: "border-ok/30 bg-ok/10 text-ok",
  warning: "border-warn/30 bg-warn/10 text-warn",
  danger: "border-danger/30 bg-danger/10 text-danger",
  info: "border-accent/35 bg-accent/12 text-accent-soft",
};

interface BadgeProps {
  tone?: Tone;
  icon?: PixelIconName;
  children: ReactNode;
}

/** Small status chip. */
export function Badge({ tone = "neutral", icon, children }: BadgeProps) {
  return (
    <span
      className={`inline-flex min-h-7 items-center gap-1.5 rounded-lg border px-2.5 text-[13px] font-medium leading-none ${TONES[tone]}`}
    >
      {icon && <PixelIcon name={icon} size={12} />}
      {children}
    </span>
  );
}

const SEVERITY_TONES: Record<Severity, Tone> = { low: "neutral", medium: "warning", high: "danger" };
const SEVERITY_DOTS: Record<Severity, string> = {
  low: "bg-yellow-400",
  medium: "bg-orange-500",
  high: "bg-red-500",
};

export function SeverityBadge({ severity }: { severity: Severity }) {
  return (
    <Badge tone={SEVERITY_TONES[severity]}>
      <span aria-hidden className={`size-2 rounded-[2px] ${SEVERITY_DOTS[severity]}`} />
      {SEVERITY_LABELS[severity]} severity
    </Badge>
  );
}
