import React from "react";
import { render, screen, waitFor } from "tests/testSetup";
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

jest.mock("@ledgerhq/live-common/hw/getDeviceInfo", () => ({
  __esModule: true,
  default: () => Promise.resolve({ isOSU: false, isBootloader: false }),
}));
jest.mock("@ledgerhq/live-common/hw/deviceAccess", () => ({
  withDevice: () => (job: (transport: unknown) => unknown) => job({}),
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

    await waitFor(() => expect(mockNavigate).toHaveBeenCalledTimes(1));
  });
});
