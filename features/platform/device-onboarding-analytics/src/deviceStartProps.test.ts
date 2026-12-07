import type { DeviceOnboardingContext } from "@features/platform-device-onboarding";
import { toDeviceStartProps } from "./deviceStartProps";

const context = (overrides: Partial<DeviceOnboardingContext>) =>
  overrides as DeviceOnboardingContext;

describe("toDeviceStartProps", () => {
  it("should send everything the machine knows about the device", () => {
    expect(
      toDeviceStartProps(
        context({
          firmwareVersion: "1.4.0",
          isOnboarded: false,
          onboardedOnEntry: false,
          lastDeviceState: {
            isOnboarded: false,
            isInRecoveryMode: false,
            managerAllowed: true,
            currentOnboardingStep: "choose-name",
            seedWordIndex: 0,
            seedPhraseWordCount: 24,
            recoveryKeyStatus: "none",
          },
          currentSetupStep: "pin",
          firmware: { kind: "upToDate" },
          returningFromFirmwareUpdate: false,
          updateAfterSetup: true,
        }),
      ),
    ).toEqual({
      deviceVersion: "1.4.0",
      is_onboarded: "no",
      onboarded_on_entry: "no",
      device_in_recovery_mode: "no",
      device_manager_allowed: "yes",
      device_onboarding_step: "choose-name",
      recovery_key_status: "none",
      setup_step: "pin",
      firmware_check: "upToDate",
      returning_from_firmware_update: "no",
      update_after_setup: "yes",
    });
  });

  it("should leave out what the machine does not know yet", () => {
    expect(
      toDeviceStartProps(
        context({
          firmwareVersion: null,
          onboardedOnEntry: null,
          lastDeviceState: null,
          currentSetupStep: null,
          firmware: null,
        }),
      ),
    ).toEqual({});
  });

  it("should never send the device or session id", () => {
    const sent = toDeviceStartProps(
      context({ deviceId: "secret-device-id", sessionId: "secret-session" as never }),
    );

    expect(JSON.stringify(sent)).not.toContain("secret");
  });
});
