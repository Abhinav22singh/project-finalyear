import { createReport, type ReportDraft } from "@/lib/reports/createReport";
import { enqueueReport } from "@/lib/reports/offlineQueue";

export type SubmitOutcome = "uploaded" | "queued";

/**
 * Uploads a report, or queues it in IndexedDB when offline or when the upload fails.
 * Only throws if the report can't even be queued.
 */
export async function submitReport(draft: ReportDraft, userId: string): Promise<SubmitOutcome> {
  if (typeof navigator !== "undefined" && !navigator.onLine) {
    await enqueueReport(userId, draft);
    return "queued";
  }
  try {
    await createReport(draft, userId);
    return "uploaded";
  } catch (error) {
    console.warn("[submitReport] Upload failed; queued for later", error);
    await enqueueReport(userId, draft);
    return "queued";
  }
}
