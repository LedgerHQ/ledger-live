import { mockAgentProfileRecord } from "@domain/entity-agent-intent/schema.mock";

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
