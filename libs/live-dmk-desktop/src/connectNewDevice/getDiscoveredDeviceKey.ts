import type { ConnectNewDeviceGetDiscoveredDeviceKey } from "@ledgerhq/live-dmk-shared";

/**
 * WebHID keeps a device id while the device stays plugged in, so two plugged devices of the same
 * model get two keys.
 */
export const getDiscoveredDeviceKey: ConnectNewDeviceGetDiscoveredDeviceKey = ({ transport, id }) =>
  `${transport}:${id}`;
