import { useEffect, useRef } from "react";
import type { ReadOnlyModeExitSource } from "@features/platform-device-onboarding-analytics";
import type { Device } from "@ledgerhq/live-common/hw/actions/types";
import type { DeviceInfo } from "@ledgerhq/types-live";
import { exitReadOnlyMode } from "~/actions/settings";
import { useDispatch } from "~/context/hooks";

type Params = {
  device: Device | null | undefined;
  deviceInfo: DeviceInfo | null | undefined;
  /** True once the device action succeeded, for actions that never report `deviceInfo`. */
  isSuccess?: boolean;
  /** Set to false when an action can succeed with a non-onboarded device. Defaults to true. */
  allowSuccessFallback?: boolean;
  readOnlyModeExitSource: ReadOnlyModeExitSource;
  keepReadOnlyMode?: boolean;
};

/**
 * Ends read-only mode once a device is connected and used.
 * Bootloader and unseeded devices do not end it. The reducer keeps only the first exit.
 */
export function useExitReadOnlyModeOnDeviceConnected({
  device,
  deviceInfo,
  isSuccess = false,
  allowSuccessFallback = true,
  readOnlyModeExitSource,
  keepReadOnlyMode = false,
}: Params): void {
  const dispatch = useDispatch();
  const observedDeviceInfoRef = useRef(false);
  const deviceId = device?.deviceId;

  useEffect(() => {
    observedDeviceInfoRef.current = false;
  }, [deviceId]);

  useEffect(() => {
    if (!device) return;
    if (deviceInfo) {
      observedDeviceInfoRef.current = true;
      if (deviceInfo.onboarded && !deviceInfo.isBootloader && !keepReadOnlyMode) {
        dispatch(exitReadOnlyMode(readOnlyModeExitSource));
      }
      return;
    }
    if (isSuccess && allowSuccessFallback && !observedDeviceInfoRef.current && !keepReadOnlyMode) {
      dispatch(exitReadOnlyMode(readOnlyModeExitSource));
    }
  }, [
    dispatch,
    device,
    deviceInfo,
    isSuccess,
    allowSuccessFallback,
    keepReadOnlyMode,
    readOnlyModeExitSource,
  ]);
}
