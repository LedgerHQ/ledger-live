import { useSyncExternalStore } from "react";
import { buildTransport, buildCopyStoreProtocol, combineProtocols } from "@devtools/wire";
import { AGENT_INTENT_IDENTITY_KEY } from "@domain/entity-agent-intent-identity";
import { sleepingListener } from "~/state-manager/sleepingListener";
import { useStore } from "LLD/hooks/redux";

const HUB_URL = "ws://127.0.0.1:9090";
const ROLE = "host" as const;
const PRIVATE_SLICES = [AGENT_INTENT_IDENTITY_KEY];

type DevToolsRelay = ReturnType<typeof buildRelay>;

/** The open relay and its connection state, shown by the DevTools transport panel. */
export type DevToolsRelayConnection = {
  wire: DevToolsRelay;
  wireState: ReturnType<DevToolsRelay["getState"]>;
};

let relay: DevToolsRelay | undefined;

/**
 * Connects the app to the DevTools relay for remote control from web-tools.
 * Dev builds only: any other build returns `undefined` and opens no socket.
 */
export function useDevToolsRelay(): DevToolsRelayConnection | undefined {
  const store = useStore();
  if (__DEV__ && !relay) relay = buildRelay(store);
  const getState = relay?.getState ?? getNoState;
  const wireState = useSyncExternalStore(
    relay?.subscribe ?? subscribeToNothing,
    getState,
    getState,
  );
  return relay && wireState ? { wire: relay, wireState } : undefined;
}

function buildRelay(store: ReturnType<typeof useStore>) {
  return buildTransport(
    { hubUrl: HUB_URL, role: ROLE, id: "lld" },
    combineProtocols(
      buildCopyStoreProtocol(store, sleepingListener, ROLE, { privateSlices: PRIVATE_SLICES }),
    ),
  );
}

function subscribeToNothing() {
  return () => {};
}

function getNoState() {
  return undefined;
}
