"use client";

import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import { FRAME_SKIP } from "@/lib/config";
import { clearCanvas, drawDetections } from "@/lib/model/draw";
import {
  liveTensorCount,
  loadModel,
  ModelLoadError,
  runModel,
  type BackendName,
  type LoadedModel,
} from "@/lib/model/loadModel";
import { postprocess, type Detection } from "@/lib/model/postprocess";
import { preprocess } from "@/lib/model/preprocess";

export type ModelState =
  | { status: "loading" }
  | { status: "ready"; backend: BackendName }
  | { status: "error"; message: string };

export interface DetectorStats {
  fps: number;
  inferenceMs: number;
  tensors: number;
}

export interface FrameInfo {
  width: number;
  height: number;
  time: number;
}

const STATS_INTERVAL_MS = 500;

function modelErrorMessage(error: unknown): string {
  if (error instanceof ModelLoadError && error.reason === "fetch") {
    return "The pothole model couldn't be downloaded. Check your connection, then try again.";
  }
  if (error instanceof ModelLoadError && error.reason === "backend") {
    return "This device can't run the pothole model. Try Chrome on a newer phone.";
  }
  return "The pothole model failed to start. Try again.";
}

interface UseDetectorOptions {
  videoRef: RefObject<HTMLVideoElement | null>;
  canvasRef: RefObject<HTMLCanvasElement | null>;
  /** Run inference only while true (camera active, user pressed start). */
  running: boolean;
  onDetections?: (detections: Detection[], frame: FrameInfo) => void;
}

/**
 * Loads the model once, then runs it on every FRAME_SKIP-th animation frame
 * while `running`. Never runs two inferences at once and pauses while the tab
 * is hidden.
 */
export function useDetector({ videoRef, canvasRef, running, onDetections }: UseDetectorOptions) {
  const [model, setModel] = useState<ModelState>({ status: "loading" });
  const [stats, setStats] = useState<DetectorStats>({ fps: 0, inferenceMs: 0, tensors: 0 });
  const [attempt, setAttempt] = useState(0);
  const loadedRef = useRef<LoadedModel | null>(null);
  const onDetectionsRef = useRef(onDetections);

  useEffect(() => {
    onDetectionsRef.current = onDetections;
  }, [onDetections]);

  // Load (or retry loading) the model.
  useEffect(() => {
    let cancelled = false;
    loadModel().then(
      (loaded) => {
        if (cancelled) return;
        loadedRef.current = loaded;
        setModel({ status: "ready", backend: loaded.backend });
      },
      (error: unknown) => {
        if (cancelled) return;
        console.error("[detector] Model failed to load", error);
        setModel({ status: "error", message: modelErrorMessage(error) });
      },
    );
    return () => {
      cancelled = true;
    };
  }, [attempt]);

  const retry = useCallback(() => {
    setModel({ status: "loading" });
    setAttempt((n) => n + 1);
  }, []);

  const ready = model.status === "ready";

  // Inference loop.
  useEffect(() => {
    if (!running || !ready) return;
    const loaded = loadedRef.current;
    if (!loaded) return;

    let frame = 0;
    let rafId = 0;
    let isBusy = false;
    let stopped = false;
    let inferences = 0;
    let inferenceTotalMs = 0;
    let windowStart = performance.now();

    const infer = async (video: HTMLVideoElement) => {
      isBusy = true;
      const started = performance.now();
      const { input, letterbox } = preprocess(video, loaded.inputSize);
      let output: Awaited<ReturnType<typeof runModel>> | null = null;
      try {
        output = await runModel(loaded.model, input);
        const detections = await postprocess(output, letterbox);
        if (stopped) return;
        const canvas = canvasRef.current;
        if (canvas) drawDetections(canvas, detections, letterbox.srcWidth, letterbox.srcHeight);
        onDetectionsRef.current?.(detections, {
          width: letterbox.srcWidth,
          height: letterbox.srcHeight,
          time: Date.now(),
        });
      } catch (error) {
        console.error("[detector] Inference failed", error);
      } finally {
        input.dispose();
        output?.dispose();
        isBusy = false;
      }

      inferences++;
      inferenceTotalMs += performance.now() - started;
      const elapsed = performance.now() - windowStart;
      if (elapsed >= STATS_INTERVAL_MS && !stopped) {
        setStats({
          fps: Math.round((inferences * 1000) / elapsed),
          inferenceMs: Math.round(inferenceTotalMs / inferences),
          tensors: liveTensorCount(),
        });
        inferences = 0;
        inferenceTotalMs = 0;
        windowStart = performance.now();
      }
    };

    const tick = () => {
      if (stopped) return;
      rafId = requestAnimationFrame(tick);
      if (document.hidden || isBusy) return;
      frame = (frame + 1) % FRAME_SKIP;
      if (frame !== 0) return;
      const video = videoRef.current;
      if (!video || video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA || video.videoWidth === 0) {
        return;
      }
      void infer(video);
    };

    const onVisibility = () => {
      cancelAnimationFrame(rafId);
      if (!document.hidden && !stopped) rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    document.addEventListener("visibilitychange", onVisibility);
    const overlay = canvasRef.current;

    return () => {
      stopped = true;
      cancelAnimationFrame(rafId);
      document.removeEventListener("visibilitychange", onVisibility);
      if (overlay) clearCanvas(overlay);
    };
  }, [running, ready, videoRef, canvasRef]);

  return { model, stats, retry };
}
