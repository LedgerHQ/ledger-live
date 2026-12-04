import { http, HttpResponse } from "msw";
import type { AgentIntentRecord, AgentIntentRecordStatus } from "@domain/entity-agent-intent";
import {
  mockAgentIntentSignatureReceipt,
  mockEvmAgentIntentCraft,
  mockSolanaAgentIntentCraft,
} from "@domain/entity-agent-intent/schema.mock";
import { AGENT_INTENT_MOCK_BFF_URL } from "LLM/features/AgentIntent/agentIntentBffUrl";
import { agentIntents, agentProfiles, statsFor } from "./data";

const EMPTY_SCENARIO = process.env.MSW_AGENT_INTENT_SCENARIO === "empty";
const MOCK_BROADCAST_DURATION_MS = 3_000;

const statusById = new Map<string, AgentIntentRecordStatus>();

const withCurrentStatus = (intent: AgentIntentRecord): AgentIntentRecord => ({
  ...intent,
  status: statusById.get(intent.id) ?? intent.status,
});

const intentNotFound = () =>
  HttpResponse.json({ message: "Intent not found", type: null }, { status: 404 });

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
    const intents = agentIntents
      .map(withCurrentStatus)
      .filter(
        intent =>
          (!agentPubkey || intent.agentPubkey === agentPubkey) &&
          (!statuses || statuses.includes(intent.status)),
      );
    return HttpResponse.json(intents);
  }),
  http.get(`${AGENT_INTENT_MOCK_BFF_URL}/v1/intents/:intentId`, ({ params }) => {
    const intent = agentIntents.find(({ id }) => id === params.intentId);
    return intent ? HttpResponse.json(withCurrentStatus(intent)) : intentNotFound();
  }),
  http.post(`${AGENT_INTENT_MOCK_BFF_URL}/v1/intents/:intentId/craft`, ({ params }) => {
    const intent = agentIntents.find(({ id }) => id === params.intentId);
    if (!intent) return intentNotFound();
    statusById.set(intent.id, "crafted");
    return HttpResponse.json(
      intent.intent.type === "send" && intent.intent.network === "solana"
        ? mockSolanaAgentIntentCraft()
        : mockEvmAgentIntentCraft(),
    );
  }),
  http.post(`${AGENT_INTENT_MOCK_BFF_URL}/v1/intents/:intentId/signature`, ({ params }) => {
    const intent = agentIntents.find(({ id }) => id === params.intentId);
    if (!intent) return intentNotFound();
    statusById.set(intent.id, "broadcast");
    setTimeout(() => statusById.set(intent.id, "success"), MOCK_BROADCAST_DURATION_MS);
    return HttpResponse.json(mockAgentIntentSignatureReceipt());
  }),
  http.post(`${AGENT_INTENT_MOCK_BFF_URL}/v1/intents/:intentId/reject`, ({ params }) => {
    const intent = agentIntents.find(({ id }) => id === params.intentId);
    if (!intent) return intentNotFound();
    statusById.set(intent.id, "rejected");
    return new HttpResponse(null, { status: 204 });
  }),
];

export default handlers;
