import type { App18Identity } from "@domain/entity-agent-intent-identity";
import { AgentApp16AccessError } from "../errors";
import type { AgentDeviceSession } from "../ports/agentTrustchain";
import type { App16MembershipPort } from "../ports/agents";
import type { IdentityStorePort } from "../ports/identityStore";
import { removeAgentFromApp18 } from "./app18AgentAccess";

export type AgentRemovalInput = {
  readonly identity: App18Identity;
  readonly agentPublicKey: string;
  /** The user confirmed the agent never got account access, so unreadable Ledger Sync is no blocker. */
  readonly withoutAccountAccess?: boolean;
};

export type AgentRemovalResult = {
  readonly accountAccessRemoved: boolean;
  readonly closedPaths: readonly string[];
};

/**
 * Checks the App-18 side first, then takes account access away through the wallet's Ledger Sync,
 * then closes the agent's streams. The BFF profile is deleted on its own, so a profile failure
 * never undoes these steps.
 */
export async function removeAgentAccess(
  {
    store,
    session,
    app16,
  }: {
    readonly store: IdentityStorePort;
    readonly session: AgentDeviceSession;
    readonly app16: App16MembershipPort;
  },
  { identity, agentPublicKey, withoutAccountAccess = false }: AgentRemovalInput,
): Promise<AgentRemovalResult> {
  const holdsAccountAccess = await app16.hasMember(agentPublicKey);
  if (holdsAccountAccess === undefined && !withoutAccountAccess) throw new AgentApp16AccessError();
  const { closedPaths } = await removeAgentFromApp18(
    { store, session },
    {
      identity,
      agentPublicKey,
      beforeClosing: async () => {
        if (holdsAccountAccess === true) await app16.removeMember(agentPublicKey);
      },
    },
  );
  return { accountAccessRemoved: holdsAccountAccess === true, closedPaths };
}

export type AgentAccessStatus = "present" | "missing" | "unknown";

/** What the agent screen can restore: only one missing access, and only for an agent with a profile. */
export function agentRestoreOffer({
  hasProfile,
  app18,
  app16,
}: {
  readonly hasProfile: boolean;
  readonly app18: AgentAccessStatus;
  readonly app16: AgentAccessStatus;
}): "agent-access" | "account-access" | undefined {
  if (!hasProfile) return undefined;
  if (app18 === "missing" && app16 === "present") return "agent-access";
  if (app18 === "present" && app16 === "missing") return "account-access";
  return undefined;
}
