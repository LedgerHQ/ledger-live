import { useMemo } from "react";
import { agentIntentReviewerApi, isMissingAgentProfile } from "@domain/api-agent-intent";
import { AgentPubkeySchema } from "@domain/entity-agent-intent";
import type { AgentProfilePort } from "@features/platform-agent-intent";
import { useDispatch } from "~/context/hooks";

const { createAgentProfile, updateAgentProfile, deleteAgentProfile } =
  agentIntentReviewerApi.endpoints;

export function useAgentProfilePort(): AgentProfilePort {
  const dispatch = useDispatch();
  return useMemo(
    () => ({
      create: (agentPublicKey, profile) =>
        dispatch(
          createAgentProfile.initiate({
            agentPubkey: AgentPubkeySchema.parse(agentPublicKey),
            profile,
          }),
        ).unwrap(),
      update: async (agentPublicKey, update) => {
        try {
          await dispatch(
            updateAgentProfile.initiate({
              agentPubkey: AgentPubkeySchema.parse(agentPublicKey),
              update,
            }),
          ).unwrap();
          return "updated";
        } catch (error) {
          if (isMissingAgentProfile(error)) return "missing";
          throw error;
        }
      },
      delete: agentPublicKey =>
        dispatch(deleteAgentProfile.initiate(AgentPubkeySchema.parse(agentPublicKey))).unwrap(),
    }),
    [dispatch],
  );
}
