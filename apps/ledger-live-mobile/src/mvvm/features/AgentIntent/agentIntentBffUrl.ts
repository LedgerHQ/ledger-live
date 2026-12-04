export const AGENT_INTENT_MOCK_BFF_URL = "https://bff.agent-intent.mock";

export function getAgentIntentBffUrl(): string {
  return process.env.MSW_ENABLED === "true" ? AGENT_INTENT_MOCK_BFF_URL : "";
}

export function isAgentIntentBffConfigured(): boolean {
  return getAgentIntentBffUrl() !== "";
}
