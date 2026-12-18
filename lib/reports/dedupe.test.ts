import { describe, expect, it } from "vitest";
import { haversineMeters, isDuplicate, RecentReports } from "@/lib/reports/dedupe";

// ~1 m of latitude in degrees.
const M = 1 / 111_195;

describe("haversineMeters", () => {
  it("is zero for the same point", () => {
    expect(haversineMeters({ lat: 28.6, lng: 77.2 }, { lat: 28.6, lng: 77.2 })).toBe(0);
  });

  it("measures small distances accurately", () => {
    const d = haversineMeters({ lat: 28.6, lng: 77.2 }, { lat: 28.6 + 10 * M, lng: 77.2 });
    expect(d).toBeCloseTo(10, 1);
  });

  it("matches a known long distance (Delhi to Mumbai ≈ 1150 km)", () => {
    const d = haversineMeters({ lat: 28.6139, lng: 77.209 }, { lat: 19.076, lng: 72.8777 });
    expect(d / 1000).toBeGreaterThan(1100);
    expect(d / 1000).toBeLessThan(1200);
  });
});

describe("isDuplicate", () => {
  const base = { lat: 28.6, lng: 77.2, time: 1_000_000 };

  it("flags a report within 10 m and 60 s", () => {
    expect(isDuplicate({ lat: base.lat + 5 * M, lng: base.lng, time: base.time + 30_000 }, [base])).toBe(true);
  });

  it("allows a report further than 10 m", () => {
    expect(isDuplicate({ lat: base.lat + 15 * M, lng: base.lng, time: base.time + 1_000 }, [base])).toBe(false);
  });

  it("allows a report after 60 s", () => {
    expect(isDuplicate({ ...base, time: base.time + 60_001 }, [base])).toBe(false);
  });

  it("ignores points from the future", () => {
    expect(isDuplicate({ ...base, time: base.time - 1 }, [base])).toBe(false);
  });
});

describe("RecentReports", () => {
  it("remembers reports and forgets them after the window", () => {
    const recent = new RecentReports();
    const point = { lat: 28.6, lng: 77.2, time: 0 };
    expect(recent.isDuplicate(point)).toBe(false);
    recent.add(point);
    expect(recent.isDuplicate({ ...point, time: 59_000 })).toBe(true);
    expect(recent.isDuplicate({ ...point, time: 61_000 })).toBe(false);
  });
});
