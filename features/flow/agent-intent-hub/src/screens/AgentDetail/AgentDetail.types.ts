import type { AgentIntentId, AgentPubkey } from "@domain/entity-agent-intent";
import type { AgentAvatar } from "../../logic/agentAvatar";
import type { IntentSummary } from "../../logic/intentSummary";

export type AgentDetailProps = Readonly<{
  agentPubkey: AgentPubkey;
  formatDate: (date: Date) => string;
  onTitleChange: (title: string) => void;
  onOpenIntent: (intentId: AgentIntentId) => void;
  onOpenTips: () => void;
  onEditDescription: () => void;
  onViewHistory: () => void;
}>;

export type ProposalData = Readonly<{
  id: AgentIntentId;
  summary: Exclude<IntentSummary, { kind: "unknown" }>;
}>;

export type MoreProposals = Readonly<{
  isLoading: boolean;
  hasFailed: boolean;
  onLoad: () => void;
}>;

export type AgentDetailViewProps =
  | Readonly<{ status: "loading" }>
  | Readonly<{ status: "error"; onRetry: () => void }>
  | Readonly<{
      status: "ready";
      agentPubkey: AgentPubkey;
      name: string;
      avatar: AgentAvatar | undefined;
      agentId: string;
      verifiedSince?: string;
      source?: Readonly<{ id: string; label: string }>;
      description?: string;
      stats: Readonly<{
        total: number;
        approved: number;
        rejected: number;
        acceptedPercent: number;
      }>;
      showTips: boolean;
      proposals: readonly ProposalData[];
      unavailableProposalCount: number;
      moreProposals: MoreProposals | undefined;
      onOpenIntent: (intentId: AgentIntentId) => void;
      onOpenTips: () => void;
      onEditDescription: () => void;
      onViewHistory: () => void;
    }>;
