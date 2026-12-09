import { AuthTimeoutError } from "./errors";

/** wallet-cli's 10 s, applied here to each step: a healthy renewal or sign-in takes under a second. */
export const AUTH_TIMEOUT_MS = 10_000;

/** An `@ledgerhq/auth` identity provider, typed structurally so this package needs no SDK. */
export type IdentityProviderShape<AuthParams, RefreshParams, Token> = {
  readonly brokerId: string;
  authenticate(request: AuthParams): Promise<Token>;
  refresh?(request: RefreshParams): Promise<Token>;
};

/** Bounds the provider's sign-in and token renewal; past the limit the provider is created again. */
export function withAuthTimeout<AuthParams, RefreshParams, Token>(
  createProvider: () => IdentityProviderShape<AuthParams, RefreshParams, Token>,
  timeoutMs = AUTH_TIMEOUT_MS,
): IdentityProviderShape<AuthParams, RefreshParams, Token> {
  let provider = createProvider();
  const settle = (
    call: (current: IdentityProviderShape<AuthParams, RefreshParams, Token>) => Promise<Token>,
    step: "token renewal" | "sign-in",
  ) => {
    const current = provider;
    return settleWithin(call(current), step, timeoutMs, () => {
      if (provider === current) provider = createProvider();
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
  step: "token renewal" | "sign-in",
  timeoutMs: number,
  onTimeout: () => void,
): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      const error = new AuthTimeoutError(step, timeoutMs);
      // AuthSDK drops a renewal error and signs in again, so this is the only trace of it.
      console.warn(error.message);
      onTimeout();
      reject(error);
    }, timeoutMs);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

type Fetch = (input: string | URL | Request, init?: RequestInit) => Promise<Response>;

/**
 * Bounds the Keycloak challenge, which `AuthSDK` awaits before the provider's `authenticate`, so
 * `withAuthTimeout` cannot. The body is read inside the limit: a desktop fetch resolves at the
 * headers.
 */
export function withFetchTimeout(fetch: Fetch, timeoutMs = AUTH_TIMEOUT_MS): Fetch {
  return async (input, init) => {
    const controller = new AbortController();
    const callerSignal = init?.signal ?? (input instanceof Request ? input.signal : undefined);
    const abortWithCaller = () => controller.abort(callerSignal?.reason);
    if (callerSignal?.aborted) abortWithCaller();
    callerSignal?.addEventListener("abort", abortWithCaller, { once: true });
    const timer = setTimeout(() => {
      const error = new AuthTimeoutError("Keycloak challenge", timeoutMs);
      console.warn(error.message);
      controller.abort(error);
    }, timeoutMs);
    try {
      const response = await fetch(input, { ...init, signal: controller.signal });
      const body = await response.text();
      return new Response(body === "" ? null : body, {
        status: response.status,
        statusText: response.statusText,
        headers: response.headers,
      });
    } finally {
      clearTimeout(timer);
      callerSignal?.removeEventListener("abort", abortWithCaller);
    }
  };
}
