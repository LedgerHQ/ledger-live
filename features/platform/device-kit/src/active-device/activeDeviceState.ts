import type { ConnectedDevice } from "@ledgerhq/device-management-kit";

export type ActiveDeviceState = Readonly<{
  /** In the DMK order: the oldest session first. */
  connectedDevices: ReadonlyArray<ConnectedDevice>;
  /** `null` when no device is connected. */
  activeSessionId: string | null;
  /** Kept after it disconnects, so the app can still show which device was active. */
  lastActiveDevice: ConnectedDevice | null;
}>;

export const INITIAL_ACTIVE_DEVICE_STATE: ActiveDeviceState = {
  connectedDevices: [],
  activeSessionId: null,
  lastActiveDevice: null,
};

/**
 * A new session becomes active. When the active session closes, the most recent session left takes
 * over.
 */
export function onConnectedDevicesChanged(
  state: ActiveDeviceState,
  connectedDevices: ReadonlyArray<ConnectedDevice>,
): ActiveDeviceState {
  const previousSessionIds = new Set(state.connectedDevices.map(({ sessionId }) => sessionId));
  const newestSession = connectedDevices
    .filter(({ sessionId }) => !previousSessionIds.has(sessionId))
    .at(-1);
  const activeDevice =
    newestSession ??
    connectedDevices.find(({ sessionId }) => sessionId === state.activeSessionId) ??
    connectedDevices.at(-1);

  return {
    connectedDevices,
    activeSessionId: activeDevice?.sessionId ?? null,
    lastActiveDevice: activeDevice ?? state.lastActiveDevice,
  };
}

/** Only a connected device can become active. */
export function onActiveDeviceSelected(
  state: ActiveDeviceState,
  sessionId: string,
): ActiveDeviceState {
  const device = state.connectedDevices.find(connected => connected.sessionId === sessionId);
  if (!device || sessionId === state.activeSessionId) {
    return state;
  }
  return { ...state, activeSessionId: sessionId, lastActiveDevice: device };
}
