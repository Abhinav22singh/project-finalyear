import * as tf from "@tensorflow/tfjs";
import { MODEL_INPUT_SIZE, MODEL_URL, TF_BACKEND_ORDER, TFJS_WASM_PATH } from "@/lib/config";

export type BackendName = (typeof TF_BACKEND_ORDER)[number];

export interface LoadedModel {
  model: tf.GraphModel;
  backend: BackendName;
  inputSize: number;
}

export class ModelLoadError extends Error {
  constructor(
    message: string,
    readonly reason: "backend" | "fetch" | "warmup",
    options?: { cause?: unknown },
  ) {
    super(message, options);
    this.name = "ModelLoadError";
  }
}

let modelPromise: Promise<LoadedModel> | null = null;

async function trySetBackend(name: BackendName): Promise<boolean> {
  try {
    if (name === "wasm") {
      const wasm = await import("@tensorflow/tfjs-backend-wasm");
      wasm.setWasmPaths(TFJS_WASM_PATH);
    }
    const ok = await tf.setBackend(name);
    if (!ok) return false;
    await tf.ready();
    return true;
  } catch (error) {
    console.warn(`[model] Backend "${name}" unavailable`, error);
    return false;
  }
}

/** Picks the first working backend: webgl → wasm → cpu. */
async function initBackend(): Promise<BackendName> {
  for (const name of TF_BACKEND_ORDER) {
    if (await trySetBackend(name)) {
      console.info(`[model] Using TF.js backend: ${name}`);
      return name;
    }
  }
  throw new ModelLoadError("No TensorFlow.js backend could be started", "backend");
}

/** Reads S from a fixed input shape like [1, S, S, 3]; falls back to config. */
function inputSizeOf(model: tf.GraphModel): number {
  const shape = model.inputs[0]?.shape;
  const size = shape?.[1];
  return typeof size === "number" && size > 0 ? size : MODEL_INPUT_SIZE;
}

/** Runs the model and returns its single output tensor (caller disposes it). */
export async function runModel(model: tf.GraphModel, input: tf.Tensor): Promise<tf.Tensor> {
  const result = await model.executeAsync(input);
  if (Array.isArray(result)) {
    const [first, ...rest] = result;
    rest.forEach((t) => t.dispose());
    return first;
  }
  return result as tf.Tensor;
}

async function load(): Promise<LoadedModel> {
  const backend = await initBackend();

  let model: tf.GraphModel;
  try {
    model = await tf.loadGraphModel(MODEL_URL);
  } catch (error) {
    throw new ModelLoadError(`Could not load the model from ${MODEL_URL}`, "fetch", { cause: error });
  }

  const inputSize = inputSizeOf(model);
  try {
    // Warm-up: the first run compiles shaders / allocates memory.
    const zeros = tf.zeros([1, inputSize, inputSize, 3]);
    const output = await runModel(model, zeros);
    zeros.dispose();
    output.dispose();
  } catch (error) {
    model.dispose();
    throw new ModelLoadError("The model failed its warm-up run", "warmup", { cause: error });
  }

  return { model, backend, inputSize };
}

/** Loads and warms up the model once. A failed load can be retried. */
export function loadModel(): Promise<LoadedModel> {
  if (!modelPromise) {
    modelPromise = load().catch((error: unknown) => {
      modelPromise = null;
      throw error;
    });
  }
  return modelPromise;
}

/** Number of live tensors, for leak checks in the debug overlay. */
export function liveTensorCount(): number {
  return tf.memory().numTensors;
}
