import { useEffect, useRef } from "react";
import { useLocation } from "react-router";
import { clearOsUpdates, selectOsUpdates } from "@domain/entity-device-os-update";
import { useDispatch, useSelector } from "LLD/hooks/redux";
import { getCurrentDevice } from "~/renderer/reducers/devices";

/**
 * The resolved OS updates belong to the device they were resolved for: drops them once another
 * device connects. A disconnection alone keeps them, as the banner stays while the device is away.
 * In My Ledger, where an update reboots the device, the drop waits until the user leaves, unless
 * the OS updates are resolved again in the meantime.
 */
export function useClearOsUpdatesOnDeviceChange() {
  const dispatch = useDispatch();
  const deviceId = useSelector(getCurrentDevice)?.deviceId;
  const osUpdates = useSelector(selectOsUpdates);
  const isInMyLedger = useLocation().pathname === "/manager";
  const lastConnectedDeviceId = useRef(deviceId);
  const hasStaleOsUpdates = useRef(false);

  useEffect(() => {
    hasStaleOsUpdates.current = false;
  }, [osUpdates]);

  useEffect(() => {
    if (deviceId !== undefined && lastConnectedDeviceId.current !== deviceId) {
      hasStaleOsUpdates.current = true;
      lastConnectedDeviceId.current = deviceId;
    }
    if (!isInMyLedger && hasStaleOsUpdates.current) {
      dispatch(clearOsUpdates());
    }
  }, [deviceId, isInMyLedger, dispatch]);
}
