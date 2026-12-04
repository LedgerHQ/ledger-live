import type { AgentIntentEnvironment, App18Identity } from "@domain/entity-agent-intent-identity";
import {
  AgentAccountAccessIncompleteError,
  AgentAccountAccessPossibleError,
  AgentEnrollmentCommittedError,
  AgentEnrollmentRejectedError,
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
};

export type AgentDeviceStepsResult = {
  readonly app18: App18AgentAccess;
  readonly accountAccess?: App16AccountAccess;
};

export type AgentEnrollment = {
  readonly request: AgentLinkRequest;
  connect(): Promise<void>;
  /** A retry after a failure skips the steps already done; a call already running is shared. */
  runDeviceSteps(
    session: AgentDeviceSession,
    input: AgentDeviceStepsInput,
  ): Promise<AgentDeviceStepsResult>;
  saveProfile(options?: { readonly iconRef?: string }): Promise<void>;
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

  const runApp18Step = async (session: AgentDeviceSession, identity: App18Identity) => {
    await possibleCommits.mark({
      signature: request.signature,
      agentKey: request.publicKey,
      expiresAt: request.expiresAt,
    });
    try {
      return await addAgentToApp18(
        { store, session },
        {
          identity,
          agent,
          ...(recovery && { expectedTrustchainId: request.previousTrustchainId }),
        },
      );
    } catch (error) {
      if (await nothingCommitted(error, session, identity)) {
        await possibleCommits.forget(request.signature);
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
    { identity, environment, ledgerSync, app16 }: AgentDeviceStepsInput,
  ): Promise<AgentDeviceStepsResult> => {
    const mayHideAccountAccess =
      !recovery && ledgerSync === undefined && accountAccess === undefined && app16 !== "missing";
    if (mayHideAccountAccess) throw new AgentAccountAccessPossibleError();
    app18 ??= await runApp18Step(session, identity);
    if (!recovery && ledgerSync !== undefined && accountAccess === undefined) {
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

  return {
    request,
    connect: () => channel.connect(),

    runDeviceSteps(session, input) {
      if (rejecting) return Promise.reject(new AgentEnrollmentRejectedError());
      running ??= run(session, input).finally(() => {
        running = undefined;
      });
      return running;
    },

    async saveProfile(options = {}) {
      const profile = {
        name: request.name,
        description: request.description,
        source: request.source,
        ...(options.iconRef !== undefined && { iconRef: options.iconRef }),
      };
      const updated = recovery && (await profiles.update(request.publicKey, profile)) === "updated";
      if (!updated) await profiles.create(request.publicKey, profile);
    },

    async deliver() {
      if (app18 === undefined) throw new Error("The device steps must succeed before delivery");
      if (accountAccessPending) throw new AgentAccountAccessIncompleteError();
      await channel.deliver(agentCompletionPayload(request, app18.trustchainId, accountAccess));
      await possibleCommits.forget(request.signature);
    },

    async reject({ app18: agentStatus }) {
      // Checked and set before any await, so device steps cannot start in between.
      if (running !== undefined || app18 !== undefined) throw new AgentEnrollmentCommittedError();
      rejecting = true;
      const mayHaveCommitted = await possibleCommitFor(agentStatus).catch((error: unknown) => {
        rejecting = false;
        throw error;
      });
      if (mayHaveCommitted) {
        rejecting = false;
        throw new AgentEnrollmentCommittedError();
      }
      await channel.reject();
    },

    close: () => channel.close(),
  };
}

function isRefusedOnDevice(error: unknown): boolean {
  return error instanceof Error && error.name === "UserRefusedOnDevice";
}
