import { getStateFromPath } from "@react-navigation/native";
import { AgentIntentIdSchema } from "@domain/entity-agent-intent";

export const AGENT_INTENT_DEEP_LINK_PATH = "agent-intent";

const INTENT_PATH = /^\/intents\/([^/]+)\/?$/;

export function handleAgentIntentDeeplink({
  isAgentIntentEnabled,
  pathname,
  config,
}: {
  isAgentIntentEnabled: boolean;
  pathname: string;
  config: Parameters<typeof getStateFromPath>[1];
}): ReturnType<typeof getStateFromPath> {
  if (!isAgentIntentEnabled) return getStateFromPath("portfolio", config);

  const intentId = AgentIntentIdSchema.safeParse(INTENT_PATH.exec(pathname)?.[1]);
  if (intentId.success) {
    return getStateFromPath(`${AGENT_INTENT_DEEP_LINK_PATH}/intents/${intentId.data}`, config);
  }
  return getStateFromPath(AGENT_INTENT_DEEP_LINK_PATH, config);
}
