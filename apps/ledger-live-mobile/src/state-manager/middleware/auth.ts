import { AuthSDK } from "@ledgerhq/auth";
import { LkrpIdentityProvider } from "@ledgerhq/ledger-key-ring-protocol";
import type { TrustchainStore } from "@ledgerhq/ledger-key-ring-protocol/store";
import type { AgentIntentEnvironment } from "@domain/entity-agent-intent-identity";
import {
  agentIntentAuthIdentityKey,
  selectAgentIntentAuthIdentity,
} from "@features/platform-agent-intent";
import { AGENT_INTENT_AUTH_PROVIDER_KEY } from "@shared/api-services";
import { createAuthMiddleware } from "@shared/auth";
import { selectFeature } from "@shared/feature-flags";
import { createPkcePairWithExpoCrypto } from "~/helpers/pkce";
import type { State } from "~/reducers/types";
import type { appConfig } from "~/setup";

type KeycloakConfig = Pick<
  typeof appConfig,
  "keycloakClientId" | "keycloakBaseUrl" | "keycloakRealm"
>;

export function createMobileAuthMiddleware({
  keycloakClientId,
  keycloakBaseUrl,
  keycloakRealm,
}: KeycloakConfig) {
  return createAuthMiddleware<State>({
    isFeatureEnabled: (state): boolean => selectFeature(state, "lwmAuth").enabled ?? false,
    createAuthProvider: getState =>
      new AuthSDK(
        { clientId: keycloakClientId, keycloakBaseUrl, keycloakRealm, disablePkce: true },
        {
          provider: new LkrpIdentityProvider((): TrustchainStore => getState().trustchain),
          createPkcePair: createPkcePairWithExpoCrypto,
        },
      ),
  });
}

type AgentIntentKeycloakConfig = Pick<
  typeof appConfig,
  "keycloakBaseUrl" | "agentIntentKeycloakClientId" | "agentIntentKeycloakRealm"
>;

/** The provider of the Agent Intent BFF: Keycloak signs in the App-18 identity of `environment`. */
export function createMobileAgentIntentAuthMiddleware(
  {
    keycloakBaseUrl,
    agentIntentKeycloakClientId,
    agentIntentKeycloakRealm,
  }: AgentIntentKeycloakConfig,
  environment: AgentIntentEnvironment,
) {
  return createAuthMiddleware<State>({
    key: AGENT_INTENT_AUTH_PROVIDER_KEY,
    identityOf: state => agentIntentAuthIdentityKey(state, environment),
    isFeatureEnabled: (state): boolean =>
      selectFeature(state, "lwmAgentIntentAuth").enabled ?? false,
    createAuthProvider: getState =>
      new AuthSDK(
        {
          clientId: agentIntentKeycloakClientId,
          keycloakBaseUrl,
          keycloakRealm: agentIntentKeycloakRealm,
          disablePkce: true,
        },
        {
          provider: new LkrpIdentityProvider(() =>
            selectAgentIntentAuthIdentity(getState(), environment),
          ),
          createPkcePair: createPkcePairWithExpoCrypto,
        },
      ),
  });
}
