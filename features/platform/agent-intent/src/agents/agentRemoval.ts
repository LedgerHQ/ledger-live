import type { App18Identity } from "@domain/entity-agent-intent-identity";
import { AgentAccessPendingError, AgentApp16AccessError } from "../errors";
import { holdAgent } from "../internals/agentOperations";
import type { AgentDeviceSession } from "../ports/agentTrustchain";
import {
  POSSIBLE_COMMIT_RETENTION_MS,
  type App16MembershipPort,
  type PossibleCommitStorePort,
} from "../ports/agents";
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
 * never undoes these steps. Refused while an enrollment's write may not be listed yet, and while an
 * enrollment or another removal of the agent runs (`AgentEnrollmentInProgressError`), so it never
 * reports an access gone that the agent still holds.
 */
export async function removeAgentAccess(
  {
    store,
    session,
    app16,
    possibleCommits,
  }: {
    readonly store: IdentityStorePort;
    readonly session: AgentDeviceSession;
    readonly app16: App16MembershipPort;
    /** The app's one store, which its enrollments get too: they exclude each other through it. */
    readonly possibleCommits: PossibleCommitStorePort;
  },
  { identity, agentPublicKey, withoutAccountAccess = false }: AgentRemovalInput,
): Promise<AgentRemovalResult> {
  const agentKey = agentPublicKey.toLowerCase();
  const rootId = identity.trustchain.rootId;
  // A retry's listing may lag behind a close: it refuses while one of these streams is missing.
  const closing: string[] = [];
  const recordClosing = (streamPath: string) =>
    possibleCommits.mark({
      attempt: `removal/${rootId}/${streamPath}`,
      agentKey,
      trustchainId: rootId,
      streamPath,
      keepUntil: new Date(Date.now() + POSSIBLE_COMMIT_RETENTION_MS).toISOString(),
    });
  // Held until the records are forgotten, so no enrollment of the agent grants meanwhile.
  const release = holdAgent(possibleCommits, agentKey, {});
  try {
    const holdsAccountAccess = await app16.hasMember(agentPublicKey);
    if (holdsAccountAccess === undefined && !withoutAccountAccess) {
      throw new AgentApp16AccessError();
    }
    const grantNotListed =
      holdsAccountAccess !== true &&
      (await possibleCommits.hasAccountAccessForAgent(agentKey, rootId));
    if (grantNotListed) throw new AgentAccessPendingError();
    const { closedPaths } = await removeAgentFromApp18(
      { store, session },
      {
        identity,
        agentPublicKey,
        // Also with streams listed: a write whose response was lost may have added another one.
        beforeClosing: async (paths, listedPaths) => {
          const streamNotListed = await possibleCommits.hasUnlistedStreamForAgent(
            agentKey,
            rootId,
            listedPaths,
          );
          if (streamNotListed) throw new AgentAccessPendingError();
          for (const streamPath of paths) {
            await recordClosing(streamPath);
            closing.push(streamPath);
          }
          if (holdsAccountAccess === true) {
            await app16.removeMember(agentPublicKey);
            // The listed grant is gone: a retry after a failed close must not wait for its records.
            await possibleCommits
              .forgetAccountAccessForAgent(agentKey, rootId)
              .catch(() => undefined);
          }
        },
      },
    );
    // The marks stood for accesses that may not be listed yet, and none is left. Kept on a failure:
    // they expire, and until then only refuse more than needed.
    await possibleCommits.forgetAgent(agentKey, rootId).catch(() => undefined);
    return { accountAccessRemoved: holdsAccountAccess === true, closedPaths };
  } catch (error) {
    // Counted from the failure, not from before a device prompt that may have lasted.
    await Promise.all(closing.map(recordClosing)).catch(() => undefined);
    throw error;
  } finally {
    release();
  }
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
