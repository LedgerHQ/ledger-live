import type { AgentIntentId, AgentPubkey } from "@domain/entity-agent-intent";
import type { AgentAvatar, TrackUsdRates } from "@features/platform-agent-intent";
import type { AgentRemovalPorts } from "../../model/ports";
import type { MoreProposals, ProposalData } from "../../types";
import type { AgentRemovalSheetProps } from "./AgentRemoval.types";

export type AgentDetailProps = Readonly<{
  agentPubkey: AgentPubkey;
  onTitleChange: (title: string) => void;
  onOpenIntent: (intentId: AgentIntentId) => void;
  onViewHistory?: () => void;
  onCopyPrompt: (prompt: string) => void;
  removal?: AgentRemovalPorts;
  trackUsdRates: TrackUsdRates;
  headerHeight?: number;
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
      hasHistory: boolean;
      onOpenIntent: (intentId: AgentIntentId) => void;
      onViewHistory?: () => void;
      onCopyExample: (prompt: string) => void;
      onRemove?: () => void;
      removalSheet?: AgentRemovalSheetProps;
    }>;
