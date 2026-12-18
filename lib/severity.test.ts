import { describe, expect, it } from "vitest";
import { severityFromArea, severityFromRatio } from "@/lib/severity";

describe("severityFromRatio", () => {
  it("is low below 2%", () => {
    expect(severityFromRatio(0)).toBe("low");
    expect(severityFromRatio(0.0199)).toBe("low");
  });

  it("is medium from 2% to 8%", () => {
    expect(severityFromRatio(0.02)).toBe("medium");
    expect(severityFromRatio(0.05)).toBe("medium");
    expect(severityFromRatio(0.08)).toBe("medium");
  });

  it("is high above 8%", () => {
    expect(severityFromRatio(0.0801)).toBe("high");
    expect(severityFromRatio(1)).toBe("high");
  });

  it("treats bad input as low", () => {
    expect(severityFromRatio(Number.NaN)).toBe("low");
  });
});

describe("severityFromArea", () => {
  it("uses box area over frame area", () => {
    const frame = 1280 * 720;
    expect(severityFromArea(frame * 0.01, frame)).toBe("low");
    expect(severityFromArea(frame * 0.05, frame)).toBe("medium");
    expect(severityFromArea(frame * 0.2, frame)).toBe("high");
  });

  it("handles an empty frame", () => {
    expect(severityFromArea(100, 0)).toBe("low");
  });
});
