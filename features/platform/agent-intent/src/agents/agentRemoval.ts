import type { App18Identity } from "@domain/entity-agent-intent-identity";
import {
  AgentAccessPendingError,
  AgentAccountAccessRemainsError,
  AgentApp16AccessError,
  AgentDeviceStepExpiredError,
} from "../errors";
import { holdAgent } from "../internals/agentOperations";
import { DEVICE_STEP_WINDOW_MS, watchDevice } from "../internals/deviceStepWindow";
import { ignoreFailure } from "../internals/ignoreFailure";
import type { AgentDeviceSession } from "../ports/agentTrustchain";
import {
  POSSIBLE_COMMIT_RETENTION_MS,
  type App16MembershipPort,
  type PossibleCommitStorePort,
} from "../ports/agents";
import type { IdentityStorePort } from "../ports/identityStore";
import { removeAgentFromApp18 } from "../internals/app18AgentAccess";

export type AgentRemovalInput = {
  readonly identity: App18Identity;
  readonly agentPublicKey: string;
  /** The user confirmed the agent never got account access: no blocker while Ledger Sync stays unreadable. */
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
  // The closes' last allowed write, set with their records: no device prompt outlasts a record.
  let writableUntil = 0;
  const recordClosing = (streamPath: string, from: number) =>
    possibleCommits.mark({
      attempt: `removal/${rootId}/${streamPath}`,
      agentKey,
      trustchainId: rootId,
      streamPath,
      keepUntil: new Date(from + POSSIBLE_COMMIT_RETENTION_MS).toISOString(),
    });
  const assertWritable = () => {
    if (writableUntil <= Date.now()) {
      throw new AgentDeviceStepExpiredError(
        "The removal took too long, so the streams it had not closed yet stay open: start it again",
      );
    }
  };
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
      { store, session: watchDevice(session, assertWritable).session },
      {
        identity,
        agentPublicKey,
        beforeDeviceWrite: assertWritable,
        // Also with streams listed: a write whose response was lost may have added another one.
        beforeClosing: async (paths, listedPaths) => {
          const streamNotListed = await possibleCommits.hasUnlistedStreamForAgent(
            agentKey,
            rootId,
            listedPaths,
          );
          if (streamNotListed) throw new AgentAccessPendingError();
          writableUntil = Date.now() + DEVICE_STEP_WINDOW_MS;
          for (const streamPath of paths) {
            await recordClosing(streamPath, writableUntil);
            closing.push(streamPath);
          }
          if (holdsAccountAccess === true) {
            await app16.removeMember(agentPublicKey);
            // The listed grant is gone: a retry after a failed close must not wait for its records.
            await ignoreFailure(() =>
              possibleCommits.forgetAccountAccessForAgent(agentKey, rootId),
            );
            // Its own device prompts must not use up the closes' window.
            writableUntil = Date.now() + DEVICE_STEP_WINDOW_MS;
            for (const streamPath of closing) await recordClosing(streamPath, writableUntil);
          }
        },
      },
    );
    // Another wallet may have given the agent account access while the closes ran, also when the
    // first read was unavailable. The confirmation stands in only for a read that never answered.
    const holdsAccountAccessNow = await app16.hasMember(agentPublicKey);
    if (holdsAccountAccessNow === true) throw new AgentAccountAccessRemainsError();
    const confirmedWithoutLedgerSync = withoutAccountAccess && holdsAccountAccess === undefined;
    if (holdsAccountAccessNow === undefined && !confirmedWithoutLedgerSync) {
      throw new AgentApp16AccessError();
    }
    // The marks stood for accesses that may not be listed yet, and none is left. Kept on a failure:
    // they expire, and until then only refuse more than needed.
    await ignoreFailure(() => possibleCommits.forgetAgent(agentKey, rootId));
    return { accountAccessRemoved: holdsAccountAccess === true, closedPaths };
  } catch (error) {
    // From the failure when it came after the last allowed write: the listing lag starts there.
    const from = Math.max(Date.now(), writableUntil);
    // Settled before the hold is released: a late write could undo a retry's records.
    await Promise.all(closing.map(path => ignoreFailure(() => recordClosing(path, from))));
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
