export type AgentAccessRemovalInput = Readonly<{
  agentPublicKey: string;
  withoutAccountAccess?: boolean;
}>;

export type AgentAccessRemovalResult = Readonly<{
  accountAccessRemoved: boolean;
  closedPaths: readonly string[];
}>;

export type RemoveAgentAccess = (
  input: AgentAccessRemovalInput,
) => Promise<AgentAccessRemovalResult>;

export type AgentRemovalPorts = Readonly<{
  removeAgentAccess: RemoveAgentAccess;
  onRemoved: () => void;
}>;
