import type { IdentityProvider } from "@ledgerhq/auth";
import type { KeyRingRuntime } from "../types";
import { runtimePartsOf } from "../internals/runtime";
import { createV1IdentityProvider } from "../internals/v1/identityProvider";

/**
 * The identity provider of `@ledgerhq/auth`: signs the Keycloak challenge with this instance's
 * member key and attests the key tree it belongs to. Both come from the store of `runtime` in one
 * read at each authentication, so it needs only the runtime of that store's thunk `extraArgument`.
 *
 * @example
 * ```ts
 * new AuthSDK(
 *   { clientId: keycloakClientId, keycloakBaseUrl, keycloakRealm, disablePkce: true },
 *   { provider: withAuthTimeout(() => createKeyRingIdentityProvider(keyRingRuntime)) },
 * );
 * ```
 */
export function createKeyRingIdentityProvider(runtime: KeyRingRuntime): IdentityProvider {
  return createV1IdentityProvider(runtimePartsOf(runtime).readIdentity);
}
