import { describe, expect, it } from "vitest";
import { isConfirmedByJolt } from "@/lib/sensors/fusion";
import { isAccurate, isUsableFix } from "@/lib/sensors/location";
import { isJolt } from "@/lib/sensors/motion";

const M = 1 / 111_195;

describe("isJolt", () => {
  it("fires when vertical acceleration changes by more than the threshold", () => {
    expect(isJolt({ y: 0, z: 9.8 }, { y: 0, z: 17 }, 6)).toBe(true);
    expect(isJolt({ y: 9.8, z: 0 }, { y: 2, z: 0 }, 6)).toBe(true);
  });

  it("ignores normal vibration", () => {
    expect(isJolt({ y: 0, z: 9.8 }, { y: 1, z: 12 }, 6)).toBe(false);
  });
});

describe("isConfirmedByJolt", () => {
  const detection = { lat: 28.6, lng: 77.2, time: 10_000 };

  it("confirms a jolt within 3 s and 15 m, before or after", () => {
    expect(isConfirmedByJolt(detection, [{ lat: 28.6 + 10 * M, lng: 77.2, time: 8_000 }])).toBe(true);
    expect(isConfirmedByJolt(detection, [{ ...detection, time: 12_900 }])).toBe(true);
  });

  it("does not confirm when too far or too late", () => {
    expect(isConfirmedByJolt(detection, [{ lat: 28.6 + 20 * M, lng: 77.2, time: 10_000 }])).toBe(false);
    expect(isConfirmedByJolt(detection, [{ ...detection, time: 13_500 }])).toBe(false);
    expect(isConfirmedByJolt(detection, [])).toBe(false);
  });
});

describe("location accuracy", () => {
  const fix = { lat: 1, lng: 2, accuracyM: 20, timestamp: 1_000 };

  it("accepts fixes within 30 m", () => {
    expect(isAccurate(fix)).toBe(true);
    expect(isAccurate({ ...fix, accuracyM: 31 })).toBe(false);
  });

  it("rejects missing or stale fixes", () => {
    expect(isUsableFix(null, 1_000)).toBe(false);
    expect(isUsableFix(fix, 5_000)).toBe(true);
    expect(isUsableFix(fix, 20_000)).toBe(false);
  });
});
