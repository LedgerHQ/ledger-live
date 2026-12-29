import { useCallback } from "react";
import type { ConnectedDevice } from "@ledgerhq/device-management-kit";
import type { MultiSession } from "@ledgerhq/live-dmk-mobile";
import { useActiveDeviceStore } from "./ActiveDeviceProvider";

/**
 * How often a new session pings its device, so the status shows a lock or a silent device. The
 * legacy transports pause it during their jobs.
 */
export const SESSION_POLLING_INTERVAL_MS = 5_000;

const MULTI_SESSION: MultiSession = { pollingInterval: SESSION_POLLING_INTERVAL_MS };

const isActiveSession =
  (activeSessionId: string | null) =>
  ({ sessionId }: ConnectedDevice): boolean =>
    sessionId === activeSessionId;

export type MultiSessionInput = Readonly<{
  multiSession?: MultiSession;
  canReuseConnectedSession?: (session: ConnectedDevice) => boolean;
}>;

/**
 * The connection inputs that keep several DMK sessions open, reuse the active one and poll each
 * new session. Empty while `lwmDeviceStatus` is off, so the connection flows keep one session at a
 * time with the refresher off. Read it when a flow starts: the active device can change afterwards.
 */
export function useMultiSessionInput(): () => MultiSessionInput {
  const store = useActiveDeviceStore();

  return useCallback(
    () =>
      store
        ? {
            multiSession: MULTI_SESSION,
            canReuseConnectedSession: isActiveSession(store.getState().activeSessionId),
          }
        : {},
    [store],
  );
}
