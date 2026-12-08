import React from "react";
import { DeviceModelId } from "@ledgerhq/types-devices";
import type { Device } from "@ledgerhq/live-common/hw/actions/types";
import { OsUpdateFlowMode } from "@features/flow-device-os-update";
import { render, screen } from "tests/testSetup";
import { useStartOsUpdateRecovery } from "../OsUpdateRecovery";
import { OsUpdateRecoveryHost } from "./index";

jest.mock("../OsUpdateRecovery", () => ({
  ...jest.requireActual("../OsUpdateRecovery"),
  OsUpdateRecovery: ({ onDone }: { onDone: () => void }) => (
    <button onClick={onDone}>Finish recovery</button>
  ),
}));

const device: Device = { deviceId: "device-1", modelId: DeviceModelId.stax, wired: true };

function RecoveryStarter() {
  const startRecovery = useStartOsUpdateRecovery();
  return (
    <button onClick={() => startRecovery({ device, mode: OsUpdateFlowMode.BOOTLOADER_REPAIR })}>
      Repair
    </button>
  );
}

describe("OsUpdateRecoveryHost", () => {
  it("replaces its content with the recovery its content starts", async () => {
    const { user } = render(
      <OsUpdateRecoveryHost>
        <RecoveryStarter />
      </OsUpdateRecoveryHost>,
    );

    await user.click(screen.getByRole("button", { name: "Repair" }));

    expect(screen.queryByRole("button", { name: "Repair" })).toBeNull();
    expect(screen.getByRole("button", { name: "Finish recovery" })).toBeVisible();
  });

  it("renders its content again once the recovery is done", async () => {
    const onDone = jest.fn();
    const { user } = render(
      <OsUpdateRecoveryHost onDone={onDone}>
        <RecoveryStarter />
      </OsUpdateRecoveryHost>,
    );

    await user.click(screen.getByRole("button", { name: "Repair" }));
    await user.click(screen.getByRole("button", { name: "Finish recovery" }));

    expect(screen.getByRole("button", { name: "Repair" })).toBeVisible();
    expect(onDone).toHaveBeenCalledTimes(1);
  });
});
