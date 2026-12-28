import { OnboardingStep, SeedPath } from "@features/platform-device-onboarding";
import {
  holdsPreviousStage,
  holdsStageAfterSetup,
  holdsUnseededStage,
  isOsCheckAfterSetup,
  sameStage,
  setupRecoversDrop,
  toSetupChecks,
  toUnseededDone,
  toUnseededStage,
  waitsForUpdatedDevice,
} from "./unseededSetup";
import type { SetupScreenStage } from "../screens/Setup/types";

describe("isOsCheckAfterSetup", () => {
  it("should be an OS check once a seeded Nano that held its update back runs the checks", () => {
    expect(isOsCheckAfterSetup("checks.checksIdle", true, true)).toBe(true);
    expect(isOsCheckAfterSetup("setupExit", true, true)).toBe(true);
  });

  it("should not be one without a held-back update, a seeded device or a state", () => {
    expect(isOsCheckAfterSetup("checks.checksIdle", true, false)).toBe(false);
    expect(isOsCheckAfterSetup("checks.checksIdle", false, true)).toBe(false);
    expect(isOsCheckAfterSetup(null, true, true)).toBe(false);
    expect(isOsCheckAfterSetup("deviceSetup.pin", true, true)).toBe(false);
  });
});

describe("waitsForUpdatedDevice", () => {
  it("should wait while the device reboots after the held-back update", () => {
    expect(waitsForUpdatedDevice("awaitingSessionAfterFirmwareUpdate", true, true)).toBe(true);
    expect(waitsForUpdatedDevice("routing", true, true)).toBe(true);
  });

  it("should not wait in any other case", () => {
    expect(waitsForUpdatedDevice("routing", false, true)).toBe(false);
    expect(waitsForUpdatedDevice("routing", true, false)).toBe(false);
    expect(waitsForUpdatedDevice("checks.checksIdle", true, true)).toBe(false);
    expect(waitsForUpdatedDevice(null, true, true)).toBe(false);
  });
});

describe("holdsPreviousStage", () => {
  it("should hold while the setup waits or the device is locked, read again or dropped", () => {
    for (const state of [
      "deviceSetup.waiting",
      "deviceLocked",
      "readingState",
      "awaitingSession",
    ]) {
      expect(holdsPreviousStage(state, null)).toBe(true);
    }
  });

  it("should hold a setup step during the safety warning", () => {
    expect(holdsPreviousStage("deviceSetup.pin", OnboardingStep.SafetyWarning)).toBe(true);
    expect(holdsPreviousStage("checks.checksIdle", OnboardingStep.SafetyWarning)).toBe(false);
  });

  it("should not hold a normal step or an unknown state", () => {
    expect(holdsPreviousStage("deviceSetup.pin", null)).toBe(false);
    expect(holdsPreviousStage(null, null)).toBe(false);
  });
});

describe("holdsStageAfterSetup", () => {
  it("should hold the stage while the setup re-runs silent checks after a reconnect", () => {
    for (const state of [
      "checks.genuineCheck",
      "checks.firmwareCheck",
      "checks.checksSucceeded",
      "routing",
      "awaitingSessionAfterFirmwareUpdate",
    ]) {
      expect(holdsStageAfterSetup(state, true, false)).toBe(true);
    }
  });

  it("should not hold interactive check states or setupExit", () => {
    for (const state of [
      "checks.checksIdle",
      "checks.genuineFailed",
      "checks.notGenuineSupport",
      "checks.firmwareCheckFailed",
      "checks.firmwareUpdateOffered",
      "setupExit",
    ]) {
      expect(holdsStageAfterSetup(state, true, false)).toBe(false);
    }
  });

  it("should not hold without a setup in progress, with the OS check, or with no state", () => {
    expect(holdsStageAfterSetup("checks.genuineCheck", false, false)).toBe(false);
    expect(holdsStageAfterSetup("checks.genuineCheck", true, true)).toBe(false);
    expect(holdsStageAfterSetup(null, true, false)).toBe(false);
  });

  it("should not hold a setup step", () => {
    expect(holdsStageAfterSetup("deviceSetup.pin", true, false)).toBe(false);
  });
});

describe("holdsUnseededStage", () => {
  const options = {
    currentStep: null,
    seeded: true,
    hasSetupProgress: true,
    updateAfterSetup: false,
    osCheck: false,
  };

  it("should hold the stage after a reconnect during the setup", () => {
    expect(holdsUnseededStage("checks.genuineCheck", options)).toBe(true);
  });

  it("should not hold a normal step", () => {
    expect(holdsUnseededStage("deviceSetup.pin", { ...options, seeded: false })).toBe(false);
  });
});

describe("toUnseededStage after a reconnect", () => {
  const device = { modelId: "nanoX" };
  const base = {
    currentStep: null,
    reportsRecoveryKey: false,
    updateAfterSetup: false,
    osCheck: false,
  };

  it("should show no stage while silent checks hold the setup stage", () => {
    expect(
      toUnseededStage(device, "checks.genuineCheck", { ...base, hasSetupProgress: true }),
    ).toBeNull();
  });

  it("should show the check stage on interactive or failed check states", () => {
    for (const state of [
      "checks.checksIdle",
      "checks.genuineFailed",
      "checks.firmwareUpdateOffered",
    ]) {
      expect(toUnseededStage(device, state, { ...base, hasSetupProgress: true })).toMatchObject({
        kind: "checks",
        index: 0,
      });
    }
  });

  it("should show the first check stage on a device restart", () => {
    expect(
      toUnseededStage(device, "checks.genuineCheck", { ...base, hasSetupProgress: false }),
    ).toMatchObject({ kind: "checks", index: 0 });
  });
});

describe("setupRecoversDrop", () => {
  it("should recover a dropped session unless the funnel already does", () => {
    expect(setupRecoversDrop("awaitingSession", undefined)).toBe(true);
    expect(setupRecoversDrop("awaitingSession", false)).toBe(true);
    expect(setupRecoversDrop("awaitingSession", true)).toBe(false);
    expect(setupRecoversDrop("deviceSetup.pin", false)).toBe(false);
  });
});

describe("toUnseededDone", () => {
  const base = { pastRecover: false, recoverAvailable: true };

  it("should show nothing when the seed is not new", () => {
    expect(toUnseededDone({ ...base, seedPath: SeedPath.RestorePhrase })).toBeNull();
    expect(toUnseededDone({ ...base, seedPath: null })).toBeNull();
  });

  it("should end without the Recover pitch when Recover is not available", () => {
    expect(
      toUnseededDone({ ...base, seedPath: SeedPath.NewSeed, recoverAvailable: false }),
    ).toEqual({
      status: "success",
      sawRecoverPitch: false,
    });
  });

  it("should show the Recover pitch of a new seed first", () => {
    expect(toUnseededDone({ ...base, seedPath: SeedPath.NewSeed })).toEqual({
      status: "recoverNewSeed",
    });
  });

  it("should end after the Recover pitch was answered", () => {
    expect(toUnseededDone({ ...base, seedPath: SeedPath.NewSeed, pastRecover: true })).toEqual({
      status: "success",
      sawRecoverPitch: true,
    });
  });
});

describe("sameStage", () => {
  const stage = { kind: "setup", index: 1, total: 3 } as unknown as SetupScreenStage;

  it("should differ from nothing", () => {
    expect(sameStage(stage, null)).toBe(false);
  });

  it("should match an equal stage and differ on a changed index", () => {
    expect(sameStage(stage, { ...stage })).toBe(true);
    expect(sameStage(stage, { ...stage, index: 2 } as SetupScreenStage)).toBe(false);
  });
});

describe("toSetupChecks", () => {
  function input(overrides: Partial<Parameters<typeof toSetupChecks>[0]> = {}) {
    return {
      checksPaused: false,
      genuineFailureKind: null,
      deviceNotGenuine: false,
      firmwareVersion: null,
      availableFirmwareVersion: null,
      skipNeedsConfirmation: false,
      send: jest.fn(),
      ...overrides,
    };
  }

  it("should have no checks outside the checks states", () => {
    expect(toSetupChecks(input(), "deviceSetup.pin", false)).toBeNull();
  });

  it("should send RETRY when the idle checks start", () => {
    const send = jest.fn();

    toSetupChecks(input({ send }), "checks.checksIdle", false)?.onStart();

    expect(send).toHaveBeenCalledWith({ type: "RETRY" });
  });

  it("should offer to skip a failed OS check only after setup", () => {
    expect(
      toSetupChecks(input(), "checks.firmwareCheckFailed", true)?.onSkipFirmwareCheck,
    ).toBeDefined();
    expect(
      toSetupChecks(input(), "checks.firmwareCheckFailed", false)?.onSkipFirmwareCheck,
    ).toBeUndefined();
  });
});
