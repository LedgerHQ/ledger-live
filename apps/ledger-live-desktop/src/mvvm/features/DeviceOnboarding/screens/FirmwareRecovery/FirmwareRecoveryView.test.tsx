import React from "react";
import { render, screen } from "tests/testSetup";
import type { Result } from "@ledgerhq/live-common/hw/actions/manager";
import { FirmwareRecoveryView } from "./FirmwareRecoveryView";

jest.mock("~/renderer/components/DeviceAction", () => ({
  __esModule: true,
  default: ({ onRepairCancelled }: { onRepairCancelled: () => void }) => (
    <button onClick={onRepairCancelled}>cancel repair</button>
  ),
}));

jest.mock("~/renderer/screens/manager/FirmwareUpdate", () => ({
  __esModule: true,
  default: ({ onUpdateCancelled }: { onUpdateCancelled: () => void }) => (
    <button onClick={onUpdateCancelled}>cancel update</button>
  ),
}));

const recovery = { device: { deviceId: "" }, deviceInfo: { isOSU: true } } as unknown as Result;

function renderView(overrides: Partial<React.ComponentProps<typeof FirmwareRecoveryView>> = {}) {
  const props = {
    action: {} as never,
    recovery,
    onResult: jest.fn(),
    onRecoveryEnd: jest.fn(),
    onError: jest.fn(),
    firmware: null,
    firmwareError: null,
    connectionKey: 0,
    onRetryFirmware: jest.fn(),
    ...overrides,
  };
  const view = render(<FirmwareRecoveryView {...props} />);
  return { ...view, props };
}

describe("FirmwareRecoveryView", () => {
  it("shows the firmware update once the device is in recovery", () => {
    renderView();

    expect(screen.getByRole("button", { name: "cancel update" })).toBeInTheDocument();
  });

  it("returns to the funnel when the update is cancelled", async () => {
    const { props, user } = renderView();

    await user.click(screen.getByRole("button", { name: "cancel update" }));

    expect(props.onRecoveryEnd).toHaveBeenCalledTimes(1);
  });

  it("offers to retry or go back when the firmware lookup failed", async () => {
    const { props, user } = renderView({ firmwareError: new Error("offline") });

    await user.click(screen.getByRole("button", { name: "Retry" }));
    await user.click(screen.getByRole("button", { name: "Back" }));

    expect(screen.queryByRole("button", { name: "cancel update" })).toBeNull();
    expect(props.onRetryFirmware).toHaveBeenCalledTimes(1);
    expect(props.onRecoveryEnd).toHaveBeenCalledTimes(1);
  });

  it("returns to the funnel when the bootloader repair is cancelled", async () => {
    const { props, user } = renderView({ recovery: null });

    await user.click(screen.getByRole("button", { name: "cancel repair" }));

    expect(props.onRecoveryEnd).toHaveBeenCalledTimes(1);
  });
});
