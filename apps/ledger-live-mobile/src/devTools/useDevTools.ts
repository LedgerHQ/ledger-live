import { useNetworkActivityDevTools } from "@rozenite/network-activity-plugin";
import { useReactNavigationDevTools } from "@rozenite/react-navigation-plugin";
import { createMMKVStorageAdapter, useRozeniteStoragePlugin } from "@rozenite/storage-plugin";
import { AGENT_INTENT_IDENTITY_KEY } from "@domain/entity-agent-intent-identity";
import { mmkv } from "LLM/storage/mmkvStorageWrapper";
import { CONFIG_PARAMS } from "LLM/storage/mmkvStorageWrapper/constants";
import { navigationRef } from "~/rootnavigation";
import { protectStorageKey } from "./protectStorageKey";

const config = {
  inspectors: {
    http: true,
    websocket: false,
    sse: false,
  },
};

const storages = [
  protectStorageKey(
    createMMKVStorageAdapter({
      storages: { [CONFIG_PARAMS.ID]: mmkv },
      blacklist: new RegExp(`^${AGENT_INTENT_IDENTITY_KEY}$`),
    }),
    AGENT_INTENT_IDENTITY_KEY,
  ),
];

const HookDevTools = () => {
  useNetworkActivityDevTools({
    inspectors: config.inspectors,
  });

  useReactNavigationDevTools({ ref: navigationRef });
  useRozeniteStoragePlugin({ storages });

  return null;
};

export default HookDevTools;
