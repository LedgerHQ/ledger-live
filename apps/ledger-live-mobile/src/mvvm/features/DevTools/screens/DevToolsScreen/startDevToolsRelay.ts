import { Platform } from "react-native";
import {
  buildTransport,
  buildCopyStoreProtocol,
  buildLogsHostProtocol,
  combineProtocols,
} from "@devtools/wire";
import { AGENT_INTENT_IDENTITY_KEY } from "@domain/entity-agent-intent-identity";
import { appVersion } from "LLM/utils/appVersion";
import { sleepingListener } from "~/state-manager/sleepingListener";
import type { StoreType } from "~/state-manager/configureStore";
import { appLogs } from "../../AppLogs/appLogs";

const HUB_URL = "ws://127.0.0.1:9090";
const ROLE = "host" as const;
const PRIVATE_SLICES = [AGENT_INTENT_IDENTITY_KEY];
// The app connects at boot, often before the relay is started, so it keeps looking for it.
const RETRY_UNTIL_THE_RELAY_STARTS = { maxAttempts: Number.POSITIVE_INFINITY, maxDelay: 5_000 };

/** The open relay and its connection state. */
export type DevToolsRelay = ReturnType<typeof buildRelay>;

let relay: DevToolsRelay | undefined;

/**
 * Connects the app to the DevTools relay, once per app, for remote control from web-tools.
 * Dev builds only: any other build returns `undefined` and opens no socket.
 */
export function startDevToolsRelay(store: StoreType): DevToolsRelay | undefined {
  if (__DEV__ && !relay) relay = buildRelay(store);
  return relay;
}

function buildRelay(store: StoreType) {
  return buildTransport(
    {
      hubUrl: HUB_URL,
      role: ROLE,
      id: "lwm",
      platform: Platform.OS,
      version: appVersion,
      reconnection: RETRY_UNTIL_THE_RELAY_STARTS,
    },
    combineProtocols(
      buildCopyStoreProtocol(store, sleepingListener, ROLE, { privateSlices: PRIVATE_SLICES }),
      buildLogsHostProtocol(appLogs),
    ),
  );
}
