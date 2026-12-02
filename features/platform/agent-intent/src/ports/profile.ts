export type AgentProfileInput = {
  readonly name: string;
  readonly description: string;
  readonly source: string;
  readonly iconRef?: string;
};

export interface ProfilePort {
  createProfile(agentPubkey: string, profile: AgentProfileInput): Promise<void>;
  deleteProfile(agentPubkey: string): Promise<void>;
}
