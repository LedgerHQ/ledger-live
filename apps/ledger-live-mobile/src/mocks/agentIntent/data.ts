import {
  mockAgentIntentRecord,
  mockAgentProfileRecord,
  mockEvmSendOperation,
  mockSolanaSendOperation,
  mockSwapOperation,
} from "@domain/entity-agent-intent/schema.mock";

const OSCAR_AGENT_PUBKEY = "02a1b2c3d4e5f60718293a4b5c6d7e8f90a1b2c3d4e5f60718293a4b5c6d7e8f90";
const OTHER_AGENT_PUBKEY = "03f4e3d2c1b0a99887766554433221100ffeeddccbbaa99887766554433221100f";

export const agentProfiles = [
  mockAgentProfileRecord({
    agentPubkey: OSCAR_AGENT_PUBKEY,
    profile: {
      name: "Oscar’s agent",
      description:
        "Personal trading agent that manages your cryptocurrency portfolio. It continuously analyzes market trends and reallocates your assets to ensure optimal performance, keeping your investments aligned with the latest market conditions.",
      source: "openclaw",
      iconRef: "agent-mark:v1:1:1",
    },
    createdAt: "2026-04-16T09:00:00Z",
  }),
  mockAgentProfileRecord({
    agentPubkey: OTHER_AGENT_PUBKEY,
    profile: {
      name: "Treasury agent",
      description: "Pays recurring invoices.",
      source: "claude-code",
      iconRef: "agent-mark:v1:7:2",
    },
    createdAt: "2026-07-22T09:00:00Z",
  }),
];

const sendSol = mockAgentIntentRecord({
  id: "019ac3e2-5b7d-7c41-9a2e-3f6b8d0c1e01",
  agentPubkey: OSCAR_AGENT_PUBKEY,
  status: "created",
  intent: mockSolanaSendOperation({ amount: "30000000000" }),
});

const swapEthUsdc = mockAgentIntentRecord({
  id: "019ac3e2-5b7d-7c41-9a2e-3f6b8d0c1e02",
  agentPubkey: OSCAR_AGENT_PUBKEY,
  status: "created",
  intent: mockSwapOperation({
    fromAmount: "1",
    toAmount: "1643.31",
    description:
      "Due to your request to rebalance your portfolio, Oscar’s agent is proposing to swap ETH to USDC",
  }),
});

const sendEth = mockAgentIntentRecord({
  id: "019ac3e2-5b7d-7c41-9a2e-3f6b8d0c1e03",
  agentPubkey: OTHER_AGENT_PUBKEY,
  status: "crafted",
  intent: mockEvmSendOperation({ amount: "250000000000000000" }),
});

const acceptedSend = mockAgentIntentRecord({
  id: "019ac3e2-5b7d-7c41-9a2e-3f6b8d0c1e04",
  agentPubkey: OSCAR_AGENT_PUBKEY,
  status: "success",
});

export const agentIntents = [sendSol, swapEthUsdc, sendEth, acceptedSend];

const AGENT_STATS: Readonly<Record<string, { total: number; approved: number; rejected: number }>> =
  {
    [OSCAR_AGENT_PUBKEY]: { total: 30, approved: 1, rejected: 20 },
    [OTHER_AGENT_PUBKEY]: { total: 10, approved: 6, rejected: 2 },
  };

export function statsFor(agentPubkey: string | null) {
  if (agentPubkey) return AGENT_STATS[agentPubkey] ?? { total: 0, approved: 0, rejected: 0 };
  return Object.values(AGENT_STATS).reduce(
    (sum, stats) => ({
      total: sum.total + stats.total,
      approved: sum.approved + stats.approved,
      rejected: sum.rejected + stats.rejected,
    }),
    { total: 0, approved: 0, rejected: 0 },
  );
}
