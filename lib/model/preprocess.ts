import * as tf from "@tensorflow/tfjs";
import { LETTERBOX_PAD_VALUE } from "@/lib/config";

/** How a source frame was fitted into the square model input. */
export interface Letterbox {
  /** Model input size S (the input is S×S). */
  size: number;
  /** Source pixels → input pixels. */
  scale: number;
  /** Width and height of the resized frame inside the S×S input. */
  resizedWidth: number;
  resizedHeight: number;
  /** Padding added on the left and top, in input pixels. */
  padLeft: number;
  padTop: number;
  /** Original frame size, used to clamp boxes. */
  srcWidth: number;
  srcHeight: number;
}

export type FrameSource = HTMLVideoElement | HTMLCanvasElement | HTMLImageElement | ImageData;

/** Pure maths for letterboxing: keep aspect ratio, centre, pad the rest. */
export function computeLetterbox(srcWidth: number, srcHeight: number, size: number): Letterbox {
  if (srcWidth <= 0 || srcHeight <= 0) {
    throw new Error(`Invalid frame size ${srcWidth}×${srcHeight}`);
  }
  const scale = Math.min(size / srcWidth, size / srcHeight);
  const resizedWidth = Math.max(1, Math.round(srcWidth * scale));
  const resizedHeight = Math.max(1, Math.round(srcHeight * scale));
  return {
    size,
    scale,
    resizedWidth,
    resizedHeight,
    padLeft: Math.floor((size - resizedWidth) / 2),
    padTop: Math.floor((size - resizedHeight) / 2),
    srcWidth,
    srcHeight,
  };
}

export function frameSize(source: FrameSource): { width: number; height: number } {
  if (typeof HTMLVideoElement !== "undefined" && source instanceof HTMLVideoElement) {
    return { width: source.videoWidth, height: source.videoHeight };
  }
  if (typeof HTMLImageElement !== "undefined" && source instanceof HTMLImageElement) {
    return { width: source.naturalWidth, height: source.naturalHeight };
  }
  return { width: source.width, height: source.height };
}

/**
 * Frame → `[1, S, S, 3]` float32 RGB tensor in 0–1, letterboxed with gray 114.
 * The caller owns the returned tensor and must dispose it.
 */
export function preprocess(
  source: FrameSource,
  size: number,
): { input: tf.Tensor4D; letterbox: Letterbox } {
  const { width, height } = frameSize(source);
  const letterbox = computeLetterbox(width, height, size);

  const input = tf.tidy(() => {
    const pixels = tf.browser.fromPixels(source, 3);
    const normalised = tf.div(tf.cast(pixels, "float32"), 255) as tf.Tensor3D;
    const resized = tf.image.resizeBilinear(
      normalised,
      [letterbox.resizedHeight, letterbox.resizedWidth],
    );
    const padRight = size - letterbox.resizedWidth - letterbox.padLeft;
    const padBottom = size - letterbox.resizedHeight - letterbox.padTop;
    const padded = tf.pad(
      resized,
      [
        [letterbox.padTop, padBottom],
        [letterbox.padLeft, padRight],
        [0, 0],
      ],
      LETTERBOX_PAD_VALUE,
    );
    return tf.expandDims(padded, 0) as tf.Tensor4D;
  });

  return { input, letterbox };
}
