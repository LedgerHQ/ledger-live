import { isDeviceOffDuringChecks, isResumingChecks } from "./deviceOff";
import { deviceLockedState, readingState } from "./heldState";

describe("isResumingChecks", () => {
  it.each(["awaitingSessionAfterFirmwareUpdate", readingState, "routing"])(
    "should resume checks of a seeded device returning from an OS update in %s",
    machineState => {
      expect(
        isResumingChecks({
          machineState,
          onboardedOnEntry: true,
          returningFromFirmwareUpdate: true,
        }),
      ).toBe(true);
    },
  );

  it.each(["awaitingSessionAfterFirmwareUpdate", readingState, "routing"])(
    "should resume checks of a device set up in this run returning from its held-back update in %s",
    machineState => {
      expect(
        isResumingChecks({
          machineState,
          onboardedOnEntry: false,
          returningFromFirmwareUpdate: true,
          heldBackUpdatePending: true,
        }),
      ).toBe(true);
    },
  );

  it("should not resume checks when not returning from an OS update or not seeded", () => {
    expect(
      isResumingChecks({
        machineState: readingState,
        onboardedOnEntry: true,
        returningFromFirmwareUpdate: false,
      }),
    ).toBe(false);
    expect(
      isResumingChecks({
        machineState: readingState,
        onboardedOnEntry: false,
        returningFromFirmwareUpdate: true,
      }),
    ).toBe(false);
    expect(
      isResumingChecks({
        machineState: readingState,
        onboardedOnEntry: null,
        returningFromFirmwareUpdate: true,
      }),
    ).toBe(false);
  });

  it("should not resume checks outside the waiting states or when state is null", () => {
    expect(
      isResumingChecks({
        machineState: deviceLockedState,
        onboardedOnEntry: true,
        returningFromFirmwareUpdate: true,
      }),
    ).toBe(false);
    expect(
      isResumingChecks({
        machineState: null,
        onboardedOnEntry: true,
        returningFromFirmwareUpdate: true,
      }),
    ).toBe(false);
  });
});

describe("isDeviceOffDuringChecks", () => {
  const holding = {
    machineState: "awaitingSession",
    held: { state: "checks.genuineCheck.running", afterLock: false },
    onboardedOnEntry: true as boolean | null,
    hasLiveDevice: true,
    returningFromFirmwareUpdate: false,
  };

  it("should hold the checks while the session is awaited", () => {
    expect(isDeviceOffDuringChecks(holding)).toBe(true);
  });

  it("should hold the checks while it is not known yet whether the device was onboarded", () => {
    expect(isDeviceOffDuringChecks({ ...holding, onboardedOnEntry: null })).toBe(true);
  });

  it.each([null, true] as const)(
    "should hold a startup deviceLocked screen when onboardedOnEntry is %s",
    onboardedOnEntry => {
      expect(
        isDeviceOffDuringChecks({
          ...holding,
          held: { state: deviceLockedState, afterLock: true },
          onboardedOnEntry,
        }),
      ).toBe(true);
    },
  );

  it.each([null, true] as const)(
    "should hold readingState with afterLock when readingState rendered before deviceLocked (onboardedOnEntry: %s)",
    onboardedOnEntry => {
      expect(
        isDeviceOffDuringChecks({
          ...holding,
          held: { state: readingState, afterLock: true },
          onboardedOnEntry,
        }),
      ).toBe(true);
    },
  );

  it("should not hold a startup deviceLocked screen when the device is being set up or has no live device", () => {
    expect(
      isDeviceOffDuringChecks({
        ...holding,
        held: { state: deviceLockedState, afterLock: true },
        onboardedOnEntry: false,
      }),
    ).toBe(false);
    expect(
      isDeviceOffDuringChecks({
        ...holding,
        held: { state: deviceLockedState, afterLock: true },
        onboardedOnEntry: null,
        hasLiveDevice: false,
      }),
    ).toBe(false);
  });

  it.each([readingState, "routing"])(
    "should hold the checks when the device switches off in %s while returning from an OS update",
    state => {
      expect(
        isDeviceOffDuringChecks({
          ...holding,
          held: { state, afterLock: false },
          returningFromFirmwareUpdate: true,
        }),
      ).toBe(true);
    },
  );

  it.each([
    ["the device is not returning from an OS update", { returningFromFirmwareUpdate: false }],
    [
      "the device is not known to be onboarded",
      { returningFromFirmwareUpdate: true, onboardedOnEntry: null },
    ],
  ])("should not hold readingState without afterLock when %s", (_, change) => {
    expect(
      isDeviceOffDuringChecks({
        ...holding,
        held: { state: readingState, afterLock: false },
        ...change,
      }),
    ).toBe(false);
  });

  it.each(["checks.firmwareUpdateOffered", "postSetupFirmware.firmwareUpdateOffered"])(
    "should hold the held-back update of a device set up in this run in %s",
    state => {
      expect(
        isDeviceOffDuringChecks({
          ...holding,
          held: { state, afterLock: false },
          onboardedOnEntry: false,
          heldBackUpdatePending: true,
        }),
      ).toBe(true);
    },
  );

  it.each([readingState, "routing"])(
    "should hold the checks when the device switches off in %s after its held-back update",
    state => {
      expect(
        isDeviceOffDuringChecks({
          ...holding,
          held: { state, afterLock: false },
          onboardedOnEntry: false,
          returningFromFirmwareUpdate: true,
          heldBackUpdatePending: true,
        }),
      ).toBe(true);
    },
  );

  it("should not hold the reading of a device set up in this run without a held-back update", () => {
    expect(
      isDeviceOffDuringChecks({
        ...holding,
        held: { state: readingState, afterLock: false },
        onboardedOnEntry: false,
        returningFromFirmwareUpdate: true,
      }),
    ).toBe(false);
  });

  it.each([
    ["the machine is not awaiting a session", { machineState: "checks.genuineCheck.running" }],
    ["the held screen is not a check", { held: { state: "deviceSetup.intro", afterLock: false } }],
    ["nothing is held", { held: null }],
    ["the device is being set up", { onboardedOnEntry: false }],
    ["there is no device to wait for", { hasLiveDevice: false }],
  ])("should not hold when %s", (_, change) => {
    expect(isDeviceOffDuringChecks({ ...holding, ...change })).toBe(false);
  });
});
