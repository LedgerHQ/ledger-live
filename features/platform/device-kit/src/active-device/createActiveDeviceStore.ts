import type { DeviceManagementKit } from "@ledgerhq/device-management-kit";
import { BehaviorSubject, distinctUntilChanged, type Observable } from "rxjs";
import {
  INITIAL_ACTIVE_DEVICE_STATE,
  onActiveDeviceSelected,
  onConnectedDevicesChanged,
  type ActiveDeviceState,
} from "./activeDeviceState";

export type ActiveDeviceStore = Readonly<{
  state$: Observable<ActiveDeviceState>;
  getState: () => ActiveDeviceState;
  /** Ignored when the session is not open. */
  setActive: (sessionId: string) => void;
  stop: () => void;
}>;

/**
 * Tracks the DMK sessions of the connected devices and which one is active. Create one per DMK
 * instance, at the app root: it never connects or disconnects a device.
 */
export function createActiveDeviceStore(
  dmk: Pick<DeviceManagementKit, "listenToConnectedDevices">,
  now: () => number = Date.now,
): ActiveDeviceStore {
  const state = new BehaviorSubject<ActiveDeviceState>(INITIAL_ACTIVE_DEVICE_STATE);
  const subscription = dmk
    .listenToConnectedDevices()
    .subscribe(connectedDevices =>
      state.next(onConnectedDevicesChanged(state.value, connectedDevices, now())),
    );

  return {
    state$: state.pipe(distinctUntilChanged()),
    getState: () => state.value,
    setActive: sessionId => state.next(onActiveDeviceSelected(state.value, sessionId)),
    stop: () => {
      subscription.unsubscribe();
      state.complete();
    },
  };
}
