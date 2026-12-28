import { listMockServerDevices } from "@features/platform-device-mock-server";
import { mockserverIdentifier } from "@ledgerhq/live-dmk-mobile";
import { knownDevicesSelector } from "~/reducers/knownDevices";
import { mockServerConfigSelector } from "~/reducers/settings";
import type { State } from "~/reducers/types";

/** A saved mock device only counts while the mock server still has it, like in My Wallet. */
export function checkDeviceAvailability(
  state: State,
  onResult: (hasDevice: boolean) => void,
): void {
  const knownDevices = knownDevicesSelector(state);
  const mockServer = mockServerConfigSelector(state);

  if (!mockServer) {
    onResult(knownDevices.length > 0);
    return;
  }

  const savedIds = new Set(
    knownDevices.filter(d => d.transport === mockserverIdentifier).map(d => d.id),
  );
  if (savedIds.size === 0) {
    onResult(false);
    return;
  }

  listMockServerDevices(mockServer).then(
    devices => onResult(devices.some(device => savedIds.has(device.id))),
    () => onResult(false),
  );
}
