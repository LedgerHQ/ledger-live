import type { ConnectNewDeviceFilterListedDevices } from "@ledgerhq/live-dmk-shared";

/**
 * An unplugged USB device cannot be selected, and WebHID gives a new id to a device plugged in
 * again: only the available devices show.
 */
export const filterListedDevices: ConnectNewDeviceFilterListedDevices = listedDevices =>
  listedDevices.filter(({ isAvailable }) => isAvailable);
