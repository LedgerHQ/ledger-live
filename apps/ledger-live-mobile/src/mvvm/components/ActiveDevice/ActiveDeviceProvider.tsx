import React, { createContext, useContext, useEffect, useState } from "react";
import { createActiveDeviceStore, type ActiveDeviceStore } from "@features/platform-device-kit";
import { useFeature } from "@features/platform-feature-flags";
import { useDeviceManagementKit } from "@ledgerhq/live-dmk-mobile";
import { useSaveConnectedDevice } from "LLM/components/DeviceConnection";

const ActiveDeviceStoreContext = createContext<ActiveDeviceStore | null>(null);

/** Holds the active-device store of the app's DMK, behind `lwmDeviceStatus`. */
export function ActiveDeviceProvider({ children }: Readonly<{ children: React.ReactNode }>) {
  const dmk = useDeviceManagementKit();
  const isEnabled = useFeature("lwmDeviceStatus")?.enabled ?? false;
  const [store, setStore] = useState<ActiveDeviceStore | null>(null);

  useEffect(() => {
    if (!dmk || !isEnabled) return;
    const activeDeviceStore = createActiveDeviceStore(dmk);
    setStore(activeDeviceStore);
    return () => {
      activeDeviceStore.stop();
      setStore(null);
    };
  }, [dmk, isEnabled]);

  useSaveActiveDevice(store);

  return (
    <ActiveDeviceStoreContext.Provider value={store}>{children}</ActiveDeviceStoreContext.Provider>
  );
}

/** `null` while `lwmDeviceStatus` is off: the app then keeps one DMK session at a time. */
export const useActiveDeviceStore = (): ActiveDeviceStore | null =>
  useContext(ActiveDeviceStoreContext);

/** Legacy code reads the last connected device: it follows the active device. */
function useSaveActiveDevice(store: ActiveDeviceStore | null) {
  const saveConnectedDevice = useSaveConnectedDevice();

  useEffect(() => {
    if (!store) return;
    let savedSessionId: string | null = null;
    const subscription = store.state$.subscribe(({ activeSessionId, connectedDevices }) => {
      const activeDevice = connectedDevices.find(({ sessionId }) => sessionId === activeSessionId);
      if (!activeDevice || activeSessionId === savedSessionId) return;
      savedSessionId = activeSessionId;
      saveConnectedDevice(activeDevice);
    });
    return () => subscription.unsubscribe();
  }, [store, saveConnectedDevice]);
}
