import {
  agentIntentSignIntentDefinition,
  type AgentIntentSignIntentPlatformDefinition,
} from "@features/platform-intent-agent-intent-sign";
import { AgentIntentSignIntentComponentLWM } from "./componentLWM";

export const agentIntentSignIntentLWMDefinition: AgentIntentSignIntentPlatformDefinition = {
  ...agentIntentSignIntentDefinition,
  component: AgentIntentSignIntentComponentLWM,
};
