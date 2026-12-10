import type { AgentIntentId, AgentIntentRecordStatus } from "@domain/entity-agent-intent";
import type { IntentSummary } from "@features/platform-agent-intent";

export type ProposalData = Readonly<{
  id: AgentIntentId;
  status: AgentIntentRecordStatus;
  summary: Exclude<IntentSummary, { kind: "unknown" }>;
  usdValue?: string;
}>;

export type MoreProposals = Readonly<{
  isLoading: boolean;
  hasFailed: boolean;
  onLoad: () => void;
}>;
