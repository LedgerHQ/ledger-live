import type { AgentPubkey } from "@domain/entity-agent-intent";
import type { AgentAvatar } from "@features/platform-agent-intent";

export type AgentsProps = Readonly<{
  canListAgents: boolean;
  agentAppUrl: string;
  onOpenAgent: (agentPubkey: AgentPubkey, name: string) => void;
  onCopyPrompt: (prompt: string) => void;
  onHowItWorks: () => void;
  onAddAgentAvailabilityChange: (isAvailable: boolean) => void;
  onClose?: () => void;
}>;

export type AgentCardData = Readonly<{
  agentPubkey: AgentPubkey;
  name: string;
  avatar: AgentAvatar | undefined;
  sourceLabel: string;
  activeSince: string;
}>;

type PullToRefresh = Readonly<{ isRefreshing: boolean; onRefresh: () => void }>;

export type AgentsGuideCard = "securityModel" | "ledgerSync";

export type AgentsEmptyViewProps = PullToRefresh &
  Readonly<{
    prompt: string;
    isPromptExpanded: boolean;
    onTogglePrompt: () => void;
    onCopyPrompt: () => void;
    onCopyExample: (prompt: string) => void;
    onHowItWorks: () => void;
    expandedGuideCard: AgentsGuideCard | undefined;
    onToggleGuideCard: (card: AgentsGuideCard) => void;
  }>;

export type AgentsViewProps =
  | Readonly<{ status: "loading" }>
  | Readonly<{ status: "error"; onRetry: () => void; onClose?: () => void }>
  | (Readonly<{ status: "empty" }> & AgentsEmptyViewProps)
  | (PullToRefresh &
      Readonly<{
        status: "ready";
        agents: readonly AgentCardData[];
        unreadableCount: number;
        onOpenAgent: (agentPubkey: AgentPubkey, name: string) => void;
      }>);
