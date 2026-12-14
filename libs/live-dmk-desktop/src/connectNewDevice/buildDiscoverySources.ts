import type { DeviceManagementKit, TransportIdentifier } from "@ledgerhq/device-management-kit";
import type { DeviceDiscoverySource } from "@ledgerhq/live-dmk-shared";

import type { DesktopDiscoveryError } from "../connectDevice/types";
import { MockServerDeviceDiscoverySource } from "../connectDevice/discoveryService/sources/MockServerDeviceDiscoverySource";
import { SpeculosDeviceDiscoverySource } from "../connectDevice/discoveryService/sources/SpeculosDeviceDiscoverySource";
import { WebHidDeviceDiscoverySource } from "../connectDevice/discoveryService/sources/WebHidDeviceDiscoverySource";

export const buildDiscoverySources = (
  dmk: DeviceManagementKit,
  isMockServerEnabled: boolean,
): Map<TransportIdentifier, DeviceDiscoverySource<DesktopDiscoveryError>> => {
  const sources: Array<DeviceDiscoverySource<DesktopDiscoveryError>> = isMockServerEnabled
    ? [new MockServerDeviceDiscoverySource(dmk)]
    : [new WebHidDeviceDiscoverySource(dmk), new SpeculosDeviceDiscoverySource(dmk)];

  return new Map(sources.map(source => [source.transportId, source]));
};
