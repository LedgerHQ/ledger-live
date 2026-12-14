import { useCallback, useSyncExternalStore } from "react";
import { INITIAL_ACTIVE_DEVICE_STATE, type ActiveDeviceState } from "@features/platform-device-kit";
import { useActiveDeviceStore } from "./ActiveDeviceProvider";

/** The connected devices and the active one; empty while `lwmDeviceStatus` is off. */
export function useActiveDeviceState(): ActiveDeviceState {
  const store = useActiveDeviceStore();

  const subscribe = useCallback(
    (onChange: () => void) => {
      if (!store) return () => undefined;
      const subscription = store.state$.subscribe(onChange);
      return () => subscription.unsubscribe();
    },
    [store],
  );
  const getSnapshot = useCallback(() => store?.getState() ?? INITIAL_ACTIVE_DEVICE_STATE, [store]);

  return useSyncExternalStore(subscribe, getSnapshot);
}
