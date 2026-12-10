import type { ConnectedDevice } from "@ledgerhq/device-management-kit";

export type ActiveDeviceState = Readonly<{
  /** In the DMK order: the oldest session first. */
  connectedDevices: ReadonlyArray<ConnectedDevice>;
  /** `null` while the active device is not connected. */
  activeSessionId: string | null;
  /** Stays active after it disconnects: no other device takes over (PRD D20). */
  activeDevice: ConnectedDevice | null;
  /** When the active device was last seen connected, `null` while it is. In memory only (PRD D22). */
  disconnectedAt: number | null;
}>;

export const INITIAL_ACTIVE_DEVICE_STATE: ActiveDeviceState = {
  connectedDevices: [],
  activeSessionId: null,
  activeDevice: null,
  disconnectedAt: null,
};

const isSameDevice = (a: ConnectedDevice, b: ConnectedDevice) =>
  a.id === b.id && a.transport === b.transport;

/**
 * A new session becomes active only when no device is active yet, or when the active device comes
 * back on it: switching to another device takes `onActiveDeviceSelected`, after a connection the
 * user completed. When the active session closes, its device stays active.
 */
export function onConnectedDevicesChanged(
  state: ActiveDeviceState,
  connectedDevices: ReadonlyArray<ConnectedDevice>,
  now: number,
): ActiveDeviceState {
  const previousSessionIds = new Set(state.connectedDevices.map(({ sessionId }) => sessionId));
  const { activeDevice } = state;
  const newestPromotableSession = connectedDevices
    .filter(({ sessionId }) => !previousSessionIds.has(sessionId))
    .filter(device => activeDevice === null || isSameDevice(device, activeDevice))
    .at(-1);
  const activeSession =
    connectedDevices.find(({ sessionId }) => sessionId === state.activeSessionId) ??
    newestPromotableSession;

  if (activeSession) {
    return {
      connectedDevices,
      activeSessionId: activeSession.sessionId,
      activeDevice: activeSession,
      disconnectedAt: null,
    };
  }
  const hasActiveSessionClosed = state.activeSessionId !== null;
  return {
    ...state,
    connectedDevices,
    activeSessionId: null,
    disconnectedAt: hasActiveSessionClosed ? now : state.disconnectedAt,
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
  return { ...state, activeSessionId: sessionId, activeDevice: device, disconnectedAt: null };
}
