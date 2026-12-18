"use client";

import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import { CAMERA_CONSTRAINTS } from "@/lib/config";

export type CameraErrorKind = "unsupported" | "insecure" | "denied" | "not-found" | "in-use" | "unknown";

export type CameraState =
  | { status: "idle" }
  | { status: "starting" }
  | { status: "active" }
  | { status: "error"; kind: CameraErrorKind; message: string };

export const CAMERA_ERROR_MESSAGES: Record<CameraErrorKind, string> = {
  unsupported: "This browser can't use the camera. Try Chrome on Android.",
  insecure: "The camera needs a secure (HTTPS) connection. Open the site over HTTPS.",
  denied: "Camera access is blocked. Allow it in your browser settings, then try again.",
  "not-found": "No camera was found. Use a phone with a rear camera, or report a pothole manually.",
  "in-use": "The camera is being used by another app. Close that app, then try again.",
  unknown: "The camera couldn't start. Try again, or restart your browser.",
};

function errorKind(error: unknown): CameraErrorKind {
  const name = error instanceof DOMException || error instanceof Error ? error.name : "";
  switch (name) {
    case "NotAllowedError":
    case "SecurityError":
      return "denied";
    case "NotFoundError":
    case "OverconstrainedError":
      return "not-found";
    case "NotReadableError":
    case "AbortError":
      return "in-use";
    default:
      return "unknown";
  }
}

function failed(kind: CameraErrorKind): CameraState {
  return { status: "error", kind, message: CAMERA_ERROR_MESSAGES[kind] };
}

/** Rear camera stream into `videoRef`. The stream is stopped on unmount. */
export function useCamera(videoRef: RefObject<HTMLVideoElement | null>) {
  const [state, setState] = useState<CameraState>({ status: "idle" });
  const streamRef = useRef<MediaStream | null>(null);

  const release = useCallback(() => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    const video = videoRef.current;
    if (video) video.srcObject = null;
  }, [videoRef]);

  const start = useCallback(async () => {
    if (!window.isSecureContext) {
      setState(failed("insecure"));
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia) {
      setState(failed("unsupported"));
      return;
    }
    release();
    setState({ status: "starting" });
    try {
      const stream = await navigator.mediaDevices.getUserMedia(CAMERA_CONSTRAINTS);
      streamRef.current = stream;
      const video = videoRef.current;
      if (!video) {
        release();
        setState({ status: "idle" });
        return;
      }
      video.srcObject = stream;
      await video.play();
      // If the camera is unplugged or taken by another app, the track ends.
      stream.getVideoTracks()[0]?.addEventListener("ended", () => {
        if (streamRef.current === stream) {
          release();
          setState(failed("in-use"));
        }
      });
      setState({ status: "active" });
    } catch (error) {
      console.warn("[camera] getUserMedia failed", error);
      release();
      setState(failed(errorKind(error)));
    }
  }, [release, videoRef]);

  const stop = useCallback(() => {
    release();
    setState({ status: "idle" });
  }, [release]);

  // Always stop the camera when the screen unmounts.
  useEffect(() => release, [release]);

  return { state, start, stop };
}
