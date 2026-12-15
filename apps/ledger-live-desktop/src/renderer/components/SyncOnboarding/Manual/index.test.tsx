import React from "react";
import { act, render } from "tests/testSetup";
import { DeviceModelId } from "@ledgerhq/devices";
import { Device } from "@ledgerhq/live-common/hw/actions/types";
import { OnboardingStep } from "@ledgerhq/live-common/hw/extractOnboardingState";
import { SeedPhraseType } from "@ledgerhq/types-live";
import { useOnboardingStatePolling } from "@ledgerhq/live-common/onboarding/hooks/useOnboardingStatePolling";
import { useToggleOnboardingEarlyCheck } from "@ledgerhq/live-common/deviceSDK/hooks/useToggleOnboardingEarlyChecks";
import { addDevice } from "~/renderer/actions/devices";
import SyncOnboardingScreen from ".";
import SyncOnboardingCompanion from "LLD/features/Onboarding/screens/SyncOnboardingCompanion";
import InstallSetOfApps from "~/renderer/components/OnboardingAppInstall/InstallSetOfApps";
import EarlySecurityChecks from "./EarlySecurityChecks";

jest.mock("@ledgerhq/live-common/onboarding/hooks/useOnboardingStatePolling", () => ({
  useOnboardingStatePolling: jest.fn(),
}));

jest.mock("@ledgerhq/live-common/deviceSDK/hooks/useToggleOnboardingEarlyChecks", () => ({
  useToggleOnboardingEarlyCheck: jest.fn(),
}));

jest.mock("./EarlySecurityChecks", () => ({
  __esModule: true,
  default: jest.fn(() => null),
}));

jest.mock("LLD/features/Onboarding/screens/SyncOnboardingCompanion", () => ({
  __esModule: true,
  default: jest.fn(() => null),
}));

jest.mock("~/renderer/components/OnboardingAppInstall/InstallSetOfApps", () => ({
  __esModule: true,
  default: jest.fn(() => null),
}));

jest.mock("./EarlySecurityChecks/useChangeLanguagePrompt", () => ({
  useChangeLanguagePrompt: jest.fn(),
}));

jest.mock("~/renderer/hooks/useConnectAppAction", () => ({
  useConnectManagerAction: () => ({ useHook: jest.fn() }),
}));

const mockedUseOnboardingStatePolling = jest.mocked(useOnboardingStatePolling);
const mockedUseToggleOnboardingEarlyCheck = jest.mocked(useToggleOnboardingEarlyCheck);
const mockedEarlySecurityChecks = jest.mocked(EarlySecurityChecks);
const mockedSyncOnboardingCompanion = jest.mocked(SyncOnboardingCompanion);
const mockedInstallSetOfApps = jest.mocked(InstallSetOfApps);

const deviceA: Device = {
  deviceId: "device-a",
  deviceName: "Device A",
  modelId: DeviceModelId.nanoX,
  wired: true,
};

const deviceB: Device = {
  deviceId: "device-b",
  deviceName: "Device B",
  modelId: DeviceModelId.nanoX,
  wired: true,
};

function mockOnboardingStep(currentOnboardingStep: OnboardingStep, resetStates = jest.fn()) {
  mockedUseOnboardingStatePolling.mockReturnValue({
    onboardingState: {
      currentOnboardingStep,
      isOnboarded: false,
      isInRecoveryMode: false,
      seedPhraseType: SeedPhraseType.TwentyFour,
      currentSeedWordIndex: 0,
      charonSupported: false,
      charonStatus: null,
    },
    allowedError: null,
    fatalError: null,
    lockedDevice: false,
    resetStates,
  });
  return resetStates;
}

function renderScreen(
  currentDevice: Device,
  currentOnboardingStep = OnboardingStep.OnboardingEarlyCheck,
) {
  const resetStates = mockOnboardingStep(currentOnboardingStep);
  mockedUseToggleOnboardingEarlyCheck.mockReturnValue({
    state: { toggleStatus: "none", lockedDevice: false, error: null },
  });

  const rendered = render(<SyncOnboardingScreen deviceModelId="nanoX" />, {
    initialState: {
      devices: { currentDevice, devices: [currentDevice] },
    },
  });

  return { ...rendered, resetStates };
}

function lastRenderedDeviceProp() {
  const calls = mockedEarlySecurityChecks.mock.calls;
  return calls.length ? calls[calls.length - 1][0].device : undefined;
}

function lastEarlySecurityChecksProps() {
  const calls = mockedEarlySecurityChecks.mock.calls;
  return calls[calls.length - 1][0];
}

function companionDeviceIds() {
  return mockedSyncOnboardingCompanion.mock.calls.map(call => call[0].device.deviceId);
}

describe("SyncOnboardingScreen (Manual)", () => {
  it("forces a re-validation when the connected device changes mid-flow (DONJON-1409)", () => {
    const { store, resetStates } = renderScreen(deviceA);

    expect(lastRenderedDeviceProp()?.deviceId).toBe("device-a");

    act(() => {
      store.dispatch(addDevice(deviceB));
    });

    expect(resetStates).toHaveBeenCalled();
    // `currentStep` is forced back to "loading" as soon as the change is detected,
    // so the new device is never handed to the (now-stale) check component.
    expect(
      mockedEarlySecurityChecks.mock.calls.some(call => call[0].device.deviceId === "device-b"),
    ).toBe(false);
  });

  it("does not reset when the same device is dispatched again", () => {
    const { store, resetStates } = renderScreen(deviceA);
    const callsBeforeRedispatch = mockedEarlySecurityChecks.mock.calls.length;

    act(() => {
      store.dispatch(addDevice({ ...deviceA }));
    });

    expect(resetStates).not.toHaveBeenCalled();
    expect(lastRenderedDeviceProp()?.deviceId).toBe("device-a");
    expect(mockedEarlySecurityChecks.mock.calls.length).toBeGreaterThanOrEqual(
      callsBeforeRedispatch,
    );
  });

  it("forces the early security checks before the companion for an unverified device", () => {
    renderScreen(deviceA, OnboardingStep.SetupChoice);

    expect(companionDeviceIds()).toEqual([]);
    expect(lastRenderedDeviceProp()?.deviceId).toBe("device-a");

    act(() => {
      lastEarlySecurityChecksProps().onGenuineCheckPassed("device-a");
    });
    act(() => {
      lastEarlySecurityChecksProps().onComplete();
    });

    expect(companionDeviceIds()).toContain("device-a");
  });

  it("never runs the companion on a replacement device reporting a post-check state", () => {
    const { store } = renderScreen(deviceA, OnboardingStep.SetupChoice);
    act(() => {
      lastEarlySecurityChecksProps().onGenuineCheckPassed("device-a");
    });
    act(() => {
      lastEarlySecurityChecksProps().onComplete();
    });
    expect(companionDeviceIds()).toContain("device-a");

    mockOnboardingStep(OnboardingStep.Pin);
    act(() => {
      store.dispatch(addDevice(deviceB));
    });

    expect(companionDeviceIds()).not.toContain("device-b");
    expect(lastRenderedDeviceProp()?.deviceId).toBe("device-b");
  });

  describe("when the OS update flow leaves", () => {
    function startOsUpdateOnVerifiedDevice() {
      const rendered = renderScreen(deviceA, OnboardingStep.SetupChoice);
      act(() => {
        lastEarlySecurityChecksProps().onGenuineCheckPassed("device-a");
      });
      act(() => {
        lastEarlySecurityChecksProps().onOsUpdateRunningChange(true);
      });
      act(() => {
        rendered.store.dispatch(addDevice(deviceB));
      });
      return rendered;
    }

    it("verifies the reconnected device again after a completed update, without a reset", () => {
      const { resetStates } = startOsUpdateOnVerifiedDevice();

      act(() => {
        lastEarlySecurityChecksProps().onOsUpdateRunningChange(false, true);
      });
      act(() => {
        lastEarlySecurityChecksProps().onComplete();
      });
      expect(resetStates).not.toHaveBeenCalled();
      expect(companionDeviceIds()).not.toContain("device-b");

      act(() => {
        lastEarlySecurityChecksProps().onGenuineCheckPassed("device-b");
      });
      act(() => {
        lastEarlySecurityChecksProps().onComplete();
      });
      expect(companionDeviceIds()).toContain("device-b");
    });

    it("does not let a device swapped in on the success screen skip the genuine check", () => {
      const { store } = startOsUpdateOnVerifiedDevice();
      const swappedDevice: Device = { ...deviceB, deviceId: "device-swapped" };

      mockOnboardingStep(OnboardingStep.Pin);
      act(() => {
        store.dispatch(addDevice(swappedDevice));
      });
      act(() => {
        lastEarlySecurityChecksProps().onOsUpdateRunningChange(false, true);
      });

      expect(companionDeviceIds()).not.toContain("device-swapped");
    });

    it("does not verify a replacement device when leaving without completing the update", () => {
      const { resetStates } = startOsUpdateOnVerifiedDevice();

      mockOnboardingStep(OnboardingStep.Pin, resetStates);
      act(() => {
        lastEarlySecurityChecksProps().onOsUpdateRunningChange(false, false);
      });

      expect(resetStates).toHaveBeenCalled();
      expect(companionDeviceIds()).not.toContain("device-b");
    });
  });

  it("only restores apps after a firmware update on a verified device", () => {
    renderScreen(deviceA);

    act(() => {
      lastEarlySecurityChecksProps().onFirmwareUpdateClose(["Bitcoin"]);
    });
    expect(mockedInstallSetOfApps).not.toHaveBeenCalled();

    act(() => {
      lastEarlySecurityChecksProps().onGenuineCheckPassed("device-a");
    });
    expect(mockedInstallSetOfApps.mock.lastCall?.[0].device.deviceId).toBe("device-a");
  });
});
