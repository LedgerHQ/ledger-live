import { useSyncExternalStore } from "react";
import { buildTransport, buildCopyStoreProtocol, combineProtocols } from "@devtools/wire";
import { AGENT_INTENT_IDENTITY_KEY } from "@domain/entity-agent-intent-identity";
import { sleepingListener } from "~/state-manager/sleepingListener";
import { useStore } from "LLD/hooks/redux";

const HUB_URL = "ws://127.0.0.1:9090";
const ROLE = "host" as const;
const PRIVATE_SLICES = [AGENT_INTENT_IDENTITY_KEY];

function buildRelay(store: ReturnType<typeof useStore>) {
  return buildTransport(
    { hubUrl: HUB_URL, role: ROLE, id: "lld" },
    combineProtocols(
      buildCopyStoreProtocol(store, sleepingListener, ROLE, { privateSlices: PRIVATE_SLICES }),
    ),
  );
}

let relay: ReturnType<typeof buildRelay> | undefined;

export function useDevToolsRelay() {
  const store = useStore();
  if (!relay) relay = buildRelay(store);
  const wireState = useSyncExternalStore(relay.subscribe, relay.getState, relay.getState);
  return { wire: relay, wireState };
}
