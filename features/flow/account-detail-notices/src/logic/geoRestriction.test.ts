import { anyGeoRestricted, isGeoRestricted } from "./geoRestriction";

describe("isGeoRestricted", () => {
  it("is true for a not ready account restricted by region", () => {
    expect(isGeoRestricted({ ready: false, reason: "geoRestricted" })).toBe(true);
  });

  it.each([
    ["undefined readiness", undefined],
    ["a ready account", { ready: true }],
    ["a ready account with a stale reason", { ready: true, reason: "geoRestricted" }],
    ["another reason", { ready: false, reason: "activationRequired" }],
    ["an unrevealed account", { ready: false, reason: "unrevealed" }],
    ["no reason", { ready: false }],
  ])("is false for %s", (_label, readiness) => {
    expect(isGeoRestricted(readiness)).toBe(false);
  });
});

describe("anyGeoRestricted", () => {
  it("is false for no readiness", () => {
    expect(anyGeoRestricted([])).toBe(false);
  });

  it("is false when every account is ready or unknown", () => {
    expect(anyGeoRestricted([{ ready: true }, undefined])).toBe(false);
  });

  it("is true when one account among ready ones is restricted", () => {
    expect(
      anyGeoRestricted([{ ready: true }, undefined, { ready: false, reason: "geoRestricted" }]),
    ).toBe(true);
  });
});
