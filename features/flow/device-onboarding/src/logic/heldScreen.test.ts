import { isHoldingLockedScreen, nextHeldState } from "./heldScreen";

describe("isHoldingLockedScreen", () => {
  it("should hold while the device is locked", () => {
    expect(isHoldingLockedScreen("deviceLocked", null)).toBe(true);
  });

  it("should keep holding while the state is read again after a lock", () => {
    expect(isHoldingLockedScreen("readingState", { state: "x", afterLock: true })).toBe(true);
  });

  it("should not hold while the state is read without a lock before", () => {
    expect(isHoldingLockedScreen("readingState", { state: "x", afterLock: false })).toBe(false);
    expect(isHoldingLockedScreen("readingState", null)).toBe(false);
  });

  it("should not hold in any other state", () => {
    expect(isHoldingLockedScreen("checks.checksIdle", null)).toBe(false);
  });
});

describe("nextHeldState", () => {
  it("should forget everything when the machine has no state", () => {
    expect(nextHeldState({ state: "a", afterLock: false }, null, true, true)).toBeNull();
  });

  it("should remember the shown state as locked when the screen starts to hold", () => {
    expect(nextHeldState(null, "deviceLocked", true, true)).toEqual({
      state: "deviceLocked",
      afterLock: true,
    });
  });

  it("should keep the state held before the lock while holding", () => {
    expect(nextHeldState({ state: "setup", afterLock: false }, "deviceLocked", true, true)).toEqual(
      { state: "setup", afterLock: true },
    );
  });

  it("should keep the same object while it already holds after a lock", () => {
    const held = { state: "setup", afterLock: true };

    expect(nextHeldState(held, "readingState", true, true)).toBe(held);
  });

  it("should forget the state when the shown screen does not hold one", () => {
    expect(nextHeldState({ state: "a", afterLock: false }, "b", false, false)).toBeNull();
  });

  it("should keep the same object when the held screen state did not change", () => {
    const held = { state: "b", afterLock: false };

    expect(nextHeldState(held, "b", false, true)).toBe(held);
  });

  it("should remember a new screen state once the lock is over", () => {
    expect(nextHeldState({ state: "a", afterLock: true }, "b", false, true)).toEqual({
      state: "b",
      afterLock: false,
    });
  });
});
