import { useMemo } from "react";
import type { RemoveAgentAccess } from "@features/flow-agent-intent-agent-detail";
import { removeAgentAccess as removeAgentAccessOnDevice } from "@features/platform-agent-intent";
import { possibleCommitStore } from "./possibleCommitStore";
import { useAgentAccess } from "./useAgentAccess";
import { useAgentDeviceStep } from "./useAgentDeviceStep";

export function useRemoveAgentAccessStep() {
  const access = useAgentAccess();
  const { runOnDevice, deviceStep } = useAgentDeviceStep();

  const removeAgentAccess = useMemo<RemoveAgentAccess | undefined>(() => {
    if (!access.hasIdentity) return undefined;
    return async ({ agentPublicKey, withoutAccountAccess }) => {
      const identity = access.identity();
      return runOnDevice((session, progress) => {
        const app16 = access.app16Membership(session);
        return removeAgentAccessOnDevice(
          {
            store: access.identityStore(),
            session,
            app16: {
              ...app16,
              removeMember: memberPublicKey =>
                progress.during("removing-account-access", () =>
                  app16.removeMember(memberPublicKey),
                ),
            },
            possibleCommits: possibleCommitStore,
          },
          { identity, agentPublicKey, withoutAccountAccess },
        );
      });
    };
  }, [access, runOnDevice]);

  return { removeAgentAccess, deviceStep };
}
