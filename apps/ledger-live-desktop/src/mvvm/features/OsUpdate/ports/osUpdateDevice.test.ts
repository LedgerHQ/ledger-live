import { DeviceModelId as DmkDeviceModelId } from "@ledgerhq/device-management-kit";
import { getDeviceModel } from "@ledgerhq/devices";
import { DeviceModelId } from "@ledgerhq/types-devices";
import { Flex, Nano, Stax } from "@ledgerhq/lumen-ui-react/symbols";
import { getOsUpdateDeviceModel, toOsUpdateDevice } from "./osUpdateDevice";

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

describe("toOsUpdateDevice", () => {
  it("maps a legacy device to the device the flow runs on", () => {
    expect(
      toOsUpdateDevice({
        deviceId: "device-1",
        deviceName: "Lily's Stax",
        modelId: DeviceModelId.stax,
        wired: true,
      }),
    ).toEqual({ id: "device-1", name: "Lily's Stax", modelId: DmkDeviceModelId.STAX, wired: true });
  });

  it("is wired even when the legacy device says it is not, as Desktop only connects over USB", () => {
    expect(
      toOsUpdateDevice({ deviceId: "device-1", modelId: DeviceModelId.europa, wired: false }).wired,
    ).toBe(true);
  });

  it("has no name when the legacy device has none", () => {
    expect(
      toOsUpdateDevice({ deviceId: "device-1", modelId: DeviceModelId.nanoX, wired: false }).name,
    ).toBeNull();
  });
});
