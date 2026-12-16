import { getStateFromPath } from "@react-navigation/native";
import { AgentIntentIdSchema } from "@domain/entity-agent-intent";

export const AGENT_INTENT_DEEP_LINK_PATH = "agent-intent";

const INTENT_PATH = /^\/intents\/([^/]+)\/?$/;
const ENROLLMENT_PATH = /^\/agents\/new\/?$/;

export function handleAgentIntentDeeplink({
  isAgentIntentEnabled,
  canOpenIntents,
  pathname,
  search = "",
  config,
}: {
  isAgentIntentEnabled: boolean;
  canOpenIntents: boolean;
  pathname: string;
  search?: string;
  config: Parameters<typeof getStateFromPath>[1];
}): ReturnType<typeof getStateFromPath> {
  if (!isAgentIntentEnabled) return getStateFromPath("portfolio", config);

  const intentId = AgentIntentIdSchema.safeParse(INTENT_PATH.exec(pathname)?.[1]);
  if (intentId.success && canOpenIntents) {
    return getStateFromPath(`${AGENT_INTENT_DEEP_LINK_PATH}/intents/${intentId.data}`, config);
  }
  if (ENROLLMENT_PATH.test(pathname)) {
    return getStateFromPath(`${AGENT_INTENT_DEEP_LINK_PATH}/agents/new${search}`, config);
  }
  return getStateFromPath(AGENT_INTENT_DEEP_LINK_PATH, config);
}
