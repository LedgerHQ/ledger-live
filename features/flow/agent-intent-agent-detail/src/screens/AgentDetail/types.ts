import type { AgentIntentId, AgentPubkey } from "@domain/entity-agent-intent";
import type { AgentAvatar, TrackUsdRates } from "@features/platform-agent-intent";
import type { AgentPageScroll } from "@features/platform-agent-intent/native";
import type { MoreProposals, ProposalData } from "../../types";

export type AgentDetailProps = Readonly<{
  agentPubkey: AgentPubkey;
  onTitleChange: (title: string, iconRef?: string) => void;
  onOpenIntent: (intentId: AgentIntentId) => void;
  onViewHistory?: () => void;
  trackUsdRates: TrackUsdRates;
  headerHeight?: number;
  scrollY?: AgentPageScroll;
  isFocused?: boolean;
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
