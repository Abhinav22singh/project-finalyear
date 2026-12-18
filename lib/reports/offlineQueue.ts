import { openDB, type DBSchema, type IDBPDatabase } from "idb";
import type { ReportDraft } from "@/lib/reports/createReport";

export interface QueuedReport {
  id?: number;
  userId: string;
  draft: ReportDraft;
  queuedAt: number;
}

interface QueueSchema extends DBSchema {
  reports: {
    key: number;
    value: QueuedReport;
  };
}

const DB_NAME = "pothole-offline";
const STORE = "reports";

let dbPromise: Promise<IDBPDatabase<QueueSchema>> | null = null;
const listeners = new Set<(count: number) => void>();
let flushing: Promise<FlushResult> | null = null;

function db(): Promise<IDBPDatabase<QueueSchema>> {
  if (!dbPromise) {
    dbPromise = openDB<QueueSchema>(DB_NAME, 1, {
      upgrade(database) {
        database.createObjectStore(STORE, { keyPath: "id", autoIncrement: true });
      },
    });
  }
  return dbPromise;
}

async function notify(): Promise<void> {
  const count = await queueCount();
  listeners.forEach((listener) => listener(count));
}

/** Subscribe to queue size changes. Returns an unsubscribe function. */
export function onQueueChange(listener: (count: number) => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export async function queueCount(): Promise<number> {
  return (await db()).count(STORE);
}

export async function enqueueReport(userId: string, draft: ReportDraft): Promise<void> {
  await (await db()).add(STORE, { userId, draft, queuedAt: Date.now() });
  await notify();
}

export async function listQueued(userId?: string): Promise<QueuedReport[]> {
  const all = await (await db()).getAll(STORE);
  return userId ? all.filter((item) => item.userId === userId) : all;
}

export interface FlushResult {
  uploaded: number;
  remaining: number;
}

/**
 * Uploads queued reports in order. Stops at the first failure (likely still
 * offline) and keeps the rest. Concurrent calls share one run.
 */
export function flushQueue(
  upload: (item: QueuedReport) => Promise<unknown>,
): Promise<FlushResult> {
  if (!flushing) {
    flushing = (async () => {
      const database = await db();
      const items = await database.getAll(STORE);
      let uploaded = 0;
      for (const item of items) {
        try {
          await upload(item);
        } catch (error) {
          console.warn("[offlineQueue] Upload failed; will retry when online", error);
          break;
        }
        if (item.id !== undefined) await database.delete(STORE, item.id);
        uploaded++;
      }
      await notify();
      return { uploaded, remaining: items.length - uploaded };
    })().finally(() => {
      flushing = null;
    });
  }
  return flushing;
}
