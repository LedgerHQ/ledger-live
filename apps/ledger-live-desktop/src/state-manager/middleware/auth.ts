import { AuthSDK } from "@ledgerhq/auth";
import {
  createKeyRingIdentityProvider,
  type KeyRingRuntime,
} from "@features/platform-key-ring/store";
import { createAuthMiddleware, withAuthTimeout, withChallengeTimeout } from "@shared/auth";
import { selectFeature } from "@shared/feature-flags";
import type { State } from "~/renderer/reducers";
import type { loadAppConfig } from "~/setup";

type KeycloakConfig = Pick<
  ReturnType<typeof loadAppConfig>["config"],
  "keycloakClientId" | "keycloakBaseUrl" | "keycloakRealm"
>;

export function createDesktopAuthMiddleware(
  { keycloakClientId, keycloakBaseUrl, keycloakRealm }: KeycloakConfig,
  keyRingRuntime: KeyRingRuntime,
) {
  return createAuthMiddleware<State>({
    isFeatureEnabled: (state): boolean => selectFeature(state, "lwdAuth").enabled ?? false,
    createAuthProvider: () =>
      new AuthSDK(
        { clientId: keycloakClientId, keycloakBaseUrl, keycloakRealm, disablePkce: true },
        {
          provider: withAuthTimeout(() => createKeyRingIdentityProvider(keyRingRuntime)),
          fetch: withChallengeTimeout((input, init) => globalThis.fetch(input, init)),
        },
      ),
  });
}
