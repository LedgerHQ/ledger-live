import { DeviceModelId as DmkDeviceModelId } from "@ledgerhq/device-management-kit";
import type { DeviceOnboardingContext } from "@features/platform-device-onboarding";
import { exitOutcome } from "./exitOutcome";

describe("exitOutcome", () => {
  it.each([
    ["completed", {}, "done"],
    ["offerLedgerSync", {}, "syncOffer"],
    ["resumeFirmwareUpdate", {}, "aborted"],
    ["userQuit", { genuine: true }, "done"],
    ["userQuit", { genuine: false }, "aborted"],
    ["legacyFallback", { seeded: false }, "legacy"],
    ["legacyFallback", { genuine: true }, "done"],
    ["legacyFallback", { genuine: false }, "aborted"],
    ["legacyFallback", { genuine: false, firmwareVersion: null }, "legacy"],
    [
      "legacyFallback",
      { genuine: true, onboardedOnEntry: true, connectSeededDevice: false },
      "legacy",
    ],
  ] as const)("should end the funnel on %s %o as %s", (reason, overrides, outcome) => {
    expect(exitOutcome(reason, exitContext(overrides))).toBe(outcome);
  });
});

function exitContext({
  genuine = false,
  seeded = true,
  firmwareVersion = "2.4.0",
  onboardedOnEntry,
  connectSeededDevice,
}: {
  genuine?: boolean;
  seeded?: boolean;
  firmwareVersion?: string | null;
  onboardedOnEntry?: boolean;
  connectSeededDevice?: boolean;
}): DeviceOnboardingContext {
  return {
    sessionId: "session-1",
    isOnboarded: seeded,
    firmwareVersion,
    deviceModelId: DmkDeviceModelId.STAX,
    genuineVerdict: { sessionId: "session-1", isGenuine: genuine },
    onboardedOnEntry,
    connectSeededDevice,
  } as DeviceOnboardingContext;
}
