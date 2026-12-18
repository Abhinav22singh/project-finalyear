export type Severity = "low" | "medium" | "high";

export interface PotholeReport {
  id?: string;
  userId: string;
  lat: number;
  lng: number;
  accuracyM: number;
  confidence: number; // 0–1, from the model
  severity: Severity;
  confirmed: boolean; // camera + jolt
  source: "auto" | "manual";
  imageUrl?: string; // Firebase Storage URL, set after upload
  status: "open" | "fixed";
  createdAt: number; // Date.now(); server timestamp is set by backend
  platform: "web" | "pwa" | "twa";
}
