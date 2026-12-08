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
    ).toEqual({ deviceVersion: null });
  });

  it("should never send the device or session id", () => {
    const sent = toDeviceStartProps(
      context({ deviceId: "secret-device-id", sessionId: "secret-session" as never }),
    );

    expect(JSON.stringify(sent)).not.toContain("secret");
  });

  it.each([
    ["apexp", "apex"],
    ["flex", "europa"],
    ["nanoX", "nanoX"],
  ])("should send the %s model with the app's name %s", (deviceModelId, modelId) => {
    const sent = toDeviceStartProps(
      context({ deviceModelId: deviceModelId as DeviceOnboardingContext["deviceModelId"] }),
    );

    expect(sent.modelId).toBe(modelId);
  });
});

describe("firmwareOfferProps", () => {
  it("should send the current and the offered firmware, and whether the MCU needs an update", () => {
    expect(
      firmwareOfferProps({
        currentVersion: "2.8.0",
        availableVersion: "2.9.0",
        mcuUpdateRequired: true,
      }),
    ).toEqual({
      deviceVersion: "2.8.0",
      available_firmware_version: "2.9.0",
      mcu_update_required: "yes",
    });
  });

  it("should leave out what is not known", () => {
    expect(firmwareOfferProps({ currentVersion: null, availableVersion: null })).toEqual({});
  });

  it("should send the offered firmware from the machine context", () => {
    const sent = toDeviceStartProps(
      context({
        firmwareVersion: "2.8.0",
        firmware: {
          kind: "offered",
          update: {
            finalFirmware: { version: "2.9.0" },
            mcuUpdateRequired: false,
          },
        } as never,
      }),
    );

    expect(sent).toMatchObject({
      deviceVersion: "2.8.0",
      available_firmware_version: "2.9.0",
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
