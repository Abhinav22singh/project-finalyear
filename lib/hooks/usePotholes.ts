"use client";

import {
  collection,
  limit,
  onSnapshot,
  orderBy,
  query,
  where,
  type Query,
} from "firebase/firestore";
import { useEffect, useState } from "react";
import { MAP_MAX_POTHOLES, REPORTS_COLLECTION } from "@/lib/config";
import { FIREBASE_NOT_CONFIGURED_MESSAGE, getFirebase, isFirebaseConfigured } from "@/lib/firebase";
import { parseReport } from "@/lib/reports/parseReport";
import type { PotholeReport } from "@/types/report";

export type PotholesState =
  | { status: "loading" }
  | { status: "ready"; reports: PotholeReport[] }
  | { status: "error"; message: string; retryable: boolean };

function errorMessage(error: unknown): string {
  const code = typeof error === "object" && error !== null && "code" in error ? String(error.code) : "";
  if (code === "permission-denied") {
    return "You don't have access to these reports. Sign in again, or ask an admin to check the Firestore rules.";
  }
  if (code === "unavailable") {
    return "Reports can't be loaded while offline. Reconnect, then try again.";
  }
  return "Reports couldn't be loaded. Try again.";
}

/**
 * Live pothole reports from Firestore.
 * - no `userId`: the newest reports from everyone (for the map)
 * - `userId`: only that user's reports (for history)
 * To retry after an error, remount the component that uses it (e.g. change its `key`).
 */
export function usePotholes(userId?: string): PotholesState {
  const [state, setState] = useState<PotholesState>(() =>
    isFirebaseConfigured()
      ? { status: "loading" }
      : { status: "error", message: FIREBASE_NOT_CONFIGURED_MESSAGE, retryable: false },
  );

  useEffect(() => {
    const firebase = getFirebase();
    if (!firebase) return;

    const reports = collection(firebase.db, REPORTS_COLLECTION);
    // Filtering by user without orderBy avoids needing a composite index; we sort below.
    const q: Query = userId
      ? query(reports, where("userId", "==", userId))
      : query(reports, orderBy("createdAt", "desc"), limit(MAP_MAX_POTHOLES));

    return onSnapshot(
      q,
      (snapshot) => {
        const parsed = snapshot.docs
          .map((doc) => parseReport(doc.id, doc.data()))
          .filter((report): report is PotholeReport => report !== null)
          .sort((a, b) => b.createdAt - a.createdAt);
        setState({ status: "ready", reports: parsed });
      },
      (error) => {
        console.error("[usePotholes] Snapshot failed", error);
        setState({ status: "error", message: errorMessage(error), retryable: true });
      },
    );
  }, [userId]);

  return state;
}
