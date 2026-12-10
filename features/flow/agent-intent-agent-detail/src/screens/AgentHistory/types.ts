import type { AgentIntentId, AgentPubkey } from "@domain/entity-agent-intent";
import type { AgentAvatar, TrackUsdRates } from "@features/platform-agent-intent";
import type { MoreProposals, ProposalData } from "../../types";

export type AgentHistoryProps = Readonly<{
  agentPubkey: AgentPubkey;
  onOpenIntent: (intentId: AgentIntentId) => void;
  trackUsdRates: TrackUsdRates;
}>;

export type AgentHistoryViewProps =
  | Readonly<{ status: "loading" }>
  | Readonly<{ status: "error"; onRetry: () => void }>
  | Readonly<{
      status: "ready";
      name: string;
      avatar: AgentAvatar | undefined;
      intents: readonly ProposalData[];
      unavailableIntentCount: number;
      moreIntents: MoreProposals | undefined;
      onOpenIntent: (intentId: AgentIntentId) => void;
    }>;
