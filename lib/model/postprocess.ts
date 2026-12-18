import * as tf from "@tensorflow/tfjs";
import { CONF_THRESHOLD, IOU_THRESHOLD, MAX_DETECTIONS } from "@/lib/config";
import type { Letterbox } from "@/lib/model/preprocess";

/** A box in corner format. */
export interface Box {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

export interface Candidate extends Box {
  score: number;
}

/** A final detection, in source-frame (video) pixel coordinates. */
export interface Detection extends Box {
  score: number;
  width: number;
  height: number;
}

export interface PostprocessOptions {
  confThreshold?: number;
  iouThreshold?: number;
  maxDetections?: number;
}

/**
 * Raw YOLOv8 output → candidates above the threshold, in input-pixel corners.
 *
 * `data` is the flat output of one image. With `layout: "channels-first"`
 * (`[1, 5, N]`, the default export) value `c` of candidate `i` is at
 * `c * N + i`; reading it that way is the `[5, N] → [N, 5]` transpose.
 * `"channels-last"` handles exports already shaped `[1, N, 5]`.
 */
export function decodeOutput(
  data: ArrayLike<number>,
  numCandidates: number,
  confThreshold: number = CONF_THRESHOLD,
  layout: "channels-first" | "channels-last" = "channels-first",
): Candidate[] {
  const at =
    layout === "channels-first"
      ? (i: number, c: number) => data[c * numCandidates + i]
      : (i: number, c: number) => data[i * 5 + c];

  const candidates: Candidate[] = [];
  for (let i = 0; i < numCandidates; i++) {
    const score = at(i, 4);
    if (!(score >= confThreshold)) continue;
    const cx = at(i, 0);
    const cy = at(i, 1);
    const halfW = at(i, 2) / 2;
    const halfH = at(i, 3) / 2;
    candidates.push({ x1: cx - halfW, y1: cy - halfH, x2: cx + halfW, y2: cy + halfH, score });
  }
  return candidates;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/** Input-pixel box → source-frame box (undo padding, then scale), clamped to the frame. */
export function undoLetterbox(box: Box, letterbox: Letterbox): Box {
  const { padLeft, padTop, scale, srcWidth, srcHeight } = letterbox;
  return {
    x1: clamp((box.x1 - padLeft) / scale, 0, srcWidth),
    y1: clamp((box.y1 - padTop) / scale, 0, srcHeight),
    x2: clamp((box.x2 - padLeft) / scale, 0, srcWidth),
    y2: clamp((box.y2 - padTop) / scale, 0, srcHeight),
  };
}

function layoutOf(shape: readonly number[]): { layout: "channels-first" | "channels-last"; n: number } {
  if (shape.length !== 3) {
    throw new Error(`Unexpected model output shape [${shape.join(", ")}]`);
  }
  if (shape[1] === 5) return { layout: "channels-first", n: shape[2] };
  if (shape[2] === 5) return { layout: "channels-last", n: shape[1] };
  throw new Error(
    `Unexpected model output shape [${shape.join(", ")}]; expected [1, 5, N] for a 1-class YOLOv8 model`,
  );
}

/**
 * Model output → detections in source-frame coordinates.
 * Decodes, filters by score, runs NMS, then undoes the letterbox.
 * Does not dispose `output`; every tensor created here is disposed.
 */
export async function postprocess(
  output: tf.Tensor,
  letterbox: Letterbox,
  options: PostprocessOptions = {},
): Promise<Detection[]> {
  const confThreshold = options.confThreshold ?? CONF_THRESHOLD;
  const iouThreshold = options.iouThreshold ?? IOU_THRESHOLD;
  const maxDetections = options.maxDetections ?? MAX_DETECTIONS;

  const { layout, n } = layoutOf(output.shape);
  const data = await output.data();
  const candidates = decodeOutput(data, n, confThreshold, layout);
  if (candidates.length === 0) return [];

  // tf.image NMS expects [y1, x1, y2, x2].
  const boxes = tf.tensor2d(
    candidates.flatMap((c) => [c.y1, c.x1, c.y2, c.x2]),
    [candidates.length, 4],
  );
  const scores = tf.tensor1d(candidates.map((c) => c.score));
  let keep: Int32Array | Float32Array | Uint8Array;
  try {
    const indices = await tf.image.nonMaxSuppressionAsync(
      boxes,
      scores,
      maxDetections,
      iouThreshold,
      confThreshold,
    );
    keep = await indices.data();
    indices.dispose();
  } finally {
    boxes.dispose();
    scores.dispose();
  }

  const detections: Detection[] = [];
  for (const index of keep) {
    const candidate = candidates[index];
    const box = undoLetterbox(candidate, letterbox);
    const width = box.x2 - box.x1;
    const height = box.y2 - box.y1;
    if (width <= 0 || height <= 0) continue;
    detections.push({ ...box, width, height, score: candidate.score });
  }
  return detections;
}
