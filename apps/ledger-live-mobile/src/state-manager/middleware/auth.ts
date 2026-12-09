import { AuthSDK } from "@ledgerhq/auth";
import {
  createKeyRingIdentityProvider,
  type KeyRingRuntime,
} from "@features/platform-key-ring/store";
import { createAuthMiddleware, withAuthTimeout, withChallengeTimeout } from "@shared/auth";
import { selectFeature } from "@shared/feature-flags";
import { createPkcePairWithExpoCrypto } from "~/helpers/pkce";
import type { State } from "~/reducers/types";
import type { appConfig } from "~/setup";

type KeycloakConfig = Pick<
  typeof appConfig,
  "keycloakClientId" | "keycloakBaseUrl" | "keycloakRealm"
>;

export function createMobileAuthMiddleware(
  { keycloakClientId, keycloakBaseUrl, keycloakRealm }: KeycloakConfig,
  keyRingRuntime: KeyRingRuntime,
) {
  return createAuthMiddleware<State>({
    isFeatureEnabled: (state): boolean => selectFeature(state, "lwmAuth").enabled ?? false,
    createAuthProvider: () =>
      new AuthSDK(
        { clientId: keycloakClientId, keycloakBaseUrl, keycloakRealm, disablePkce: true },
        {
          provider: withAuthTimeout(() => createKeyRingIdentityProvider(keyRingRuntime)),
          fetch: withChallengeTimeout((input, init) => globalThis.fetch(input, init)),
          createPkcePair: createPkcePairWithExpoCrypto,
        },
      ),
  });
}
