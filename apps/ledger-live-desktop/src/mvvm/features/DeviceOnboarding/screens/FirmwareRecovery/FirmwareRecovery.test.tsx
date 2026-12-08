import React from "react";
import { render, screen } from "tests/testSetup";
import type { Result } from "@ledgerhq/live-common/hw/actions/manager";
import FirmwareRecovery from "./index";

const mockNavigate = jest.fn();
jest.mock("react-router", () => ({
  ...jest.requireActual("react-router"),
  useNavigate: () => mockNavigate,
}));

jest.mock("~/renderer/hooks/useConnectAppAction", () => ({
  useConnectManagerAction: () => ({}),
}));

const mockResult = { device: { deviceId: "" }, deviceInfo: { isOSU: false } } as unknown as Result;
jest.mock("~/renderer/components/DeviceAction", () => ({
  __esModule: true,
  default: ({ onResult }: { onResult: (result: Result) => void }) => (
    <button onClick={() => onResult(mockResult)}>connect</button>
  ),
}));

describe("FirmwareRecovery", () => {
  beforeEach(() => jest.clearAllMocks());

  it("connects the device and returns to the funnel once it is no longer in recovery", async () => {
    const { user } = render(<FirmwareRecovery />);

    await user.click(screen.getByRole("button", { name: "connect" }));

    expect(mockNavigate).toHaveBeenCalledTimes(1);
  });
});
