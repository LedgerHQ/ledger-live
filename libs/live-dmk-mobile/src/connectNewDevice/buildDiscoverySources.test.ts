import type { DeviceManagementKit } from "@ledgerhq/device-management-kit";
import { mockserverIdentifier } from "@ledgerhq/device-transport-kit-mockserver";
import { rnHidTransportIdentifier } from "@ledgerhq/device-transport-kit-react-native-hid";
import { speculosIdentifier } from "@ledgerhq/device-transport-kit-speculos";

import { isBleAvailable } from "../utils/isBleAvailable";
import { buildDiscoverySources } from "./buildDiscoverySources";

jest.mock("../utils/isBleAvailable");

jest.mock("../deviceConnectivity/discoveryService/sources/RnBleDeviceDiscoverySource", () => ({
  RnBleDeviceDiscoverySource: jest.fn().mockImplementation(() => ({
    listen: jest.fn(),
    transportId: jest.requireActual("@ledgerhq/device-transport-kit-react-native-ble")
      .rnBleTransportIdentifier,
  })),
}));

const dmk = {} as DeviceManagementKit;

describe("buildDiscoverySources", () => {
  beforeEach(() => {
    jest.mocked(isBleAvailable).mockReturnValue(false);
  });

  it.each([
    { platformOS: "ios", isMockServerEnabled: false, expected: [speculosIdentifier] },
    {
      platformOS: "android",
      isMockServerEnabled: false,
      expected: [rnHidTransportIdentifier, speculosIdentifier],
    },
    { platformOS: "ios", isMockServerEnabled: true, expected: [mockserverIdentifier] },
    { platformOS: "android", isMockServerEnabled: true, expected: [mockserverIdentifier] },
  ] as const)(
    "GIVEN no Bluetooth on $platformOS and mock server $isMockServerEnabled, WHEN building the sources, THEN it should only use $expected",
    ({ platformOS, isMockServerEnabled, expected }) => {
      // WHEN
      const sources = buildDiscoverySources(dmk, platformOS, isMockServerEnabled);

      // THEN
      expect([...sources.keys()]).toEqual(expected);
    },
  );
});
