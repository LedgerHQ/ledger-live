import { DeviceModelId, type DiscoveredDevice } from "@ledgerhq/device-management-kit";
import { speculosIdentifier } from "@ledgerhq/device-transport-kit-speculos";

import { getDiscoveredDeviceKey } from "./getDiscoveredDeviceKey";

const makeDiscoveredDevice = (overrides: Partial<DiscoveredDevice>) =>
  ({
    id: "device-id",
    name: "Nano X 1A2B",
    deviceModel: { id: "nanoX", model: DeviceModelId.NANO_X, name: "Ledger Nano X" },
    transport: "WEB-HID",
    ...overrides,
  }) as DiscoveredDevice;

describe("getDiscoveredDeviceKey", () => {
  it("GIVEN two plugged devices of the same model, WHEN their keys are built, THEN they should differ", () => {
    // GIVEN
    const firstDevice = makeDiscoveredDevice({ id: "first-id" });
    const secondDevice = makeDiscoveredDevice({ id: "second-id" });

    // WHEN
    const keys = [getDiscoveredDeviceKey(firstDevice), getDiscoveredDeviceKey(secondDevice)];

    // THEN
    expect(keys).toEqual(["WEB-HID:first-id", "WEB-HID:second-id"]);
  });

  it("GIVEN the same id on two transports, WHEN their keys are built, THEN they should differ", () => {
    // GIVEN
    const usbDevice = makeDiscoveredDevice({ id: "same-id" });
    const speculosDevice = makeDiscoveredDevice({ id: "same-id", transport: speculosIdentifier });

    // WHEN
    const usbKey = getDiscoveredDeviceKey(usbDevice);
    const speculosKey = getDiscoveredDeviceKey(speculosDevice);

    // THEN
    expect(usbKey).not.toBe(speculosKey);
  });
});
