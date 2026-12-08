import type { DeviceOnboardingContext } from "@features/platform-device-onboarding";
import { firmwareOfferProps, toDeviceStartProps } from "./deviceStartProps";

const context = (overrides: Partial<DeviceOnboardingContext>) =>
  overrides as DeviceOnboardingContext;

describe("toDeviceStartProps", () => {
  it("should send everything the machine knows about the device", () => {
    expect(
      toDeviceStartProps(
        context({
          firmwareVersion: "1.4.0",
          firmwareVersionOnEntry: "1.4.0",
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
      onboardingDeviceVersion: "1.4.0",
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

describe("firmwareOfferProps", () => {
  const offered = (version: string, mcuUpdateRequired: boolean) =>
    ({ kind: "offered", update: { finalFirmware: { version }, mcuUpdateRequired } }) as never;

  it("should send the offered firmware, and whether the MCU needs an update", () => {
    expect(firmwareOfferProps(offered("2.9.0", true))).toEqual({
      available_firmware_version: "2.9.0",
      mcu_update_required: "yes",
    });
  });

  it("should leave out what is not known", () => {
    expect(firmwareOfferProps(null)).toEqual({});
    expect(firmwareOfferProps({ kind: "upToDate" })).toEqual({});
  });

  it("should keep the firmware read on entry after an OS update", () => {
    const sent = toDeviceStartProps(
      context({
        firmwareVersionOnEntry: "2.6.1",
        firmwareVersion: "2.7.0",
        firmware: offered("2.8.0", false),
      }),
    );

    expect(sent).toMatchObject({
      onboardingDeviceVersion: "2.6.1",
      updatedDeviceVersion: "2.7.0",
      available_firmware_version: "2.8.0",
      mcu_update_required: "no",
      firmware_check: "offered",
    });
  });
});

describe("toDeviceStartProps before the device state is read", () => {
  it("should not claim the device is not onboarded while it is not known", () => {
    const sent = toDeviceStartProps(context({ isOnboarded: false, onboardedOnEntry: null }));

    expect(sent).not.toHaveProperty("is_onboarded");
  });
});
