import { isExitDeferredToHost } from "./exitStatus";

describe("isExitDeferredToHost", () => {
  it("defers the exit of an unseeded device that completed", () => {
    expect(isExitDeferredToHost("completed", { onboardedOnEntry: false })).toBe(true);
  });

  it("does not defer the exit of a seeded device", () => {
    expect(isExitDeferredToHost("completed", { onboardedOnEntry: true })).toBe(false);
  });

  it("does not defer a quit", () => {
    expect(isExitDeferredToHost("userQuit", { onboardedOnEntry: false })).toBe(false);
  });
});
