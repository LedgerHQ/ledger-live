import type { AgentPubkey } from "@domain/entity-agent-intent";
import { progressAfterAccessFailure, type AgentRemovalProgress } from "./agentRemovalProgress";
import type { RemoveAgentAccess } from "./ports";

export type AgentRemovalController = Readonly<{
  removeAccess: (withoutAccountAccess: boolean) => Promise<AgentRemovalProgress>;
  deleteProfile: (accountAccessRemoved: boolean) => Promise<AgentRemovalProgress>;
}>;

export function createAgentRemovalController({
  agentPubkey,
  removeAgentAccess,
  deleteAgentProfile,
}: Readonly<{
  agentPubkey: AgentPubkey;
  removeAgentAccess: RemoveAgentAccess;
  deleteAgentProfile: (agentPubkey: AgentPubkey) => Promise<void>;
}>): AgentRemovalController {
  return {
    removeAccess: async withoutAccountAccess => {
      try {
        const { accountAccessRemoved } = await removeAgentAccess({
          agentPublicKey: agentPubkey,
          withoutAccountAccess,
        });
        return { step: "finish", accountAccessRemoved };
      } catch (error) {
        return progressAfterAccessFailure(error, withoutAccountAccess);
      }
    },
    deleteProfile: async accountAccessRemoved => {
      try {
        await deleteAgentProfile(agentPubkey);
        return { step: "removed" };
      } catch {
        return { step: "profile-failed", accountAccessRemoved };
      }
    },
  };
}
