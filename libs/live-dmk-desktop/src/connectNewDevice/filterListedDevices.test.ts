import { DeviceModelId, type DiscoveredDevice } from "@ledgerhq/device-management-kit";
import type { ListedDevice } from "@ledgerhq/live-dmk-shared";

import { filterListedDevices } from "./filterListedDevices";

const makeListedDevice = (key: string, isAvailable: boolean): ListedDevice => ({
  key,
  discoveredDevice: {
    id: `${key}-id`,
    name: "Nano X 1A2B",
    deviceModel: { id: "nanoX", model: DeviceModelId.NANO_X, name: "Ledger Nano X" },
    transport: "WEB-HID",
  } as DiscoveredDevice,
  isAvailable,
});

describe("filterListedDevices", () => {
  it("GIVEN available and unplugged devices, WHEN the list is filtered, THEN it should keep only the available ones in their order", () => {
    // GIVEN
    const first = makeListedDevice("first", true);
    const unplugged = makeListedDevice("unplugged", false);
    const second = makeListedDevice("second", true);

    // WHEN
    const shownDevices = filterListedDevices([first, unplugged, second]);

    // THEN
    expect(shownDevices).toEqual([first, second]);
  });
});
