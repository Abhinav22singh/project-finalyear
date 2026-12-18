import type { ReactNode, Ref } from "react";
import { DetectionCanvas } from "@/components/detection/DetectionCanvas";

interface CameraViewProps {
  videoRef: Ref<HTMLVideoElement>;
  canvasRef: Ref<HTMLCanvasElement>;
  /** True while detecting: shows the "Live" indicator. */
  live?: boolean;
  /** Shown on top of the video, e.g. a start button or an error. */
  children?: ReactNode;
}

const CORNERS = [
  "left-3 top-3 border-l-2 border-t-2",
  "right-3 top-3 border-r-2 border-t-2",
  "left-3 bottom-3 border-l-2 border-b-2",
  "right-3 bottom-3 border-r-2 border-b-2",
];

/** Live camera preview in a glass frame, with viewfinder corners and the detection overlay. */
export function CameraView({ videoRef, canvasRef, live = false, children }: CameraViewProps) {
  return (
    <div className="glass rounded-2xl p-1.5">
      <div className="relative aspect-[3/4] w-full overflow-hidden rounded-xl bg-ink-950 landscape:aspect-video">
        <video
          ref={videoRef}
          className="absolute inset-0 size-full object-cover"
          playsInline
          muted
          autoPlay
        />
        <DetectionCanvas ref={canvasRef} />

        {CORNERS.map((corner) => (
          <span key={corner} aria-hidden className={`pointer-events-none absolute size-5 border-white/50 ${corner}`} />
        ))}
        {live && (
          <span className="absolute right-4 top-4 inline-flex items-center gap-1.5 rounded-md bg-ink-950/70 px-2 py-1 font-pixel text-[10px] tracking-wide text-white">
            <span aria-hidden className="size-1.5 rounded-[1px] bg-danger" />
            Live
          </span>
        )}

        {children}
      </div>
    </div>
  );
}
