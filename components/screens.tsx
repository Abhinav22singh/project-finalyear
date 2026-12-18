"use client";

/**
 * Screens that use the camera, sensors, TF.js, Firebase or map libraries are
 * browser-only. `ssr: false` keeps them (and @tensorflow/tfjs) out of the
 * server render; it must be called from a client component like this one.
 */
import dynamic from "next/dynamic";
import { Spinner } from "@/components/ui/Spinner";

const loading = () => <Spinner label="Loading…" />;

export const DetectScreen = dynamic(() => import("@/components/detection/DetectScreen"), { ssr: false, loading });
export const MapScreen = dynamic(() => import("@/components/map/MapScreen"), { ssr: false, loading });
export const HistoryScreen = dynamic(() => import("@/components/history/HistoryScreen"), { ssr: false, loading });
export const ReportScreen = dynamic(() => import("@/components/report/ReportScreen"), { ssr: false, loading });
export const LoginScreen = dynamic(() => import("@/components/auth/LoginScreen"), { ssr: false, loading });
