export class AuthProviderMissingError extends Error {
  override name = "AuthProviderMissingError";

  constructor(key?: string) {
    super(
      key === undefined
        ? "The store has no auth middleware: add createAuthMiddleware"
        : `The store has no auth middleware for "${key}": add createAuthMiddleware with this key`,
    );
  }
}

/** A request the auth middleware refuses to send: without a token it would act as no one. */
export class AuthRefusedError extends Error {
  override name = "AuthRefusedError";

  constructor(message = "No identity could sign this request in", options?: ErrorOptions) {
    super(message, options);
  }
}

export class AuthIdentityChangedError extends AuthRefusedError {
  override name = "AuthIdentityChangedError";

  constructor(options?: ErrorOptions) {
    super("The identity changed while the request waited for its token", options);
  }
}
