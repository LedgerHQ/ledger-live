import type { AgentPubkey } from "@domain/entity-agent-intent";
import type { AgentAvatar } from "../../logic/agentAvatar";

export type AgentsProps = Readonly<{
  formatDate: (date: Date) => string;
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

export type AgentsViewProps =
  | Readonly<{ status: "loading" }>
  | Readonly<{ status: "error"; onRetry: () => void }>
  | Readonly<{ status: "empty"; onCopyPrompt: () => void; onHowItWorks: () => void }>
  | Readonly<{
      status: "ready";
      agents: readonly AgentCardData[];
      unreadableCount: number;
      onOpenAgent: (agentPubkey: AgentPubkey, name: string) => void;
    }>;
