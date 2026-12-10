import { isDeviceOffDuringChecks } from "./deviceOff";
import {
  deviceLockedState,
  isHoldingLockedScreen,
  nextHeldState,
  nextStartupLockHold,
  readingState,
  startupLockHeldState,
  type HeldState,
} from "./heldState";

describe("nextStartupLockHold", () => {
  it("should hold the startup lock once deviceLocked is seen", () => {
    expect(nextStartupLockHold(null, deviceLockedState)).toBe(startupLockHeldState);
  });

  it("should keep the hold through readingState and awaitingSession", () => {
    expect(nextStartupLockHold(startupLockHeldState, readingState)).toBe(startupLockHeldState);
    expect(nextStartupLockHold(startupLockHeldState, "awaitingSession")).toBe(startupLockHeldState);
  });

  it("should drop the hold once the machine routes or starts", () => {
    expect(nextStartupLockHold(startupLockHeldState, "routing")).toBeNull();
    expect(nextStartupLockHold(startupLockHeldState, "awaitingStart")).toBeNull();
    expect(nextStartupLockHold(startupLockHeldState, "checks.checksIdle")).toBeNull();
    expect(nextStartupLockHold(startupLockHeldState, null)).toBeNull();
  });

  it("should not start a hold from readingState or awaitingSession alone", () => {
    expect(nextStartupLockHold(null, readingState)).toBeNull();
    expect(nextStartupLockHold(null, "awaitingSession")).toBeNull();
  });

  it("should seed a funnel that recovers a device unplugged from the startup lock", () => {
    expect(
      isDeviceOffDuringChecks({
        machineState: "awaitingSession",
        held: startupLockHeldState,
        onboardedOnEntry: null,
        hasLiveDevice: true,
        returningFromFirmwareUpdate: false,
      }),
    ).toBe(true);
  });
});

describe("isHoldingLockedScreen", () => {
  it("should hold while the machine is in deviceLocked", () => {
    expect(isHoldingLockedScreen(deviceLockedState, null)).toBe(true);
    expect(
      isHoldingLockedScreen(deviceLockedState, { state: "checks.checksIdle", afterLock: false }),
    ).toBe(true);
  });

  it("should hold readingState only when returning from a lock", () => {
    expect(isHoldingLockedScreen(readingState, { state: deviceLockedState, afterLock: true })).toBe(
      true,
    );
    expect(isHoldingLockedScreen(readingState, { state: readingState, afterLock: false })).toBe(
      false,
    );
    expect(isHoldingLockedScreen(readingState, null)).toBe(false);
  });

  it("should not hold other states", () => {
    expect(
      isHoldingLockedScreen("awaitingSession", { state: deviceLockedState, afterLock: true }),
    ).toBe(false);
    expect(isHoldingLockedScreen("checks.checksIdle", null)).toBe(false);
    expect(isHoldingLockedScreen(null, null)).toBe(false);
  });
});

describe("nextHeldState", () => {
  it("should return null when machineState is null", () => {
    expect(nextHeldState({ state: "checks.checksIdle", afterLock: false }, null, true, true)).toBe(
      null,
    );
  });

  it("should seed held state with deviceLocked when the first render is already locked", () => {
    expect(nextHeldState(null, deviceLockedState, true, true)).toEqual({
      state: deviceLockedState,
      afterLock: true,
    });
  });

  it("should preserve readingState with afterLock when readingState renders before deviceLocked", () => {
    const initial = nextHeldState(null, readingState, false, true);
    expect(initial).toEqual({ state: readingState, afterLock: false });

    const locked = nextHeldState(initial, deviceLockedState, true, true);
    expect(locked).toEqual({ state: readingState, afterLock: true });

    const stillHeld = nextHeldState(locked, "awaitingSession", true, true);
    expect(stillHeld).toBe(locked);
  });

  it("should keep the same object reference while already holding after a lock", () => {
    const held: HeldState = { state: "checks.genuineCheck.running", afterLock: true };
    expect(nextHeldState(held, "awaitingSession", true, true)).toBe(held);
    expect(nextHeldState(held, readingState, true, true)).toBe(held);
  });

  it("should clear afterLock once a normal screen-holding state resumes", () => {
    const held: HeldState = { state: deviceLockedState, afterLock: true };
    expect(nextHeldState(held, "checks.checksIdle", false, true)).toEqual({
      state: "checks.checksIdle",
      afterLock: false,
    });
  });

  it("should keep the same reference when the screen-holding state has not changed", () => {
    const held: HeldState = { state: "checks.checksIdle", afterLock: false };
    expect(nextHeldState(held, "checks.checksIdle", false, true)).toBe(held);
  });

  it("should clear held state when not holding and the built screen does not hold", () => {
    const held: HeldState = { state: deviceLockedState, afterLock: true };
    expect(nextHeldState(held, "awaitingSession", false, false)).toBeNull();
  });
});
