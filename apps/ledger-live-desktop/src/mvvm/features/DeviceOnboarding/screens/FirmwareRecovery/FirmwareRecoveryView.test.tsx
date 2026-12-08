import React from "react";
import { render, screen } from "tests/testSetup";
import type { Result } from "@ledgerhq/live-common/hw/actions/manager";
import { FirmwareRecoveryView } from "./FirmwareRecoveryView";

jest.mock("~/renderer/screens/manager/Dashboard", () => ({
  __esModule: true,
  default: () => <div data-testid="dashboard" />,
}));

const recovery = { device: { deviceId: "" }, deviceInfo: { isOSU: true } } as unknown as Result;

function renderView(overrides: Partial<React.ComponentProps<typeof FirmwareRecoveryView>> = {}) {
  const props = {
    action: {} as never,
    recovery,
    onResult: jest.fn(),
    onRecoveryEnd: jest.fn(),
    onError: jest.fn(),
    firmwareError: null,
    attempt: 0,
    connectionKey: 0,
    onFirmwareError: jest.fn(),
    onRetryFirmware: jest.fn(),
    ...overrides,
  };
  const view = render(<FirmwareRecoveryView {...props} />);
  return { ...view, props };
}

describe("FirmwareRecoveryView", () => {
  it("shows the update while the firmware lookup works", () => {
    renderView();

    expect(screen.getByTestId("dashboard")).toBeInTheDocument();
  });

  it("offers to retry or go back when the firmware lookup failed", async () => {
    const { props, user } = renderView({ firmwareError: new Error("offline") });

    await user.click(screen.getByRole("button", { name: "Retry" }));
    await user.click(screen.getByRole("button", { name: "Back" }));

    expect(screen.queryByTestId("dashboard")).toBeNull();
    expect(props.onRetryFirmware).toHaveBeenCalledTimes(1);
    expect(props.onRecoveryEnd).toHaveBeenCalledTimes(1);
  });
});
