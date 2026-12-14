import { useCallback } from "react";
import { useActiveDeviceStore } from "./ActiveDeviceProvider";

export type MultiSessionInput = Readonly<{
  keepOtherSessions?: boolean;
  activeSessionId?: string | null;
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
      store ? { keepOtherSessions: true, activeSessionId: store.getState().activeSessionId } : {},
    [store],
  );
}
