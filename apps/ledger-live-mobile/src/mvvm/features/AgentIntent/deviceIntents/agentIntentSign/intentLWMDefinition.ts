import {
  agentIntentSignIntentDefinition,
  type AgentIntentSignIntentPlatformDefinition,
} from "@features/platform-intent-agent-intent-sign";
import { AgentIntentSignIntentComponentLWM, type AgentIntentSignExtraProps } from "./componentLWM";

export const agentIntentSignIntentLWMDefinition: AgentIntentSignIntentPlatformDefinition<AgentIntentSignExtraProps> =
  {
    ...agentIntentSignIntentDefinition,
    component: AgentIntentSignIntentComponentLWM,
  };
