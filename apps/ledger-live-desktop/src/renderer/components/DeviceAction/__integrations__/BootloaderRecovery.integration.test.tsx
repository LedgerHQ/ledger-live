import React from "react";
import { DeviceModelId } from "@ledgerhq/types-devices";
import { render, screen, withFlagOverrides } from "tests/testSetup";
import { HOOKS_TRACKING_LOCATIONS } from "~/renderer/analytics/hooks/variables";
import DeviceAction from "../index";

jest.mock("~/renderer/hooks/useBuyDeviceIntercept", () => ({
  useBuyDeviceIntercept: () => true,
}));

jest.mock("LLD/features/OsUpdate/components/BootloaderRecoveryEntry", () => ({
  BootloaderRecoveryEntry: () => <div data-testid="bootloader-recovery-entry" />,
}));

const device = { deviceId: "device-1", modelId: DeviceModelId.stax, wired: true };
const onAutoRepair = jest.fn();
const onRetry = jest.fn();

const action = {
  useHook: jest.fn(() => ({
    device,
    deviceInfo: { isBootloader: true },
    onAutoRepair,
    onRetry,
  })),
  mapResult: jest.fn(),
};

const renderDeviceAction = (initialState = {}) =>
  render(
    <DeviceAction
      action={action}
      request={null}
      location={HOOKS_TRACKING_LOCATIONS.managerDashboard}
    />,
    { initialState },
  );

describe("DeviceAction - device in bootloader mode", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("offers the new OS update flow to repair the device when the flag is on", () => {
    renderDeviceAction(withFlagOverrides({ ldmkOsUpdates: { enabled: true } }));

    expect(screen.getByTestId("bootloader-recovery-entry")).toBeVisible();
  });

  it("keeps the legacy repair step when the flag is off", async () => {
    const { user } = renderDeviceAction();

    expect(screen.queryByTestId("bootloader-recovery-entry")).toBeNull();
    await user.click(screen.getByRole("button", { name: "Continue" }));

    expect(onAutoRepair).toHaveBeenCalledTimes(1);
  });

  it("keeps the legacy repair step for a flow that cannot auto repair", () => {
    action.useHook.mockReturnValueOnce({
      device,
      deviceInfo: { isBootloader: true },
      onAutoRepair: undefined,
      onRetry,
    } as never);

    renderDeviceAction(withFlagOverrides({ ldmkOsUpdates: { enabled: true } }));

    expect(screen.queryByTestId("bootloader-recovery-entry")).toBeNull();
  });
});
