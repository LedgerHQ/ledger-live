import type { AgentIntentEnvironment, App18Identity } from "@domain/entity-agent-intent-identity";
import {
  AgentAccountAccessIncompleteError,
  AgentAccountAccessPossibleError,
  AgentCompletionStartedError,
  AgentDeviceStepsMissingError,
  AgentDeviceStepExpiredError,
  AgentDeviceStepsRunningError,
  AgentDescriptionUnsupportedError,
  AgentEnrollmentClosedError,
  AgentEnrollmentCommittedError,
  AgentEnrollmentInProgressError,
  AgentEnrollmentRejectedError,
  AgentEnvironmentMismatchError,
  AgentNameUnsupportedError,
  AgentRecoveryTrustchainMismatchError,
  AgentRelayError,
  AgentRequestExpiredError,
} from "../errors";
import { agentCompletionPayload, openAgentChannel, throughRelay } from "../internals/agentChannel";
import { agentOperation, holdAgent } from "../internals/agentOperations";
import { DEVICE_STEP_WINDOW_MS, watchDevice } from "../internals/deviceStepWindow";
import { ignoreFailure } from "../internals/ignoreFailure";
import type { AgentDeviceSession } from "../ports/agentTrustchain";
import {
  POSSIBLE_COMMIT_RETENTION_MS,
  type AgentProfilePort,
  type PossibleCommitStorePort,
} from "../ports/agents";
import type { IdentityStorePort } from "../ports/identityStore";
import {
  agentNameProblem,
  isAgentRecoveryRequest,
  isStorableAgentDescription,
  type AgentLinkRequest,
} from "./agentLink";
import type { AgentAccessStatus } from "./agentRemoval";
import {
  assertLedgerSyncContext,
  grantApp16Access,
  type App16Grant,
} from "../internals/app16AgentAccess";
import { addAgentToApp18, assertAgentAccessCurrent } from "../internals/app18AgentAccess";
import type {
  AgentRelayWebSocketFactory,
  App16AccountAccess,
  App18AgentAccess,
  LedgerSyncContext,
} from "./agentAccess";

export type AgentEnrollmentDependencies = {
  readonly store: IdentityStorePort;
  readonly profiles: AgentProfilePort;
  /**
   * One per app, the same `removeAgentAccess` gets: the enrollments and removals of an agent exclude
   * each other within one store.
   */
  readonly possibleCommits: PossibleCommitStorePort;
  /** The Trustchain API of the link's environment, which relays the completion. */
  readonly relayBaseUrl: string;
  readonly webSocketFactory?: AgentRelayWebSocketFactory;
};

export type AgentDeviceStepsInput = {
  readonly identity: App18Identity;
  readonly environment: AgentIntentEnvironment;
  /** Set when the user shares account access; a recovery keeps the access it had. */
  readonly ledgerSync?: LedgerSyncContext;
  /** Whether the agent already holds account access, as the agents list knows it; a recovery ignores it. */
  readonly app16: AgentAccessStatus;
  /** The name the user confirmed (the link's when absent): see the README. */
  readonly name?: string;
};

/** What the user changed before approving; `saveProfile` keeps the link's values otherwise. */
export type AgentProfileOptions = {
  readonly iconRef?: string;
  readonly description?: string;
};

export type AgentDeviceStepsResult = {
  readonly app18: App18AgentAccess;
  readonly accountAccess?: App16AccountAccess;
  /** The member name these steps used, which an earlier write may have fixed. */
  readonly name: string;
};

export type AgentEnrollment = {
  readonly request: AgentLinkRequest;
  connect(): Promise<void>;
  /** A retry after a failure skips the steps already done; a call already running is shared. */
  runDeviceSteps(
    session: AgentDeviceSession,
    input: AgentDeviceStepsInput,
  ): Promise<AgentDeviceStepsResult>;
  /**
   * Once a run settled, also a failed one, the name a device step of this enrollment may have
   * written, which later runs keep. A new enrollment of the same link starts without it.
   */
  fixedName(): string | undefined;
  saveProfile(options?: AgentProfileOptions): Promise<void>;
  deliver(): Promise<void>;
  /** The agent's accesses as the agents list knows them: a rejection needs both missing. */
  reject(status: {
    readonly app18: AgentAccessStatus;
    readonly app16: AgentAccessStatus;
  }): Promise<void>;
  /**
   * Closes the relay and stops the device steps before their next device write. The agent gets a
   * new enrollment, or a removal, once this one's device steps, rejection, delivery and profile
   * calls settled: the app closes it when the user leaves it.
   */
  close(): void;
};

// Counts the device step attempts of every enrollment in the process, for their record ids.
let attemptSequence = 0;

// The operations holding an agent that `createAgentEnrollment` started.
const enrollments = new WeakSet<object>();
// Closed while a call still runs: it keeps the agent until they settle.
const closingEnrollments = new WeakSet<object>();

/**
 * Enrollment (v2 link) or recovery (v3 link) of one agent, step by step as the user approves. It
 * holds the agent until `close` and the end of its device steps: the same link returns it, and
 * another link of the agent, or a removal of the agent, is refused
 * (`AgentEnrollmentInProgressError`). A second enrollment could reject while the first writes,
 * and a removal could miss a grant the first makes.
 */
export function createAgentEnrollment(
  dependencies: AgentEnrollmentDependencies,
  request: AgentLinkRequest,
): AgentEnrollment {
  const { possibleCommits } = dependencies;
  const agentKey = request.publicKey.toLowerCase();
  const existing = agentOperation(possibleCommits, agentKey);
  if (existing !== undefined) {
    if (isOpenEnrollmentOf(existing, request)) return existing;
    throw new AgentEnrollmentInProgressError();
  }
  // Before the relay opens: its own check would throw an error the app cannot tell apart.
  if (Date.parse(request.expiresAt) <= Date.now()) throw new AgentRequestExpiredError();
  let release: (() => void) | undefined;
  const enrollment = startAgentEnrollment(dependencies, request, agentKey, inFlight => {
    if (inFlight.length === 0) return release?.();
    closingEnrollments.add(enrollment);
    void Promise.allSettled(inFlight).then(() => release?.());
  });
  release = holdAgent(possibleCommits, agentKey, enrollment);
  enrollments.add(enrollment);
  return enrollment;
}

function isOpenEnrollmentOf(
  operation: object,
  request: AgentLinkRequest,
): operation is AgentEnrollment {
  return (
    enrollments.has(operation) &&
    !closingEnrollments.has(operation) &&
    (operation as AgentEnrollment).request.signature === request.signature
  );
}

function startAgentEnrollment(
  { store, profiles, possibleCommits, relayBaseUrl, webSocketFactory }: AgentEnrollmentDependencies,
  request: AgentLinkRequest,
  agentKey: string,
  onClose: (inFlight: readonly Promise<unknown>[]) => void,
): AgentEnrollment {
  const recovery = isAgentRecoveryRequest(request);
  const agent = { publicKey: request.publicKey, name: request.name };
  const channel = openAgentChannel(request, relayBaseUrl, webSocketFactory);
  let app18: App18AgentAccess | undefined;
  let accountAccess: App16AccountAccess | undefined;
  // What this instance knows may have committed, in case the store dropped or never kept a record.
  let deviceWriteMayHaveCommitted = false;
  let grantMayHaveCommittedHere = false;
  // Apart from the grant itself: an agent Ledger Sync already held keeps its member name there.
  let grantMayHaveWrittenName = false;
  const nameMayBeWritten = () => deviceWriteMayHaveCommitted || grantMayHaveWrittenName;
  // The agents list's status at the last device steps: delivering without access needs `missing`.
  let knownAccountAccess: AgentAccessStatus | undefined;
  let running: Promise<AgentDeviceStepsResult> | undefined;
  // Whether the last device steps did all the user asked: an App-18 access alone may come from a run
  // whose Ledger Sync grant failed.
  let stepsSucceeded = false;
  let rejecting = false;
  let rejectionSent = false;
  let rejection: Promise<void> | undefined;
  // Set at the first delivery attempt: from then on the device steps cannot change it.
  let completion: string | undefined;
  let deliveryChecks = 0;
  let delivered = false;
  let delivery: Promise<void> | undefined;
  // Profile calls still running: a closed enrollment holds the agent until they settle.
  const profileSaves = new Set<Promise<void>>();
  // Set by `close`: the link may get a new enrollment, so this one starts nothing more.
  let closed = false;

  // The agent refuses a completion after the expiry, so no access is granted past it, nor so close to
  // it that the completion could not reach the agent in time.
  const assertNotExpired = () => {
    if (Date.parse(request.expiresAt) - DELIVERY_MARGIN_MS <= Date.now()) {
      throw new AgentRequestExpiredError();
    }
  };
  // Before a relay call: the agent stopped waiting at the expiry, and the relay's own check would
  // throw an error the app cannot tell apart.
  const assertNotPastExpiry = () => {
    if (Date.parse(request.expiresAt) <= Date.now()) throw new AgentRequestExpiredError();
  };
  const assertOpen = () => {
    if (closed) throw new AgentEnrollmentClosedError();
  };
  // Before every device step and write: the user may have left the enrollment meanwhile.
  const assertMayWrite = () => {
    assertOpen();
    assertNotExpired();
  };

  // One record per device step attempt, so a failure never clears another attempt's record, of
  // this instance or another one.
  const newAttempt = (trustchainId: string, grant: boolean) => {
    attemptSequence += 1;
    // Unique without randomness: the sequence is the process's, and a restart moves the time.
    const attempt = `${request.signature}/${Date.now().toString(36)}-${attemptSequence}`;
    // Bounded whatever expiry the agent signed: a record of a step that never settled (the app
    // stopped, or its last mark failed) must not refuse a removal for long.
    const writableUntil = Math.min(
      Date.parse(request.expiresAt),
      Date.now() + DEVICE_STEP_WINDOW_MS,
    );
    const keepUntil = (time: number, streamPath?: string) =>
      possibleCommits.mark({
        attempt,
        signature: request.signature,
        agentKey,
        trustchainId,
        ...(grant && { accountAccess: true }),
        ...(streamPath !== undefined && { streamPath }),
        keepUntil: new Date(time + POSSIBLE_COMMIT_RETENTION_MS).toISOString(),
      });
    return {
      // While the step may still write: its last allowed write, and its listing lag.
      open: () => keepUntil(writableUntil),
      // Before the device write, and once the user approved it.
      assertWritable: () => {
        assertMayWrite();
        // With the margin the expiry keeps: a write sent at the end must still commit in time.
        if (writableUntil - DELIVERY_MARGIN_MS <= Date.now())
          throw new AgentDeviceStepExpiredError();
      },
      // Once it settled, with the stream when the write is known done. A failed write keeps the
      // open record, which lasts longer.
      settle: (streamPath?: string) => ignoreFailure(() => keepUntil(Date.now(), streamPath)),
      // The step committed nothing. A failed forget keeps the record: it only refuses more.
      forget: () => ignoreFailure(() => possibleCommits.forget(attempt)),
    };
  };

  // The store knows of grants of any link of the agent, also before a restart, that the agents
  // list may not show yet.
  const grantMayHaveCommitted = async (trustchainId: string): Promise<boolean> =>
    grantMayHaveCommittedHere ||
    (await possibleCommits.hasAccountAccessForAgent(agentKey, trustchainId));

  const runApp18Step = async (session: AgentDeviceSession, identity: App18Identity) => {
    // Before the mark: a listing on another root cannot show what the signed root holds. Exact,
    // as the agent compares the completion's root with the one it signed.
    if (recovery && identity.trustchain.rootId !== request.previousTrustchainId) {
      throw new AgentRecoveryTrustchainMismatchError();
    }
    const rootId = identity.trustchain.rootId;
    const attempt = newAttempt(rootId, false);
    await attempt.open();
    const device = watchDevice(session, attempt.assertWritable);
    let access: App18AgentAccess;
    try {
      // Again after the record write: the user may have left, or the deadline passed, meanwhile.
      attempt.assertWritable();
      access = await addAgentToApp18(
        { store, session: device.session },
        { identity, agent, beforeDeviceWrite: attempt.assertWritable },
      );
    } catch (error) {
      // A write the device signed may have committed although its response was lost and listings lag.
      if (device.nothingCommitted(error)) {
        await attempt.forget();
      } else {
        deviceWriteMayHaveCommitted = true;
        await attempt.settle();
      }
      throw error;
    }
    if (device.reachedDevice()) {
      deviceWriteMayHaveCommitted = true;
      await attempt.settle(access.streamPath);
    } else {
      // The stream was already there: this attempt wrote nothing.
      await attempt.forget();
    }
    return access;
  };

  const runApp16Step = async (
    session: AgentDeviceSession,
    ledgerSync: LedgerSyncContext,
    app18Access: App18AgentAccess,
    { identity, environment }: Pick<AgentDeviceStepsInput, "identity" | "environment">,
  ): Promise<App16AccountAccess> => {
    const rootId = app18Access.trustchainId;
    assertMayWrite();
    const attempt = newAttempt(rootId, true);
    await attempt.open();
    const device = watchDevice(session, attempt.assertWritable);
    let granted: App16Grant;
    try {
      // Again after the store calls, as App-18 checks right before its device write.
      attempt.assertWritable();
      granted = await grantApp16Access(device.session, {
        ledgerSync,
        app18: { rootId, environment },
        agent,
        identity,
      });
    } catch (error) {
      if (device.nothingCommitted(error)) {
        await attempt.forget();
      } else {
        grantMayHaveCommittedHere = true;
        grantMayHaveWrittenName = true;
        await attempt.settle();
      }
      throw error;
    }
    grantMayHaveCommittedHere = true;
    if (granted.holdsName) grantMayHaveWrittenName = true;
    await attempt.settle();
    return granted.access;
  };

  // For a recovery too: the agent must not be told "rejected" while it holds any access.
  const mayHoldAccess = async (status: {
    readonly app18: AgentAccessStatus;
    readonly app16: AgentAccessStatus;
  }): Promise<boolean> =>
    status.app18 !== "missing" ||
    status.app16 !== "missing" ||
    (await possibleCommits.hasForAgent(agentKey));

  const run = async (
    session: AgentDeviceSession,
    { identity, environment, ledgerSync, app16, name }: AgentDeviceStepsInput,
  ): Promise<AgentDeviceStepsResult> => {
    // The agent checks the environment of the access it gets against the one it signed.
    if (environment !== request.channel.environment) throw new AgentEnvironmentMismatchError();
    const confirmedName = name ?? request.name;
    const problem = agentNameProblem(confirmedName);
    if (problem !== undefined) throw new AgentNameUnsupportedError(problem);
    // A reused App-18 stream wrote nothing, so only a possible write fixes the name.
    if (!nameMayBeWritten()) agent.name = confirmedName;
    knownAccountAccess = app16;
    const rootId = app18?.trustchainId ?? identity.trustchain.rootId;
    const sharing = !recovery && ledgerSync !== undefined && accountAccess === undefined;
    if (!recovery && ledgerSync === undefined && accountAccess === undefined) {
      // The agents list may not show yet a grant an earlier attempt started, also before a restart.
      const mayHideAccountAccess = app16 !== "missing" || (await grantMayHaveCommitted(rootId));
      if (mayHideAccountAccess) throw new AgentAccountAccessPossibleError();
    }
    if (sharing) assertLedgerSyncContext(ledgerSync, { rootId, environment });
    // Another wallet may have rotated App-18 or removed the agent since an earlier run, or during
    // the Ledger Sync step. A failure drops the access, so a retry adds the agent again.
    const assertApp18Current = async (access: App18AgentAccess) => {
      try {
        await assertAgentAccessCurrent(
          { session },
          { identity, agentPublicKey: agent.publicKey, access },
        );
      } catch (error) {
        if (app18 === access) app18 = undefined;
        throw error;
      }
    };
    // Before a Ledger Sync prompt for an agent that may have lost its App-18 access.
    if (app18 !== undefined) await assertApp18Current(app18);
    if (app18 === undefined) {
      assertMayWrite();
      app18 = await runApp18Step(session, identity);
    }
    if (sharing) {
      assertMayWrite();
      accountAccess = await runApp16Step(session, ledgerSync, app18, { identity, environment });
      await assertApp18Current(app18);
    }
    stepsSucceeded = true;
    return { app18, ...(accountAccess && { accountAccess }), name: agent.name };
  };

  const rejectOnce = async (status: {
    readonly app18: AgentAccessStatus;
    readonly app16: AgentAccessStatus;
  }): Promise<void> => {
    // Checked and set before any await, so device steps cannot start in between.
    if (running !== undefined || app18 !== undefined || deviceWriteMayHaveCommitted) {
      throw new AgentEnrollmentCommittedError();
    }
    rejecting = true;
    const mayHaveCommitted = await mayHoldAccess(status).catch((error: unknown) => {
      rejecting = rejectionSent;
      throw error;
    });
    if (mayHaveCommitted) {
      rejecting = rejectionSent;
      throw new AgentEnrollmentCommittedError();
    }
    // Again after the store read: the user may have left meanwhile.
    if (closed) {
      rejecting = rejectionSent;
      throw new AgentEnrollmentClosedError();
    }
    if (Date.parse(request.expiresAt) <= Date.now()) {
      rejecting = rejectionSent;
      throw new AgentRequestExpiredError();
    }
    rejectionSent = true;
    await throughRelay(() => channel.reject());
  };

  const deliverOnce = async (): Promise<void> => {
    if (running !== undefined) throw new AgentDeviceStepsRunningError();
    if (app18 === undefined || !stepsSucceeded) throw new AgentDeviceStepsMissingError();
    if (completion === undefined) {
      // Counted while the store is read, so no device step can change the completion meanwhile.
      deliveryChecks += 1;
      try {
        const withoutAccess = !recovery && accountAccess === undefined;
        if (withoutAccess && (await grantMayHaveCommitted(app18.trustchainId))) {
          throw new AgentAccountAccessIncompleteError();
        }
        if (withoutAccess && knownAccountAccess !== "missing") {
          throw new AgentAccountAccessPossibleError();
        }
      } finally {
        deliveryChecks -= 1;
      }
    }
    completion ??= agentCompletionPayload(request, app18.trustchainId, accountAccess);
    // The channel takes one delivery: a retry after the agent acknowledged it does nothing. The
    // marks stay: the agents list may not show this access yet to another link of the agent.
    if (!delivered) {
      assertOpen();
      assertNotPastExpiry();
      const payload = completion;
      await throughRelay(() => channel.deliver(payload));
      delivered = true;
    }
  };

  const saveProfileOnce = async (options: AgentProfileOptions): Promise<void> => {
    const profile = {
      name: agent.name,
      description: options.description ?? request.description,
      source: request.source,
      ...(options.iconRef !== undefined && { iconRef: options.iconRef }),
    };
    const updated = recovery && (await profiles.update(request.publicKey, profile)) === "updated";
    if (updated) return;
    // Again after the update: the user may have left meanwhile.
    assertOpen();
    try {
      await profiles.create(request.publicKey, profile);
    } catch (error) {
      // A create whose response was lost left the profile, and every retry would fail on it.
      assertOpen();
      const outcome = await Promise.resolve()
        .then(() => profiles.update(request.publicKey, profile))
        .catch(() => "missing" as const);
      if (outcome !== "updated") throw error;
    }
  };

  return {
    request,

    async connect() {
      assertOpen();
      assertNotPastExpiry();
      await throughRelay(() => channel.connect());
    },

    runDeviceSteps(session, input) {
      if (closed) return Promise.reject(new AgentEnrollmentClosedError());
      if (rejecting) return Promise.reject(new AgentEnrollmentRejectedError());
      if (completion !== undefined || deliveryChecks > 0) {
        return Promise.reject(new AgentCompletionStartedError());
      }
      if (running === undefined) stepsSucceeded = false;
      running ??= run(session, input).finally(() => {
        running = undefined;
      });
      return running;
    },

    fixedName: () => (nameMayBeWritten() ? agent.name : undefined),

    saveProfile(options = {}) {
      if (closed) return Promise.reject(new AgentEnrollmentClosedError());
      if (rejecting) return Promise.reject(new AgentEnrollmentRejectedError());
      if (running !== undefined) return Promise.reject(new AgentDeviceStepsRunningError());
      if (app18 === undefined || !stepsSucceeded) {
        return Promise.reject(new AgentDeviceStepsMissingError());
      }
      if (options.description !== undefined && !isStorableAgentDescription(options.description)) {
        return Promise.reject(new AgentDescriptionUnsupportedError());
      }
      const saving = saveProfileOnce(options).finally(() => profileSaves.delete(saving));
      profileSaves.add(saving);
      return saving;
    },

    deliver() {
      if (closed) return Promise.reject(new AgentEnrollmentClosedError());
      // Overlapping calls share one delivery, which the channel sends once.
      delivery ??= deliverOnce().finally(() => {
        delivery = undefined;
      });
      return delivery;
    },

    reject(status) {
      if (closed) return Promise.reject(new AgentEnrollmentClosedError());
      // Overlapping calls share one attempt, so a failing one cannot release another's guard.
      rejection ??= rejectOnce(status).finally(() => {
        rejection = undefined;
      });
      return rejection;
    },

    close: () => {
      closed = true;
      try {
        channel.close();
      } catch (error) {
        throw new AgentRelayError(error);
      } finally {
        // Also when the relay throws: the hold is released once the calls still running settle.
        onClose([running, rejection, delivery, ...profileSaves].filter(step => step !== undefined));
      }
    },
  };
}

/** The time a completion needs to reach the agent over the relay before the request expires. */
const DELIVERY_MARGIN_MS = 30_000;

export { DEVICE_STEP_WINDOW_MS };
