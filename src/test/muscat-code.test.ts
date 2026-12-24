import { describe, expect, it } from "vitest";
import { isCurrentMuscatCode, muscatCodeAt } from "../lib/muscat-code.server";

describe("Muscat minute code", () => {
  it("accepts only the exact current code, rejecting wrong and previous minute codes", () => {
    const now = new Date("2026-12-24T21:33:00Z");
    expect(isCurrentMuscatCode("hsn20261225133code", now)).toBe(true);
    expect(isCurrentMuscatCode("hsn20261225132code", now)).toBe(false);
    expect(isCurrentMuscatCode("wrong", now)).toBe(false);
  });
  it("matches the requested example using Muscat's date and time", () => {
    expect(muscatCodeAt(new Date("2026-12-24T21:33:00Z"))).toBe("hsn20261225133code");
  });
  it("uses 1, not 13, in the afternoon", () => {
    expect(muscatCodeAt(new Date("2026-12-25T09:33:00Z"))).toBe("hsn20261225133code");
  });
  it("changes at the next minute, not at the next second", () => {
    expect(muscatCodeAt(new Date("2026-12-24T21:33:59Z"))).toBe("hsn20261225133code");
    expect(muscatCodeAt(new Date("2026-12-24T21:34:00Z"))).toBe("hsn20261225134code");
  });
  it("uses the new Muscat date at midnight and 12 for midnight", () => {
    expect(muscatCodeAt(new Date("2026-12-31T20:00:00Z"))).toBe("hsn202701011200code");
  });
  it("uses two digits for minutes below ten", () => {
    expect(muscatCodeAt(new Date("2026-12-25T09:03:00Z"))).toBe("hsn20261225103code");
  });
});