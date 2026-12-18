import { SNAPSHOT_MAX_WIDTH, SNAPSHOT_QUALITY } from "@/lib/config";
import { frameSize, type FrameSource } from "@/lib/model/preprocess";

/** Size that fits within `maxWidth`, keeping the aspect ratio. */
export function fitWidth(
  width: number,
  height: number,
  maxWidth: number = SNAPSHOT_MAX_WIDTH,
): { width: number; height: number } {
  if (width <= maxWidth) return { width, height };
  const scale = maxWidth / width;
  return { width: maxWidth, height: Math.round(height * scale) };
}

/** Draws a frame (video, image or canvas) to a JPEG ≤ 1280 px wide at quality 0.7. */
export function captureJpeg(source: Exclude<FrameSource, ImageData> | ImageBitmap): Promise<Blob> {
  const { width: srcW, height: srcH } =
    typeof ImageBitmap !== "undefined" && source instanceof ImageBitmap
      ? { width: source.width, height: source.height }
      : frameSize(source as Exclude<FrameSource, ImageData>);
  if (srcW === 0 || srcH === 0) return Promise.reject(new Error("The frame is empty"));

  const { width, height } = fitWidth(srcW, srcH);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) return Promise.reject(new Error("Canvas 2D isn't available"));
  context.drawImage(source, 0, 0, width, height);

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("Could not encode the snapshot"))),
      "image/jpeg",
      SNAPSHOT_QUALITY,
    );
  });
}

/** Re-encodes a picked photo file the same way as camera snapshots. */
export async function compressImageFile(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  try {
    return await captureJpeg(bitmap);
  } finally {
    bitmap.close();
  }
}
