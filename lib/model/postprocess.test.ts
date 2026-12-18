import * as tf from "@tensorflow/tfjs";
import { beforeAll, describe, expect, it } from "vitest";
import { decodeOutput, postprocess, undoLetterbox } from "@/lib/model/postprocess";
import { computeLetterbox } from "@/lib/model/preprocess";

/** Builds a [1, 5, N] YOLOv8 output from [cx, cy, w, h, score] rows. */
function yoloOutput(rows: number[][]): tf.Tensor3D {
  const n = rows.length;
  const data = new Float32Array(5 * n);
  rows.forEach((row, i) => row.forEach((value, c) => (data[c * n + i] = value)));
  return tf.tensor3d(data, [1, 5, n]);
}

beforeAll(async () => {
  await tf.setBackend("cpu");
  await tf.ready();
});

describe("computeLetterbox", () => {
  it("fits a 1280×720 frame into 416 and centres it vertically", () => {
    const lb = computeLetterbox(1280, 720, 416);
    expect(lb.scale).toBeCloseTo(0.325);
    expect(lb.resizedWidth).toBe(416);
    expect(lb.resizedHeight).toBe(234);
    expect(lb.padLeft).toBe(0);
    expect(lb.padTop).toBe(91);
  });

  it("centres a portrait frame horizontally", () => {
    const lb = computeLetterbox(720, 1280, 416);
    expect(lb.resizedWidth).toBe(234);
    expect(lb.padLeft).toBe(91);
    expect(lb.padTop).toBe(0);
  });
});

describe("decodeOutput", () => {
  it("transposes [5, N], filters by score and converts to corners", () => {
    const n = 3;
    // channel-major: cx[], cy[], w[], h[], score[]
    const data = [100, 200, 300, 50, 60, 70, 20, 20, 20, 10, 10, 10, 0.9, 0.4, 0.6];
    const out = decodeOutput(data, n, 0.5);
    expect(out).toHaveLength(2);
    expect(out[0]).toEqual({ x1: 90, y1: 45, x2: 110, y2: 55, score: 0.9 });
    expect(out[1].score).toBeCloseTo(0.6);
    expect(out[1].x1).toBe(290);
  });

  it("supports channels-last output", () => {
    const data = [100, 50, 20, 10, 0.9];
    expect(decodeOutput(data, 1, 0.5, "channels-last")[0]).toEqual({ x1: 90, y1: 45, x2: 110, y2: 55, score: 0.9 });
  });
});

describe("undoLetterbox", () => {
  it("maps input pixels back to the source frame and clamps", () => {
    const lb = computeLetterbox(1280, 720, 416);
    const box = undoLetterbox({ x1: 0, y1: 91, x2: 416, y2: 325 }, lb);
    expect(box.x1).toBeCloseTo(0);
    expect(box.y1).toBeCloseTo(0);
    expect(box.x2).toBeCloseTo(1280);
    expect(box.y2).toBeCloseTo(720);

    const clamped = undoLetterbox({ x1: -50, y1: 0, x2: 500, y2: 400 }, lb);
    expect(clamped).toEqual({ x1: 0, y1: 0, x2: 1280, y2: 720 });
  });
});

describe("postprocess", () => {
  const lb = computeLetterbox(1280, 720, 416);

  it("removes overlapping boxes with NMS and keeps distinct ones", async () => {
    const output = yoloOutput([
      [208, 208, 100, 60, 0.9], // A
      [210, 209, 100, 60, 0.8], // overlaps A heavily -> suppressed
      [60, 150, 40, 30, 0.7], //  B, far away
      [300, 250, 50, 50, 0.3], // below threshold
    ]);
    const before = tf.memory().numTensors;
    const detections = await postprocess(output, lb);
    expect(tf.memory().numTensors).toBe(before); // no leaks
    output.dispose();

    expect(detections).toHaveLength(2);
    expect(detections[0].score).toBeCloseTo(0.9);
    expect(detections[1].score).toBeCloseTo(0.7);

    // A: input x 158..258, y 178..238 -> source /0.325, minus pad 91 on y.
    expect(detections[0].x1).toBeCloseTo(158 / 0.325, 0);
    expect(detections[0].y1).toBeCloseTo((178 - 91) / 0.325, 0);
    expect(detections[0].width).toBeCloseTo(100 / 0.325, 0);
  });

  it("returns nothing when no box passes the threshold", async () => {
    const output = yoloOutput([[208, 208, 100, 60, 0.2]]);
    expect(await postprocess(output, lb)).toEqual([]);
    output.dispose();
  });

  it("caps the number of boxes", async () => {
    const rows = Array.from({ length: 30 }, (_, i) => [10 + i * 13, 200, 8, 8, 0.9]);
    const output = yoloOutput(rows);
    expect(await postprocess(output, lb, { maxDetections: 20 })).toHaveLength(20);
    output.dispose();
  });

  it("rejects an unexpected output shape", async () => {
    const output = tf.zeros([1, 6, 10]);
    await expect(postprocess(output, lb)).rejects.toThrow(/Unexpected model output shape/);
    output.dispose();
  });
});
