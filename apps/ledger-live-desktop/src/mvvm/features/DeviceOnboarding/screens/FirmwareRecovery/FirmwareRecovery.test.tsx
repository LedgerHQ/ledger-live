import React from "react";
import { render, screen, waitFor } from "tests/testSetup";
import type { Result } from "@ledgerhq/live-common/hw/actions/manager";
import { OsUpdateFlowMode } from "@features/flow-device-os-update";
import { useStartOsUpdateRecovery } from "LLD/features/OsUpdate/components/OsUpdateRecovery";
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

jest.mock("LLD/features/OsUpdate/components/OsUpdateRecovery", () => {
  const actual = jest.requireActual("LLD/features/OsUpdate/components/OsUpdateRecovery");
  return {
    ...actual,
    OsUpdateRecovery: ({ onDone }: { onDone: () => void }) => (
      <button onClick={onDone}>finish recovery</button>
    ),
  };
});

const mockResult = { device: { deviceId: "" }, deviceInfo: { isOSU: false } } as unknown as Result;
jest.mock("~/renderer/components/DeviceAction", () => ({
  __esModule: true,
  default: function MockDeviceAction({ onResult }: { onResult: (result: Result) => void }) {
    const startRecovery = useStartOsUpdateRecovery();
    return (
      <>
        <button onClick={() => onResult(mockResult)}>connect</button>
        <button
          onClick={() =>
            startRecovery({ device: mockResult.device, mode: OsUpdateFlowMode.BOOTLOADER_REPAIR })
          }
        >
          continue bootloader repair
        </button>
      </>
    );
  },
}));

describe("FirmwareRecovery", () => {
  beforeEach(() => jest.clearAllMocks());

  it("connects the device and returns to the funnel once it is no longer in recovery", async () => {
    const { user } = render(<FirmwareRecovery />);

    await user.click(screen.getByRole("button", { name: "connect" }));

    await waitFor(() => expect(mockNavigate).toHaveBeenCalledTimes(1));
  });

  it("runs the OS update recovery a bootloader Continue starts, then returns to the funnel", async () => {
    const { user } = render(<FirmwareRecovery />);

    await user.click(screen.getByRole("button", { name: "continue bootloader repair" }));
    expect(mockNavigate).not.toHaveBeenCalled();
    await user.click(screen.getByRole("button", { name: "finish recovery" }));

    expect(mockNavigate).toHaveBeenCalledTimes(1);
  });
});
