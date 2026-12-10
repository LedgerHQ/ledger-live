import type { AgentPubkey } from "@domain/entity-agent-intent";
import type { AgentAvatar } from "@features/platform-agent-intent";

export type AgentsProps = Readonly<{
  agentAppUrl: string;
  onOpenAgent: (agentPubkey: AgentPubkey, name: string) => void;
  onCopyPrompt: (prompt: string) => void;
  onHowItWorks: () => void;
  onAddAgentAvailabilityChange: (isAvailable: boolean) => void;
}>;

export type AgentCardData = Readonly<{
  agentPubkey: AgentPubkey;
  name: string;
  avatar: AgentAvatar | undefined;
  sourceLabel: string;
  activeSince: string;
}>;

type PullToRefresh = Readonly<{ isRefreshing: boolean; onRefresh: () => void }>;

export type AgentsViewProps =
  | Readonly<{ status: "loading" }>
  | Readonly<{ status: "error"; onRetry: () => void }>
  | (PullToRefresh &
      Readonly<{
        status: "empty";
        prompt: string;
        onCopyPrompt: () => void;
        onHowItWorks: () => void;
      }>)
  | (PullToRefresh &
      Readonly<{
        status: "ready";
        agents: readonly AgentCardData[];
        unreadableCount: number;
        onOpenAgent: (agentPubkey: AgentPubkey, name: string) => void;
      }>);
