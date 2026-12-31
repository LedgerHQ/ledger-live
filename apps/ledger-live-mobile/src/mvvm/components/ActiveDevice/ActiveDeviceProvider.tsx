import React, { createContext, useContext, useEffect, useState } from "react";
import { AppState } from "react-native";
import {
  createActiveDeviceStore,
  restoreSingleSession,
  type ActiveDeviceStore,
} from "@features/platform-device-kit";
import { useFeature } from "@features/platform-feature-flags";
import {
  activeHidDeviceSessionSubject,
  isLegacyJobRunning,
  useDeviceManagementKit,
} from "@ledgerhq/live-dmk-mobile";
import { activeDeviceSessionSubject } from "@ledgerhq/live-dmk-shared";
import { useSaveConnectedDevice } from "LLM/components/DeviceConnection";

const ActiveDeviceStoreContext = createContext<ActiveDeviceStore | null>(null);

/** The battery changes slowly, and the DMK advises against reading it often. */
const BATTERY_POLLING_INTERVAL_MS = 60_000;

/** Holds the active-device store of the app's DMK, behind `lwmDeviceStatus`. */
export function ActiveDeviceProvider({ children }: Readonly<{ children: React.ReactNode }>) {
  const dmk = useDeviceManagementKit();
  const isEnabled = useFeature("lwmDeviceStatus")?.enabled ?? false;
  const [store, setStore] = useState<ActiveDeviceStore | null>(null);

  useEffect(() => {
    if (!dmk || !isEnabled) return;
    const activeDeviceStore = createActiveDeviceStore(dmk, {
      batteryPollingInterval: BATTERY_POLLING_INTERVAL_MS,
      canSendCommand: sessionId => !isLegacyJobRunning(sessionId),
    });
    activeDeviceStore.setPaused(AppState.currentState !== "active");
    const appStateSubscription = AppState.addEventListener("change", appState =>
      activeDeviceStore.setPaused(appState !== "active"),
    );
    setStore(activeDeviceStore);
    return () => {
      appStateSubscription.remove();
      const { activeSessionId } = activeDeviceStore.getState();
      activeDeviceStore.stop();
      setStore(null);
      // With the flag off, the connection flows expect one session with the refresher off.
      restoreSingleSession(dmk, { keptSessionId: activeSessionId, isBusy: isLegacyJobRunning });
    };
  }, [dmk, isEnabled]);

  useSaveActiveDevice(store);
  useActivateLegacySessions(store);

  return (
    <ActiveDeviceStoreContext.Provider value={store}>{children}</ActiveDeviceStoreContext.Provider>
  );
}

/** `null` while `lwmDeviceStatus` is off: the app then keeps one DMK session at a time. */
export const useActiveDeviceStore = (): ActiveDeviceStore | null =>
  useContext(ActiveDeviceStoreContext);

/** A legacy job publishes the session of the device it opened: that device becomes active. */
function useActivateLegacySessions(store: ActiveDeviceStore | null) {
  useEffect(() => {
    if (!store) return;
    const subscriptions = [
      activeDeviceSessionSubject.subscribe(session => {
        if (session) store.setActive(session.sessionId);
      }),
      activeHidDeviceSessionSubject.subscribe(session => {
        if (session) store.setActive(session.transport.sessionId);
      }),
    ];
    return () => subscriptions.forEach(subscription => subscription.unsubscribe());
  }, [store]);
}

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
