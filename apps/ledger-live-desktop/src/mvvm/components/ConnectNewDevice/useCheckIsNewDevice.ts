import { useCallback, useRef } from "react";
import type { ConnectedDevice } from "@ledgerhq/device-management-kit";
import { connectedDeviceToDevice, type Device } from "@ledgerhq/live-dmk-shared";

import { useSelector } from "LLD/hooks/redux";
import { knownDevicesSelector } from "~/renderer/reducers/knownDevices";

/**
 * Returns a function that checks whether no known device has the model of a device. Desktop keeps
 * its known devices by model: WebHID gives no stable device id.
 */
export function useCheckIsNewDevice(): (device: Device) => boolean {
  const knownDevices = useSelector(knownDevicesSelector);
  // Plugging in a device updates the known devices while it connects: keep the ones of the mount.
  const knownDevicesRef = useRef(knownDevices);

  return useCallback(
    (device: Device) =>
      !knownDevicesRef.current.some(
        knownDevice => knownDevice.deviceModelId === device.deviceModelId,
      ),
    [],
  );
}

/** `useCheckIsNewDevice` for the device of a DMK connection. */
export function useCheckIsNewConnectedDevice(): (connectedDevice: ConnectedDevice) => boolean {
  const checkIsNewDevice = useCheckIsNewDevice();

  return useCallback(
    (connectedDevice: ConnectedDevice) =>
      checkIsNewDevice(connectedDeviceToDevice(connectedDevice)),
    [checkIsNewDevice],
  );
}
