import { useCallback } from "react";
import type { ConnectedDevice } from "@ledgerhq/device-management-kit";
import { useActiveDeviceStore } from "./ActiveDeviceProvider";

const isActiveSession =
  (activeSessionId: string | null) =>
  ({ sessionId }: ConnectedDevice): boolean =>
    sessionId === activeSessionId;

export type MultiSessionInput = Readonly<{
  keepOtherSessions?: boolean;
  canReuseConnectedSession?: (session: ConnectedDevice) => boolean;
}>;

/**
 * The connection inputs that keep several DMK sessions open and reuse the active one. Empty while
 * `lwmDeviceStatus` is off, so the connection flows keep one session at a time. Read it when a
 * flow starts: the active device can change afterwards.
 */
export function useMultiSessionInput(): () => MultiSessionInput {
  const store = useActiveDeviceStore();

  return useCallback(
    () =>
      store
        ? {
            keepOtherSessions: true,
            canReuseConnectedSession: isActiveSession(store.getState().activeSessionId),
          }
        : {},
    [store],
  );
}
