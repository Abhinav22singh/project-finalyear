import type { Ref } from "react";

/**
 * Transparent overlay the detector draws boxes on. It is sized to the video's
 * intrinsic resolution and uses the same object-fit as the video, so boxes
 * line up with what the user sees.
 */
export function DetectionCanvas({ ref }: { ref: Ref<HTMLCanvasElement> }) {
  return (
    <canvas
      ref={ref}
      aria-hidden
      className="pointer-events-none absolute inset-0 size-full object-cover"
    />
  );
}
