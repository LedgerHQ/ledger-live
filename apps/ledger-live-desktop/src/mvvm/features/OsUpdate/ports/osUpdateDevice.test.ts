import { DeviceModelId as DmkDeviceModelId } from "@ledgerhq/device-management-kit";
import { getDeviceModel } from "@ledgerhq/devices";
import { DeviceModelId } from "@ledgerhq/types-devices";
import { Flex, Nano, Stax } from "@ledgerhq/lumen-ui-react/symbols";
import { getOsUpdateDeviceModel } from "./osUpdateDevice";

describe("getOsUpdateDeviceModel", () => {
  it("maps a DMK model to the Ledger Wallet model the flow shows and tracks", () => {
    expect(getOsUpdateDeviceModel(DmkDeviceModelId.FLEX)).toMatchObject({
      productName: getDeviceModel(DeviceModelId.europa).productName,
      actionModelId: "europa",
      analyticsModelId: "europa",
    });
  });

  it.each([
    [DmkDeviceModelId.FLEX, Flex],
    [DmkDeviceModelId.STAX, Stax],
    [DmkDeviceModelId.NANO_X, Nano],
  ])("shows the symbol of the %s", (modelId, symbol) => {
    expect(getOsUpdateDeviceModel(modelId).Icon).toBe(symbol);
  });
});
