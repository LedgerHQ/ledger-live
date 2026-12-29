import type { ConnectedDevice, DeviceManagementKit } from "@ledgerhq/device-management-kit";
import { BehaviorSubject, distinctUntilChanged, type Observable, type Subscription } from "rxjs";
import {
  INITIAL_ACTIVE_DEVICE_STATE,
  onActiveDeviceSelected,
  onConnectedDevicesChanged,
  onSessionStatusChanged,
  type ActiveDeviceState,
} from "./activeDeviceState";
import { watchSessionStatus, type SessionStatusDmk } from "./watchSessionStatus";

export type ActiveDeviceStoreDmk = Pick<
  DeviceManagementKit,
  "listenToConnectedDevices" | "disableDeviceSessionRefresher"
> &
  SessionStatusDmk;

export type ActiveDeviceStoreOptions = Readonly<{
  now?: () => number;
  /** Reads the battery of the models that report it every this many ms. Omit it to never read it. */
  batteryPollingInterval?: number;
  /** `false` while a legacy job holds the session. Defaults to always `true`. */
  canSendCommand?: (sessionId: string) => boolean;
}>;

export type ActiveDeviceStore = Readonly<{
  state$: Observable<ActiveDeviceState>;
  getState: () => ActiveDeviceState;
  /** Ignored when the session is not open. */
  setActive: (sessionId: string) => void;
  /** Stops reading the devices, for example while the app is in the background. */
  setPaused: (isPaused: boolean) => void;
  stop: () => void;
}>;

/**
 * Tracks the DMK sessions of the connected devices, which one is active, and the lock and battery
 * state of each. Create one per DMK instance, at the app root: it never connects or disconnects a
 * device.
 */
export function createActiveDeviceStore(
  dmk: ActiveDeviceStoreDmk,
  {
    now = Date.now,
    batteryPollingInterval,
    canSendCommand = () => true,
  }: ActiveDeviceStoreOptions = {},
): ActiveDeviceStore {
  const state = new BehaviorSubject<ActiveDeviceState>(INITIAL_ACTIVE_DEVICE_STATE);
  const isPaused$ = new BehaviorSubject(false);
  const statusWatchers = new Map<string, Subscription>();
  const refresherReleases = new Map<string, () => void>();

  const pauseRefresher = (sessionId: string) => {
    if (refresherReleases.has(sessionId)) return;
    try {
      const release = dmk.disableDeviceSessionRefresher({ sessionId, blockerId: "app-paused" });
      refresherReleases.set(sessionId, release);
    } catch {
      // The session closed meanwhile: there is nothing left to pause.
    }
  };
  const resumeRefresher = (sessionId: string) => {
    refresherReleases.get(sessionId)?.();
    refresherReleases.delete(sessionId);
  };

  const watch = (device: ConnectedDevice) => {
    if (isPaused$.value) pauseRefresher(device.sessionId);
    const watcher = watchSessionStatus(dmk, device, {
      batteryPollingInterval,
      canSendCommand,
      isPaused$,
    }).subscribe(change =>
      state.next(onSessionStatusChanged(state.value, device.sessionId, change)),
    );
    statusWatchers.set(device.sessionId, watcher);
  };
  const unwatch = (sessionId: string) => {
    statusWatchers.get(sessionId)?.unsubscribe();
    statusWatchers.delete(sessionId);
    resumeRefresher(sessionId);
  };

  const subscription = dmk.listenToConnectedDevices().subscribe(connectedDevices => {
    state.next(onConnectedDevicesChanged(state.value, connectedDevices, now()));
    const openSessionIds = new Set(connectedDevices.map(({ sessionId }) => sessionId));
    [...statusWatchers.keys()].filter(id => !openSessionIds.has(id)).forEach(unwatch);
    connectedDevices.filter(({ sessionId }) => !statusWatchers.has(sessionId)).forEach(watch);
  });

  return {
    state$: state.pipe(distinctUntilChanged()),
    getState: () => state.value,
    setActive: sessionId => state.next(onActiveDeviceSelected(state.value, sessionId)),
    setPaused: isPaused => {
      if (isPaused === isPaused$.value) return;
      isPaused$.next(isPaused);
      [...statusWatchers.keys()].forEach(isPaused ? pauseRefresher : resumeRefresher);
    },
    stop: () => {
      subscription.unsubscribe();
      [...statusWatchers.keys()].forEach(unwatch);
      isPaused$.complete();
      state.complete();
    },
  };
}
