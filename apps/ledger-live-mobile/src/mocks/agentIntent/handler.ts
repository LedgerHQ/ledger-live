import { http, HttpResponse } from "msw";
import { AGENT_INTENT_MOCK_BFF_URL } from "LLM/features/AgentIntent/agentIntentBffUrl";
import { agentProfiles } from "./data";

const EMPTY_SCENARIO = process.env.MSW_AGENT_INTENT_SCENARIO === "empty";

const handlers = [
  http.get(`${AGENT_INTENT_MOCK_BFF_URL}/v1/agent-profiles`, () =>
    HttpResponse.json(EMPTY_SCENARIO ? [] : agentProfiles),
  ),
];

export default handlers;
