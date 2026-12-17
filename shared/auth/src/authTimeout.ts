import { AuthTimeoutError, type AuthTimeoutStep } from "./errors";

/** A healthy renewal or sign-in takes under a second. */
export const AUTH_TIMEOUT_MS = 10_000;

/** An `@ledgerhq/auth` identity provider, typed structurally so this package needs no SDK. */
export type IdentityProviderShape<AuthParams, RefreshParams, Token> = {
  readonly brokerId: string;
  authenticate(request: AuthParams): Promise<Token>;
  refresh?(request: RefreshParams): Promise<Token>;
};

export function withAuthTimeout<AuthParams, RefreshParams, Token>(
  createProvider: () => IdentityProviderShape<AuthParams, RefreshParams, Token>,
): IdentityProviderShape<AuthParams, RefreshParams, Token> {
  let provider = createProvider();
  const settle = (
    call: (current: IdentityProviderShape<AuthParams, RefreshParams, Token>) => Promise<Token>,
    step: AuthTimeoutStep,
  ) => {
    const current = provider;
    return settleWithin(call(current), step, () => {
      if (provider !== current) return;
      try {
        provider = createProvider();
      } catch (error) {
        console.warn(
          "Could not create the identity provider again, keeping the timed-out one",
          error,
        );
      }
    });
  };
  return {
    brokerId: provider.brokerId,
    authenticate: request => settle(current => current.authenticate(request), "sign-in"),
    ...(provider.refresh && {
      refresh: (request: RefreshParams) =>
        settle(
          current =>
            current.refresh?.(request) ?? Promise.reject(new Error("The provider has no renewal")),
          "token renewal",
        ),
    }),
  };
}

function settleWithin<T>(
  promise: Promise<T>,
  step: AuthTimeoutStep,
  onTimeout: () => void,
): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      const error = new AuthTimeoutError(step, AUTH_TIMEOUT_MS);
      // AuthSDK drops a renewal error and signs in again, so this is the only trace of it.
      if (step === "token renewal") console.warn(error.message);
      reject(error);
      onTimeout();
    }, AUTH_TIMEOUT_MS);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

type Fetch = (input: string | URL | Request, init?: RequestInit) => Promise<Response>;

/** Reads the body inside the limit too: a fetch can resolve at the headers. */
export function withChallengeTimeout(fetch: Fetch): Fetch {
  return async (input, init) => {
    const controller = new AbortController();
    const callerSignal = init?.signal ?? (input instanceof Request ? input.signal : undefined);
    const abortWithCaller = () => controller.abort(callerSignal?.reason);
    if (callerSignal?.aborted) abortWithCaller();
    callerSignal?.addEventListener("abort", abortWithCaller, { once: true });
    let timeoutError: AuthTimeoutError | undefined;
    const timer = setTimeout(() => {
      timeoutError = new AuthTimeoutError("Keycloak challenge", AUTH_TIMEOUT_MS);
      controller.abort(timeoutError);
    }, AUTH_TIMEOUT_MS);
    try {
      const response = await fetch(input, { ...init, signal: controller.signal });
      const body = await response.text();
      return new Response(body === "" ? null : body, {
        status: response.status,
        statusText: response.statusText,
        headers: response.headers,
      });
    } catch (error) {
      // React Native's fetch drops the abort reason: https://github.com/JakeChampion/fetch/blob/v3.6.20/fetch.js#L571-L573
      throw timeoutError ?? error;
    } finally {
      clearTimeout(timer);
      callerSignal?.removeEventListener("abort", abortWithCaller);
    }
  };
}
