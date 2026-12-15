import React from "react";
import { DeviceModelId } from "@ledgerhq/types-devices";
import { render, screen } from "tests/testSetup";
import OnboardingOsUpdate from "./index";

jest.mock("@ledgerhq/live-dmk-desktop", () => ({
  ...jest.requireActual("@ledgerhq/live-dmk-desktop"),
  useDeviceManagementKit: () => ({ listConnectedDevices: jest.fn() }),
}));

jest.mock("@features/flow-device-os-update/web", () => ({
  OsUpdateFlow: ({ onClose }: { onClose: () => void }) => (
    <button onClick={onClose}>close flow</button>
  ),
}));

const device = { deviceId: "device-id", modelId: DeviceModelId.europa, wired: true };

describe("OnboardingOsUpdate", () => {
  it("leaves as not completed when the flow is closed", async () => {
    const onLeave = jest.fn();
    const { user } = render(<OnboardingOsUpdate device={device} onLeave={onLeave} />);

    await user.click(screen.getByRole("button", { name: "close flow" }));

    expect(onLeave).toHaveBeenCalledWith(false);
  });
});
