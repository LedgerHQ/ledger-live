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

export type AuthTimeoutStep = "token renewal" | "sign-in" | "Keycloak challenge";

export class AuthTimeoutError extends Error {
  override name = "AuthTimeoutError";

  constructor(step: AuthTimeoutStep, timeoutMs: number) {
    super(`The ${step} took longer than ${timeoutMs} ms`);
  }
}
