import { useSyncExternalStore } from "react";
import { store } from "~/state-manager/configureStore";
import { startDevToolsRelay, type DevToolsRelay } from "./startDevToolsRelay";

/** The open relay and its connection state, shown by the DevTools transport panel. */
export type DevToolsRelayConnection = {
  wire: DevToolsRelay;
  wireState: ReturnType<DevToolsRelay["getState"]>;
};

/** The relay started at boot, or started now if the app has not started it yet. */
export function useDevToolsRelay(): DevToolsRelayConnection | undefined {
  const relay = startDevToolsRelay(store);
  const getState = relay?.getState ?? getNoState;
  const wireState = useSyncExternalStore(
    relay?.subscribe ?? subscribeToNothing,
    getState,
    getState,
  );
  return relay && wireState ? { wire: relay, wireState } : undefined;
}

function subscribeToNothing() {
  return () => {};
}

function getNoState() {
  return undefined;
}
