import type { Middleware, UnknownAction } from "@reduxjs/toolkit";
import { AuthIdentityChangedError, AuthProviderMissingError, AuthRefusedError } from "./errors";
import { AuthProviderSchema, requestAuthProvider } from "./middleware.internals";
import type { AuthProvider } from "./types";

export interface AuthMiddlewareConfig<S> {
  /** Names this provider for a store that holds several; the default provider has no key. */
  key?: string;
  /**
   * Called when the store is created, and again on the first request after `identityOf` changes.
   */
  createAuthProvider(getState: () => S): AuthProvider;
  /**
   * Who the provider signs in as, read before every request: when it changes, the provider is
   * created again, so a token cached for one identity is never sent for another. With it, a
   * request is refused (`AuthRefusedError`) instead of sent without a token: while it returns
   * undefined, when the sign-in fails, and when the identity changes while it waits.
   */
  identityOf?(state: S): string | undefined;
  /** Read before every request: while it returns false, requests go out without a token. */
  isFeatureEnabled(state: S): boolean;
}

/** Holds one of the store's {@link AuthProvider}s, which {@link getAuthProvider} reads by key. */
export function createAuthMiddleware<S = unknown>({
  key,
  createAuthProvider,
  isFeatureEnabled,
  identityOf,
}: AuthMiddlewareConfig<S>): Middleware<object, S> {
  return ({ getState }) => {
    // A provider reads only the state of the identity it was created for: a sign-in still running
    // when the identity changes must not sign in as the next one and cache its token.
    const createProviderFor = (bound: string | undefined) =>
      createAuthProvider(() => {
        const state = getState();
        if (identityOf !== undefined && identityOf(state) !== bound) {
          throw new AuthIdentityChangedError();
        }
        return state;
      });
    let identity = identityOf?.(getState());
    let authProvider = createProviderFor(identity);
    const currentAuthProvider = () => {
      const nextIdentity = identityOf?.(getState());
      if (nextIdentity !== identity) {
        identity = nextIdentity;
        authProvider = createProviderFor(nextIdentity);
      }
      return authProvider;
    };
    // A token the old identity got must not be sent once the identity changed while it waited. The
    // request is refused, not retried as the new identity: it was built for the old one. With no
    // identity, or a sign-in that failed, it is refused too: without a token it would act as no one.
    const withCurrentIdentity: AuthProvider["withToken"] = async options => {
      const provider = currentAuthProvider();
      const signedIn = identity;
      if (signedIn === undefined) throw new AuthRefusedError();
      const identityChanged = () => identityOf?.(getState()) !== signedIn;
      const assertCurrent = () => {
        if (identityChanged()) throw new AuthIdentityChangedError();
      };
      const requestErrors = new Set<unknown>();
      try {
        return await provider.withToken({
          ...options,
          queryFn: async token => {
            assertCurrent();
            try {
              return await options.queryFn(token, assertCurrent);
            } catch (error) {
              requestErrors.add(error);
              throw error;
            }
          },
        });
      } catch (error) {
        if (error instanceof AuthRefusedError || requestErrors.has(error)) throw error;
        if (identityChanged()) throw new AuthIdentityChangedError({ cause: error });
        // The sign-in failed, the first one or the one after a 401.
        throw new AuthRefusedError("The sign-in failed", { cause: error });
      }
    };
    const featureGatedAuthProvider: AuthProvider = {
      withToken(options) {
        if (!isFeatureEnabled(getState())) return options.queryFn();
        if (identityOf === undefined) return authProvider.withToken(options);
        return withCurrentIdentity(options);
      },
    };
    return next => action =>
      requestAuthProvider.match(action) && action.payload === key
        ? featureGatedAuthProvider
        : next(action);
  };
}

/**
 * Returns the provider of the store's auth middleware with this key, or the default one without a
 * key. That middleware answers this dispatch with it instead of passing the action on.
 */
export function getAuthProvider(
  dispatch: (action: UnknownAction) => unknown,
  key?: string,
): AuthProvider {
  const answer = AuthProviderSchema.safeParse(dispatch(requestAuthProvider(key)));
  if (!answer.success) throw new AuthProviderMissingError(key);
  return answer.data;
}
