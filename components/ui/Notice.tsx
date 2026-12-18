import type { ReactNode } from "react";
import { Button } from "@/components/ui/Button";
import { PixelIcon, type PixelIconName } from "@/components/ui/PixelIcon";

type Tone = "error" | "warning" | "info" | "success";

const TONES: Record<Tone, { border: string; icon: PixelIconName; iconColor: string }> = {
  error: { border: "border-l-danger", icon: "alert", iconColor: "text-danger" },
  warning: { border: "border-l-warn", icon: "alert", iconColor: "text-warn" },
  info: { border: "border-l-accent", icon: "star", iconColor: "text-accent-soft" },
  success: { border: "border-l-ok", icon: "check", iconColor: "text-ok" },
};

interface NoticeProps {
  tone?: Tone;
  title?: string;
  children: ReactNode;
  /** Shows a retry button when set. */
  onRetry?: () => void;
  retryLabel?: string;
  action?: ReactNode;
}

/** A message that says what happened and what to do, with an optional retry. */
export function Notice({ tone = "error", title, children, onRetry, retryLabel = "Try again", action }: NoticeProps) {
  const style = TONES[tone];
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={`glass flex flex-col gap-3 rounded-xl border-l-[3px] p-4 ${style.border}`}
    >
      <div className="flex gap-3">
        <PixelIcon name={style.icon} size={16} className={`mt-1 ${style.iconColor}`} />
        <div className="flex flex-col gap-0.5">
          {title && <p className="font-semibold text-white">{title}</p>}
          <div className="text-[15px] leading-snug text-white/70">{children}</div>
        </div>
      </div>
      {(onRetry || action) && (
        <div className="flex flex-wrap gap-2 pl-7">
          {onRetry && (
            <Button variant="secondary" onClick={onRetry}>
              {retryLabel}
            </Button>
          )}
          {action}
        </div>
      )}
    </div>
  );
}
