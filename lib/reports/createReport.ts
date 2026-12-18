import { addDoc, collection } from "firebase/firestore";
import { getDownloadURL, ref, uploadBytes } from "firebase/storage";
import { REPORTS_COLLECTION } from "@/lib/config";
import { requireFirebase } from "@/lib/firebase";
import type { Platform } from "@/lib/platform-detect";
import type { PotholeReport, Severity } from "@/types/report";

/** Everything needed to create a report, before upload. */
export interface ReportDraft {
  lat: number;
  lng: number;
  accuracyM: number;
  confidence: number;
  severity: Severity;
  confirmed: boolean;
  source: PotholeReport["source"];
  platform: Platform;
  /** When the pothole was seen (kept for queued reports). */
  createdAt: number;
  image?: Blob;
}

/** Builds the Firestore document. Pure: no Firebase calls. */
export function buildReport(
  draft: Omit<ReportDraft, "image">,
  userId: string,
  imageUrl?: string,
): PotholeReport {
  const report: PotholeReport = {
    userId,
    lat: draft.lat,
    lng: draft.lng,
    accuracyM: draft.accuracyM,
    confidence: Math.min(1, Math.max(0, draft.confidence)),
    severity: draft.severity,
    confirmed: draft.confirmed,
    source: draft.source,
    status: "open",
    createdAt: draft.createdAt,
    platform: draft.platform,
  };
  // Firestore rejects `undefined` fields, so only set imageUrl when there is one.
  if (imageUrl) report.imageUrl = imageUrl;
  return report;
}

export function imagePath(userId: string, createdAt: number): string {
  return `potholes/${userId}/${createdAt}.jpg`;
}

/**
 * Uploads the snapshot (if any) to Storage, then writes the report to Firestore.
 * Throws on failure so the caller can queue it offline.
 */
export async function createReport(draft: ReportDraft, userId: string): Promise<string> {
  const { db, storage } = requireFirebase();

  let imageUrl: string | undefined;
  if (draft.image) {
    const imageRef = ref(storage, imagePath(userId, draft.createdAt));
    await uploadBytes(imageRef, draft.image, { contentType: "image/jpeg" });
    imageUrl = await getDownloadURL(imageRef);
  }

  const document = buildReport(draft, userId, imageUrl);
  const written = await addDoc(collection(db, REPORTS_COLLECTION), document);
  return written.id;
}
