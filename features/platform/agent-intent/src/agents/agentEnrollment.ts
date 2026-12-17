import type { AgentIntentEnvironment, App18Identity } from "@domain/entity-agent-intent-identity";
import {
  AgentAccountAccessIncompleteError,
  AgentAccountAccessPossibleError,
  AgentCompletionStartedError,
  AgentEnrollmentCommittedError,
  AgentEnrollmentRejectedError,
  AgentRecoveryTrustchainMismatchError,
  AgentRequestExpiredError,
  AgentStreamNotListedError,
} from "../errors";
import { agentCompletionPayload, openAgentChannel } from "../internals/agentChannel";
import type { EnrollmentChannelWebSocketFactory } from "../internals/agentIntentSdk/enrollmentChannel";
import type { AgentDeviceSession } from "../ports/agentTrustchain";
import type { AgentProfilePort, PossibleCommitStorePort } from "../ports/agents";
import type { IdentityStorePort } from "../ports/identityStore";
import { isAgentRecoveryRequest, type AgentLinkRequest } from "./agentLink";
import type { AgentAccessStatus } from "./agentRemoval";
import {
  grantApp16Access,
  type App16AccountAccess,
  type LedgerSyncContext,
} from "./app16AgentAccess";
import { addAgentToApp18, hasOpenAgentStream, type App18AgentAccess } from "./app18AgentAccess";

export type AgentEnrollmentDependencies = {
  readonly store: IdentityStorePort;
  readonly profiles: AgentProfilePort;
  readonly possibleCommits: PossibleCommitStorePort;
  /** The Trustchain API of the link's environment, which relays the completion. */
  readonly relayBaseUrl: string;
  readonly webSocketFactory?: EnrollmentChannelWebSocketFactory;
};

export type AgentDeviceStepsInput = {
  readonly identity: App18Identity;
  readonly environment: AgentIntentEnvironment;
  /** Set when the user shares account access; a recovery keeps the access it had. */
  readonly ledgerSync?: LedgerSyncContext;
  /** Whether the agent already holds account access, as the agents list knows it; a recovery ignores it. */
  readonly app16: AgentAccessStatus;
  readonly onAgentRegistered?: () => void;
};

export type AgentDeviceStepsResult = {
  readonly app18: App18AgentAccess;
  readonly accountAccess?: App16AccountAccess;
};

export type AgentProfileSaveOptions = {
  readonly iconRef?: string;
  readonly name?: string;
  readonly description?: string;
};

export type AgentEnrollment = {
  readonly request: AgentLinkRequest;
  connect(): Promise<void>;
  /** A retry after a failure skips the steps already done; a call already running is shared. */
  runDeviceSteps(
    session: AgentDeviceSession,
    input: AgentDeviceStepsInput,
  ): Promise<AgentDeviceStepsResult>;
  saveProfile(options?: AgentProfileSaveOptions): Promise<void>;
  deliver(): Promise<void>;
  /** `app18`: whether the agent already holds App-18 access, as the agents list knows it. */
  reject(status: { readonly app18: AgentAccessStatus }): Promise<void>;
  close(): void;
};

/** Enrollment (v2 link) or recovery (v3 link) of one agent, step by step as the user approves. */
export function createAgentEnrollment(
  { store, profiles, possibleCommits, relayBaseUrl, webSocketFactory }: AgentEnrollmentDependencies,
  request: AgentLinkRequest,
): AgentEnrollment {
  const recovery = isAgentRecoveryRequest(request);
  const agent = { publicKey: request.publicKey, name: request.name };
  const channel = openAgentChannel(request, relayBaseUrl, webSocketFactory);
  let app18: App18AgentAccess | undefined;
  let accountAccess: App16AccountAccess | undefined;
  let accountAccessPending = false;
  let running: Promise<AgentDeviceStepsResult> | undefined;
  let rejecting = false;
  let rejectionSent = false;
  let rejection: Promise<void> | undefined;
  // Set at the first delivery attempt: from then on the device steps cannot change it.
  let completion: string | undefined;
  let delivered = false;

  // The agent refuses a completion after the expiry, so no access is granted past it.
  const assertNotExpired = () => {
    if (Date.parse(request.expiresAt) <= Date.now()) throw new AgentRequestExpiredError();
  };

  const runApp18Step = async (session: AgentDeviceSession, identity: App18Identity) => {
    // Before the mark: a listing on another root cannot show what the signed root holds. Exact,
    // as the agent compares the completion's root with the one it signed.
    if (recovery && identity.trustchain.rootId !== request.previousTrustchainId) {
      throw new AgentRecoveryTrustchainMismatchError();
    }
    // A refusal or an empty listing proves only that this attempt committed nothing: an earlier
    // attempt's mark on this trustchain stays, also across restarts.
    const markedBefore = await possibleCommits.has(request.signature, identity.trustchain.rootId);
    await possibleCommits.mark({
      signature: request.signature,
      agentKey: request.publicKey,
      expiresAt: request.expiresAt,
      trustchainId: identity.trustchain.rootId,
    });
    try {
      return await addAgentToApp18(
        { store, session },
        {
          identity,
          agent,
          beforeDeviceWrite: assertNotExpired,
        },
      );
    } catch (error) {
      // The device write returned, so the stream may exist even when a listing does not show it.
      if (error instanceof AgentStreamNotListedError) throw error;
      if (!markedBefore && (await nothingCommitted(error, session, identity))) {
        await possibleCommits.forget(request.signature, identity.trustchain.rootId);
      }
      throw error;
    }
  };

  const possibleCommitFor = async (agentStatus: AgentAccessStatus): Promise<boolean> =>
    (await possibleCommits.has(request.signature)) ||
    (!recovery &&
      (agentStatus !== "missing" || (await possibleCommits.hasForAgent(request.publicKey))));

  const nothingCommitted = async (
    error: unknown,
    session: AgentDeviceSession,
    identity: App18Identity,
  ): Promise<boolean> => {
    if (isRefusedOnDevice(error)) return true;
    const committed = await hasOpenAgentStream(session, {
      identity,
      agentPublicKey: request.publicKey,
    }).catch(() => true);
    return !committed;
  };

  const run = async (
    session: AgentDeviceSession,
    { identity, environment, ledgerSync, app16, onAgentRegistered }: AgentDeviceStepsInput,
  ): Promise<AgentDeviceStepsResult> => {
    const mayHideAccountAccess =
      !recovery && ledgerSync === undefined && accountAccess === undefined && app16 !== "missing";
    if (mayHideAccountAccess) throw new AgentAccountAccessPossibleError();
    if (app18 === undefined) {
      assertNotExpired();
      app18 = await runApp18Step(session, identity);
    }
    onAgentRegistered?.();
    if (!recovery && ledgerSync !== undefined && accountAccess === undefined) {
      assertNotExpired();
      accountAccessPending = true;
      accountAccess = await grantApp16Access(session, {
        ledgerSync,
        app18: { rootId: app18.trustchainId, environment },
        agent,
      });
      accountAccessPending = false;
    }
    return { app18, ...(accountAccess && { accountAccess }) };
  };

  const rejectOnce = async (agentStatus: AgentAccessStatus): Promise<void> => {
    // Checked and set before any await, so device steps cannot start in between.
    if (running !== undefined || app18 !== undefined) throw new AgentEnrollmentCommittedError();
    rejecting = true;
    const mayHaveCommitted = await possibleCommitFor(agentStatus).catch((error: unknown) => {
      rejecting = rejectionSent;
      throw error;
    });
    if (mayHaveCommitted) {
      rejecting = rejectionSent;
      throw new AgentEnrollmentCommittedError();
    }
    rejectionSent = true;
    await channel.reject();
  };

  return {
    request,
    connect: () => channel.connect(),

    runDeviceSteps(session, input) {
      if (rejecting) return Promise.reject(new AgentEnrollmentRejectedError());
      if (completion !== undefined) return Promise.reject(new AgentCompletionStartedError());
      running ??= run(session, input).finally(() => {
        running = undefined;
      });
      return running;
    },

    async saveProfile(options = {}) {
      const profile = {
        name: options.name ?? request.name,
        description: options.description ?? request.description,
        source: request.source,
        ...(options.iconRef !== undefined && { iconRef: options.iconRef }),
      };
      const updated = recovery && (await profiles.update(request.publicKey, profile)) === "updated";
      if (!updated) await profiles.create(request.publicKey, profile);
    },

    async deliver() {
      if (app18 === undefined) throw new Error("The device steps must succeed before delivery");
      if (accountAccessPending) throw new AgentAccountAccessIncompleteError();
      if (running !== undefined) throw new Error("The device steps must finish before delivery");
      completion ??= agentCompletionPayload(request, app18.trustchainId, accountAccess);
      // The channel takes one delivery: after the agent acknowledged it, a retry only cleans up.
      if (!delivered) {
        await channel.deliver(completion);
        delivered = true;
      }
      await possibleCommits.forget(request.signature, app18.trustchainId);
    },

    reject({ app18: agentStatus }) {
      // Overlapping calls share one attempt, so a failing one cannot release another's guard.
      rejection ??= rejectOnce(agentStatus).finally(() => {
        rejection = undefined;
      });
      return rejection;
    },

    close: () => channel.close(),
  };
}

function isRefusedOnDevice(error: unknown): boolean {
  return error instanceof Error && error.name === "UserRefusedOnDevice";
}
