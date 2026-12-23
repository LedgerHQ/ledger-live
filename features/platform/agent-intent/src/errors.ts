import type { AgentNameProblem } from "./agents/agentLink";

export class AgentIntentError extends Error {
  override name: string = "AgentIntentError";
}

export class IdentityStoreLockedError extends AgentIntentError {
  override name = "IdentityStoreLockedError" as const;
  constructor(message = "The Agent Intent identity cannot be read yet") {
    super(message);
  }
}

export class IdentityStoreCorruptError extends AgentIntentError {
  override name = "IdentityStoreCorruptError" as const;
  constructor(message = "The stored Agent Intent identity is unreadable") {
    super(message);
  }
}

export class IdentityStoreConflictError extends AgentIntentError {
  override name = "IdentityStoreConflictError" as const;
  constructor() {
    super("An Agent Intent identity is already stored: new pending credentials cannot replace it");
  }
}

export class IdentityStoreInvalidRecordError extends AgentIntentError {
  override name = "IdentityStoreInvalidRecordError" as const;
  constructor() {
    super("The Agent Intent identity to save would not be readable on the next start");
  }
}

export class App18IdentityRestoreError extends AgentIntentError {
  override name = "App18IdentityRestoreError" as const;
  constructor(cause: unknown) {
    super("The stored Agent Intent identity could not be restored, try again later", { cause });
  }
}

export class App18IdentityCleanupError extends AgentIntentError {
  override name = "App18IdentityCleanupError" as const;
  readonly cleanupCause: unknown;
  constructor(cause: unknown, cleanupCause: unknown) {
    super("The unreadable Agent Intent identity could not be cleared", { cause });
    this.cleanupCause = cleanupCause;
  }
}

export class App18StreamMissingError extends AgentIntentError {
  override name = "App18StreamMissingError" as const;
  constructor() {
    super("The App-18 stream is missing");
  }
}

export class App18StreamClosedError extends AgentIntentError {
  override name = "App18StreamClosedError" as const;
  constructor() {
    super("The App-18 stream is closed");
  }
}

export class App18MemberMissingError extends AgentIntentError {
  override name = "App18MemberMissingError" as const;
  constructor() {
    super("This instance is not a member of the App-18 stream");
  }
}

export class App18MemberPermissionsError extends AgentIntentError {
  override name = "App18MemberPermissionsError" as const;
  readonly permissions: number;
  constructor(permissions: number, expected: number) {
    super(
      `The App-18 member has permissions 0x${permissions.toString(16)}, expected 0x${expected.toString(16)}`,
    );
    this.permissions = permissions;
  }
}

export class App18IdentityStaleError extends AgentIntentError {
  override name = "App18IdentityStaleError" as const;
  constructor() {
    super("The stored Agent Intent identity changed while this step ran");
  }
}

export class AgentApp18AccessLostError extends AgentIntentError {
  override name = "AgentApp18AccessLostError" as const;
  readonly path: string;
  constructor(path: string) {
    super(
      `The agent's App-18 stream ${path} is no longer open with the agent in it: run the device steps again`,
    );
    this.path = path;
  }
}

export class App18StreamRotatedError extends AgentIntentError {
  override name = "App18StreamRotatedError" as const;
  constructor() {
    super("The App-18 stream was rotated since this step read it: start it again");
  }
}

export class App18IdentitySeedMismatchError extends AgentIntentError {
  override name = "App18IdentitySeedMismatchError" as const;
  constructor() {
    super("The device trustchain is not the Ledger Sync trustchain of this wallet");
  }
}

export class AgentRecoveryTrustchainMismatchError extends AgentIntentError {
  override name = "AgentRecoveryTrustchainMismatchError" as const;
  constructor() {
    super("The recovery request belongs to another trustchain than this wallet's");
  }
}

export class AgentNameTooLongError extends AgentIntentError {
  override name = "AgentNameTooLongError" as const;
  constructor() {
    super(
      "The agent's name takes more bytes than a Ledger device accepts: ask the agent for a shorter name",
    );
  }
}

/** A name the user confirmed for the agent, refused before any device step. */
export class AgentNameUnsupportedError extends AgentIntentError {
  override name = "AgentNameUnsupportedError" as const;
  constructor(readonly problem: AgentNameProblem) {
    super(`A Ledger device or Ledger Wallet can't keep this agent name (${problem})`);
  }
}

/** A description the user changed, refused before the profile is saved. */
export class AgentDescriptionUnsupportedError extends AgentIntentError {
  override name = "AgentDescriptionUnsupportedError" as const;
  constructor() {
    super(
      "The agent's description must be 1 to 280 characters, without control characters or malformed Unicode",
    );
  }
}

export class AgentStreamMismatchError extends AgentIntentError {
  override name = "AgentStreamMismatchError" as const;
  readonly path: string;
  constructor(path: string) {
    super(`The agent stream ${path} has unexpected members`);
    this.path = path;
  }
}

export class AgentStreamNotListedError extends AgentIntentError {
  override name = "AgentStreamNotListedError" as const;
  readonly path: string;
  constructor(path: string) {
    super(`The agent stream ${path} was created but the backend does not list it open`);
    this.path = path;
  }
}

export class AgentStreamStillOpenError extends AgentIntentError {
  override name = "AgentStreamStillOpenError" as const;
  readonly path: string;
  constructor(path: string) {
    super(`The agent stream ${path} is not listed as closed after the removal`);
    this.path = path;
  }
}

export class AgentLegacyAccessError extends AgentIntentError {
  override name = "AgentLegacyAccessError" as const;
  constructor() {
    super(
      "This agent still uses the shared App-18 stream of the web app, which the wallet cannot manage",
    );
  }
}

export class AgentEnrollmentCommittedError extends AgentIntentError {
  override name = "AgentEnrollmentCommittedError" as const;
  constructor() {
    super("The device may have added this agent already, so the request can no longer be rejected");
  }
}

export class AgentApp16AccessError extends AgentIntentError {
  override name = "AgentApp16AccessError" as const;
  constructor() {
    super(
      "Ledger Sync is off or unreadable in this wallet, so the agent's account access cannot be checked",
    );
  }
}

export class AgentAccountAccessIncompleteError extends AgentIntentError {
  override name = "AgentAccountAccessIncompleteError" as const;
  constructor() {
    super(
      "A Ledger Sync grant for this agent may be pending or committed: share account access again before delivery",
    );
  }
}

export class AgentEnvironmentMismatchError extends AgentIntentError {
  override name = "AgentEnvironmentMismatchError" as const;
  constructor() {
    super("The device steps run on another Agent Intent environment than the agent's link");
  }
}

export class AgentRelayError extends AgentIntentError {
  override name = "AgentRelayError" as const;
  constructor(cause: unknown) {
    super(`The agent's relay failed: ${cause instanceof Error ? cause.message : String(cause)}`, {
      cause,
    });
  }
}

export class AgentPublicKeyError extends AgentIntentError {
  override name = "AgentPublicKeyError" as const;
  constructor(cause: unknown) {
    super("The agent's public key is not a secp256k1 public key", { cause });
  }
}

export class AgentAccountAccessRemainsError extends AgentIntentError {
  override name = "AgentAccountAccessRemainsError" as const;
  constructor() {
    super("The agent still holds Ledger Sync access after the removal: remove it again");
  }
}

export class App16ContextError extends AgentIntentError {
  override name = "App16ContextError" as const;
}

export class AgentAccountAccessPossibleError extends AgentIntentError {
  override name = "AgentAccountAccessPossibleError" as const;
  constructor() {
    super(
      "The agent may already hold account access: share it again before completing, or remove the agent",
    );
  }
}

export class AgentEnrollmentRejectedError extends AgentIntentError {
  override name = "AgentEnrollmentRejectedError" as const;
  constructor() {
    super("A rejection of this request started, so the device steps cannot run");
  }
}

export class AgentDeviceStepExpiredError extends AgentIntentError {
  override name = "AgentDeviceStepExpiredError" as const;
  constructor(
    message = "The device step took too long, so nothing it signed is sent: start it again",
  ) {
    super(message);
  }
}

export class AgentRequestExpiredError extends AgentIntentError {
  override name = "AgentRequestExpiredError" as const;
  constructor() {
    super(
      "The agent's request has expired, or expires too soon for the completion to reach the agent: no device step starts, and nothing it signs is sent",
    );
  }
}

export class AgentCompletionStartedError extends AgentIntentError {
  override name = "AgentCompletionStartedError" as const;
  constructor() {
    super("The completion delivery started, so the device steps cannot change the agent's access");
  }
}

export class AgentDeviceStepsMissingError extends AgentIntentError {
  override name = "AgentDeviceStepsMissingError" as const;
  constructor() {
    super("The device steps must succeed before delivery");
  }
}

export class AgentDeviceStepsRunningError extends AgentIntentError {
  override name = "AgentDeviceStepsRunningError" as const;
  constructor() {
    super("The device steps must finish before delivery");
  }
}

export class AgentAccessPendingError extends AgentIntentError {
  override name = "AgentAccessPendingError" as const;
  constructor() {
    super("An access this agent may have been given is not listed yet: try again in a few minutes");
  }
}

export class AgentEnrollmentInProgressError extends AgentIntentError {
  override name = "AgentEnrollmentInProgressError" as const;
  constructor() {
    super(
      "Another enrollment or removal of this agent is running, or waits for an answer on the Ledger: finish it, then try again",
    );
  }
}

export class AgentEnrollmentClosedError extends AgentIntentError {
  override name = "AgentEnrollmentClosedError" as const;
  constructor() {
    super("This enrollment was closed: open the agent's request again");
  }
}
