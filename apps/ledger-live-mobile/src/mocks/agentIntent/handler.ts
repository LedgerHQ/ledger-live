import { http, HttpResponse } from "msw";
import { AGENT_INTENT_MOCK_BFF_URL } from "LLM/features/AgentIntent/agentIntentBffUrl";
import { agentIntents, agentProfiles, statsFor } from "./data";

const EMPTY_SCENARIO = process.env.MSW_AGENT_INTENT_SCENARIO === "empty";

const handlers = [
  http.get(`${AGENT_INTENT_MOCK_BFF_URL}/v1/agent-profiles`, () =>
    HttpResponse.json(EMPTY_SCENARIO ? [] : agentProfiles),
  ),
  http.get(`${AGENT_INTENT_MOCK_BFF_URL}/v1/agent-profiles/:agentPubkey`, ({ params }) => {
    const profile = agentProfiles.find(({ agentPubkey }) => agentPubkey === params.agentPubkey);
    return profile
      ? HttpResponse.json(profile)
      : HttpResponse.json({ message: "Agent profile not found.", type: null }, { status: 404 });
  }),
  http.get(`${AGENT_INTENT_MOCK_BFF_URL}/v1/intents/stats`, ({ request }) =>
    HttpResponse.json(statsFor(new URL(request.url).searchParams.get("agentPubkey"))),
  ),
  http.get(`${AGENT_INTENT_MOCK_BFF_URL}/v1/intents`, ({ request }) => {
    const { searchParams } = new URL(request.url);
    const agentPubkey = searchParams.get("agentPubkey");
    const statuses = searchParams.get("status")?.split(",");
    const intents = agentIntents.filter(
      intent =>
        (!agentPubkey || intent.agentPubkey === agentPubkey) &&
        (!statuses || statuses.includes(intent.status)),
    );
    return HttpResponse.json(intents);
  }),
  http.get(`${AGENT_INTENT_MOCK_BFF_URL}/v1/intents/:intentId`, ({ params }) => {
    const intent = agentIntents.find(({ id }) => id === params.intentId);
    return intent
      ? HttpResponse.json(intent)
      : HttpResponse.json({ message: "Intent not found", type: null }, { status: 404 });
  }),
];

export default handlers;
