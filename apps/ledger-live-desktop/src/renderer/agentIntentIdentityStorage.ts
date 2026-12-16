import {
  AGENT_INTENT_IDENTITY_KEY,
  type AgentIntentIdentityStorage,
} from "@domain/entity-agent-intent-identity";
import { getKey, setKey } from "./storage";

export const agentIntentIdentityStorage: AgentIntentIdentityStorage = {
  get: () => getKey("app", AGENT_INTENT_IDENTITY_KEY),
  set: (_key, value) => {
    setKey("app", AGENT_INTENT_IDENTITY_KEY, value);
    return Promise.resolve();
  },
};
