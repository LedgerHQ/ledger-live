import type { DeviceManagementKit } from "@ledgerhq/device-management-kit";
import {
  connectKnownOrNewDeviceUseCase,
  DefaultDeviceDiscoveryService,
  type ConnectKnownOrNewDeviceDelays,
  type ConnectKnownOrNewDeviceOnConnected,
  type KnownDevice,
} from "@ledgerhq/live-dmk-shared";
import { Platform } from "react-native";
import type { Observable } from "rxjs";

import type { MobileConnectionError, MobileDiscoveryError } from "../deviceConnectivity/types";
import type { MobileConnectKnownOrNewDevice } from "./types";
import { buildMobileCompatDeviceId, createConnectionError } from "../connectDevice/utils";
import { buildDiscoverySources } from "../connectNewDevice/buildDiscoverySources";
import { filterListedDevices } from "../connectNewDevice/filterListedDevices";
import { getDiscoveredDeviceKey } from "../connectNewDevice/getDiscoveredDeviceKey";
import { findMatchingDevice } from "../utils/findMatchingDevice";
import { buildGetConnectivity, type GetMockServerDevices } from "./getConnectivity";

export type ConnectKnownOrNewDeviceInput = {
  dmk: DeviceManagementKit;
  knownDevices$: Observable<Array<KnownDevice>>;
  removeKnownDevice: (knownDevice: KnownDevice) => void;
  onConnected: ConnectKnownOrNewDeviceOnConnected;
  /** Replaces the Add mode: Add calls it, and the waiting state goes back to the list. */
  onAddNewDevice?: (hasDevices: boolean) => void;
  isMockServerEnabled: boolean;
  /** The devices of the mock server, which give the connectivity of the discovered mock devices. */
  getMockServerDevices?: GetMockServerDevices;
  isPaused?: boolean;
  delays?: ConnectKnownOrNewDeviceDelays;
  /** `true` keeps the other devices' DMK sessions open when it connects a device. Defaults to `false`. */
  keepOtherSessions?: boolean;
};

/**
 * One discovery service lists the devices and is shared with the embedded connectNewDevice flow of
 * the Add mode, so that the scan does not stop when the Add mode opens or closes.
 */
export function connectKnownOrNewDevice({
  dmk,
  isMockServerEnabled,
  getMockServerDevices,
  ...input
}: ConnectKnownOrNewDeviceInput): MobileConnectKnownOrNewDevice {
  return connectKnownOrNewDeviceUseCase<MobileDiscoveryError, MobileConnectionError>({
    ...input,
    dmk,
    deviceDiscoveryService: new DefaultDeviceDiscoveryService<MobileDiscoveryError>(
      buildDiscoverySources(dmk, Platform.OS, isMockServerEnabled),
    ),
    connectedDevices$: dmk.listenToConnectedDevices(),
    findMatchingDevice,
    getConnectivity: buildGetConnectivity(getMockServerDevices),
    mapConnectionError: createConnectionError,
    getDiscoveredDeviceKey,
    filterListedDevices,
    buildCompatDeviceId: buildMobileCompatDeviceId,
  });
}
