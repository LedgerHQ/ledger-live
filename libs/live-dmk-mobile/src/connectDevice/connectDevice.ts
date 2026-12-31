import type {
  ConnectedDevice,
  DeviceManagementKit,
  TransportIdentifier,
} from "@ledgerhq/device-management-kit";
import { mockserverIdentifier } from "@ledgerhq/device-transport-kit-mockserver";
import {
  connectDeviceUseCase,
  DefaultDeviceDiscoveryService,
  type DeviceDiscoverySource,
  type DeviceConnectionResult,
  type KnownDevice,
  type MultiSession,
} from "@ledgerhq/live-dmk-shared";
import type { DeviceModelId } from "@ledgerhq/types-devices";
import type { Observable } from "rxjs";

import type { MobileDiscoveryError } from "../deviceConnectivity/types";
import type { MobileConnectDeviceUIState } from "./types";
import { MockServerDeviceDiscoverySource } from "../deviceConnectivity/discoveryService/sources/MockServerDeviceDiscoverySource";
import { RnBleDeviceDiscoverySource } from "../deviceConnectivity/discoveryService/sources/RnBleDeviceDiscoverySource";
import { RnHidDeviceDiscoverySource } from "../deviceConnectivity/discoveryService/sources/RnHidDeviceDiscoverySource";
import { SpeculosDeviceDiscoverySource } from "../deviceConnectivity/discoveryService/sources/SpeculosDeviceDiscoverySource";
import { isBleAvailable } from "../utils/isBleAvailable";
import { buildMobileCompatDeviceId, createConnectionError, filterMatchedDevices } from "./utils";

export type ConnectDeviceInput = {
  knownDevices: Array<KnownDevice>;
  acceptedDeviceModelIds?: Array<DeviceModelId>;
  dmk: DeviceManagementKit;
  onConnected: (result: DeviceConnectionResult) => void;
  isMockServerEnabled: boolean;
  /** Omit it to keep one DMK session at a time, with the session refresher off. */
  multiSession?: MultiSession;
  /** Decides whether a connected session can be taken without discovery. Defaults to reusing it. */
  canReuseConnectedSession?: (session: ConnectedDevice) => boolean;
};

export function connectDevice(input: ConnectDeviceInput): Observable<MobileConnectDeviceUIState> {
  const discoverySources: Map<
    TransportIdentifier,
    DeviceDiscoverySource<MobileDiscoveryError>
  > = new Map();

  // A Bluetooth error stops every source. The iOS simulator has no Bluetooth, so the
  // mock-server session must be the only source or the test stops on that error.
  if (input.isMockServerEnabled) {
    const mockServerSource = new MockServerDeviceDiscoverySource(input.dmk);
    discoverySources.set(mockServerSource.transportId, mockServerSource);
  } else {
    const rnHidSource = new RnHidDeviceDiscoverySource(input.dmk);
    const speculosSource = new SpeculosDeviceDiscoverySource(input.dmk);
    discoverySources.set(rnHidSource.transportId, rnHidSource);
    if (isBleAvailable()) {
      const rnBleSource = new RnBleDeviceDiscoverySource(input.dmk);
      discoverySources.set(rnBleSource.transportId, rnBleSource);
    }
    discoverySources.set(speculosSource.transportId, speculosSource);
  }

  // Only mock devices can be discovered in mock mode: a physical known device would never match.
  const knownDevices = input.isMockServerEnabled
    ? input.knownDevices.filter(device => device.transport === mockserverIdentifier)
    : input.knownDevices;

  return connectDeviceUseCase({
    ...input,
    knownDevices,
    deviceDiscoveryService: new DefaultDeviceDiscoveryService<MobileDiscoveryError>(
      discoverySources,
    ),
    matchDiscoveredDevices: filterMatchedDevices,
    mapConnectionError: createConnectionError,
    buildCompatDeviceId: buildMobileCompatDeviceId,
  });
}
