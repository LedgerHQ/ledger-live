import type { DeviceManagementKit } from "@ledgerhq/device-management-kit";
import {
  connectNewDeviceUseCase,
  DefaultDeviceDiscoveryService,
  type DeviceConnectionResult,
} from "@ledgerhq/live-dmk-shared";
import type { Observable } from "rxjs";

import type { DesktopConnectionError, DesktopDiscoveryError } from "../connectDevice/types";
import { createConnectionError } from "../connectDevice/utils";
import { buildDiscoverySources } from "./buildDiscoverySources";
import { filterListedDevices } from "./filterListedDevices";
import { getDiscoveredDeviceKey } from "./getDiscoveredDeviceKey";
import type { DesktopConnectNewDeviceUIState } from "./types";

export type ConnectNewDeviceInput = {
  dmk: DeviceManagementKit;
  onConnected: (result: DeviceConnectionResult) => void;
  onClose: () => void;
  isMockServerEnabled: boolean;
  autoConnect?: boolean;
  deviceNotFoundDelay?: number;
  successDelay?: number;
};

export function connectNewDevice(
  input: ConnectNewDeviceInput,
): Observable<DesktopConnectNewDeviceUIState> {
  return connectNewDeviceUseCase<DesktopDiscoveryError, DesktopConnectionError>({
    ...input,
    deviceDiscoveryService: new DefaultDeviceDiscoveryService<DesktopDiscoveryError>(
      buildDiscoverySources(input.dmk, input.isMockServerEnabled),
    ),
    mapConnectionError: createConnectionError,
    getDiscoveredDeviceKey,
    filterListedDevices,
  });
}
