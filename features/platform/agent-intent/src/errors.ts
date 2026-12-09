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

export class App18IdentitySeedMismatchError extends AgentIntentError {
  override name = "App18IdentitySeedMismatchError" as const;
  constructor() {
    super("The device trustchain is not the Ledger Sync trustchain of this wallet");
  }
}
