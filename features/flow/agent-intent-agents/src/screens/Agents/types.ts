import type { AgentPubkey } from "@domain/entity-agent-intent";
import type { AgentAvatar } from "@features/platform-agent-intent";

/** `wrong-ledger`: another seed than the one Ledger Sync uses. */
export type ConnectLedgerFailure = "failed" | "wrong-ledger";

export type ConnectLedgerOutcome = "connected" | "cancelled" | ConnectLedgerFailure;

export type AgentsProps = Readonly<{
  canListAgents: boolean;
  isLoadingIdentity: boolean;
  /**
   * Adds this wallet to the agents of a Ledger. `retry` goes on with the keys of the failed attempt,
   * which the Ledger may already have added.
   */
  onConnectLedger: (attempt: "new" | "retry") => Promise<ConnectLedgerOutcome>;
  agentAppUrl: string;
  onOpenAgent: (agentPubkey: AgentPubkey, name: string) => void;
  onCopyPrompt: (prompt: string) => void;
  onHowItWorks: () => void;
  onStatusChange: (status: AgentsViewProps["status"]) => void;
  onClose?: () => void;
  headerHeight?: number;
}>;

export type AgentCardData = Readonly<{
  agentPubkey: AgentPubkey;
  name: string;
  avatar: AgentAvatar | undefined;
  sourceLabel: string;
  activeSince: string;
}>;

export type AgentsGuideCard = "securityModel" | "ledgerSync";

type PullToRefresh = Readonly<{ isRefreshing: boolean; onRefresh: () => void }>;

export type ExistingAgentsProps = Readonly<{
  isIntroOpen: boolean;
  isNoAgentsFoundOpen: boolean;
  onOpenIntro: () => void;
  onCloseIntro: () => void;
  onCloseNoAgentsFound: () => void;
  onConnectLedger: () => void;
  onCopyPrompt: () => void;
}>;

export type AgentsEmptyViewProps = PullToRefresh &
  Readonly<{
    prompt: string;
    isPromptExpanded: boolean;
    onTogglePrompt: () => void;
    onCopyPrompt: () => void;
    onHowItWorks: () => void;
    expandedGuideCard: AgentsGuideCard | undefined;
    onToggleGuideCard: (card: AgentsGuideCard) => void;
    existingAgents: ExistingAgentsProps;
  }>;

export type AgentsViewProps =
  | Readonly<{ status: "loading" }>
  | Readonly<{
      status: "error";
      reason: ConnectLedgerFailure;
      onRetry: () => void;
      onClose?: () => void;
    }>
  | (Readonly<{ status: "empty" }> & AgentsEmptyViewProps)
  | Readonly<{
      status: "ready";
      agents: readonly AgentCardData[];
      unreadableCount: number;
      onOpenAgent: (agentPubkey: AgentPubkey, name: string) => void;
    }>;
