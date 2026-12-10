import type { Middleware, UnknownAction } from "@reduxjs/toolkit";
import { AuthIdentityChangedError, AuthProviderMissingError } from "./errors";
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
   * created again, so a token cached for one identity is never sent for another.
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
    let identity = identityOf?.(getState());
    let authProvider = createAuthProvider(getState);
    const currentAuthProvider = () => {
      const nextIdentity = identityOf?.(getState());
      if (nextIdentity !== identity) {
        identity = nextIdentity;
        authProvider = createAuthProvider(getState);
      }
      return authProvider;
    };
    // A token the old identity got must not be sent once the identity changed while it waited. The
    // request is refused, not retried as the new identity: it was built for the old one. A failed
    // sign-in is refused the same way, or the caller would send the request without a token.
    const withCurrentIdentity: AuthProvider["withToken"] = async options => {
      const provider = currentAuthProvider();
      const signedIn = identity;
      const identityChanged = () => identityOf?.(getState()) !== signedIn;
      try {
        return await provider.withToken({
          ...options,
          queryFn: token => {
            if (identityChanged()) throw new AuthIdentityChangedError();
            return options.queryFn(token);
          },
        });
      } catch (error) {
        if (error instanceof AuthIdentityChangedError || !identityChanged()) throw error;
        throw new AuthIdentityChangedError({ cause: error });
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
