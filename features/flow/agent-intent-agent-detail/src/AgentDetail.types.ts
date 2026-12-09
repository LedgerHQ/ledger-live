import type {
  AgentIntentId,
  AgentIntentRecordStatus,
  AgentPubkey,
} from "@domain/entity-agent-intent";
import type { AgentAvatar, IntentSummary, TrackUsdRates } from "@features/platform-agent-intent";

export type AgentDetailProps = Readonly<{
  agentPubkey: AgentPubkey;
  onTitleChange: (title: string) => void;
  onOpenIntent: (intentId: AgentIntentId) => void;
  onViewHistory?: () => void;
  trackUsdRates: TrackUsdRates;
}>;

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

export type AgentDetailViewProps =
  | Readonly<{ status: "loading" }>
  | Readonly<{ status: "error"; onRetry: () => void }>
  | Readonly<{
      status: "ready";
      agentPubkey: AgentPubkey;
      name: string;
      avatar: AgentAvatar | undefined;
      agentId: string;
      activeSince?: string;
      source?: Readonly<{ id: string; label: string }>;
      description?: string;
      stats: Readonly<{
        total: number;
        approved: number;
        rejected: number;
        acceptedPercent: number | undefined;
      }>;
      proposals: readonly ProposalData[];
      unavailableProposalCount: number;
      moreProposals: MoreProposals | undefined;
      onOpenIntent: (intentId: AgentIntentId) => void;
      onViewHistory?: () => void;
    }>;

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
