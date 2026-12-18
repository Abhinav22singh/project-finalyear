import { describe, expect, it } from "vitest";
import { buildReport, imagePath } from "@/lib/reports/createReport";
import { parseReport } from "@/lib/reports/parseReport";
import { fitWidth } from "@/lib/reports/snapshot";

const draft = {
  lat: 28.6,
  lng: 77.2,
  accuracyM: 8,
  confidence: 0.87,
  severity: "medium" as const,
  confirmed: true,
  source: "auto" as const,
  platform: "twa" as const,
  createdAt: 1_733_400_000_000,
};

describe("buildReport", () => {
  it("builds the Firestore document without undefined fields", () => {
    const report = buildReport(draft, "user-1");
    expect(report).toEqual({ ...draft, userId: "user-1", status: "open" });
    expect("imageUrl" in report).toBe(false);
  });

  it("adds the image URL and clamps confidence", () => {
    const report = buildReport({ ...draft, confidence: 1.4 }, "u", "https://example.com/a.jpg");
    expect(report.imageUrl).toBe("https://example.com/a.jpg");
    expect(report.confidence).toBe(1);
  });

  it("stores images at potholes/{userId}/{timestamp}.jpg", () => {
    expect(imagePath("abc", 123)).toBe("potholes/abc/123.jpg");
  });
});

describe("parseReport", () => {
  it("round-trips a built report", () => {
    const report = buildReport(draft, "user-1", "https://example.com/a.jpg");
    expect(parseReport("id1", report)).toEqual({ ...report, id: "id1" });
  });

  it("accepts Firestore Timestamps for createdAt", () => {
    const data = { ...buildReport(draft, "u"), createdAt: { toMillis: () => 42 } };
    expect(parseReport("x", data)?.createdAt).toBe(42);
  });

  it("rejects documents missing required fields", () => {
    expect(parseReport("x", { lat: 1 })).toBeNull();
    expect(parseReport("x", null)).toBeNull();
  });

  it("drops non-https image URLs", () => {
    const data = { ...buildReport(draft, "u"), imageUrl: "javascript:alert(1)" };
    expect(parseReport("x", data)?.imageUrl).toBeUndefined();
  });
});

describe("fitWidth", () => {
  it("keeps small images as they are", () => {
    expect(fitWidth(800, 600)).toEqual({ width: 800, height: 600 });
  });

  it("scales wide images down to 1280 px", () => {
    expect(fitWidth(4000, 3000)).toEqual({ width: 1280, height: 960 });
  });
});
