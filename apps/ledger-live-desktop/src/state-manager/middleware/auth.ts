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
import type { State } from "~/renderer/reducers";
import type { loadAppConfig } from "~/setup";

type KeycloakConfig = Pick<
  ReturnType<typeof loadAppConfig>["config"],
  "keycloakClientId" | "keycloakBaseUrl" | "keycloakRealm"
>;

export function createDesktopAuthMiddleware({
  keycloakClientId,
  keycloakBaseUrl,
  keycloakRealm,
}: KeycloakConfig) {
  return createAuthMiddleware<State>({
    isFeatureEnabled: (state): boolean => selectFeature(state, "lwdAuth").enabled ?? false,
    createAuthProvider: getState =>
      new AuthSDK(
        { clientId: keycloakClientId, keycloakBaseUrl, keycloakRealm, disablePkce: true },
        { provider: new LkrpIdentityProvider((): TrustchainStore => getState().trustchain) },
      ),
  });
}

type AgentIntentKeycloakConfig = Pick<
  ReturnType<typeof loadAppConfig>["config"],
  "keycloakBaseUrl" | "agentIntentKeycloakClientId" | "agentIntentKeycloakRealm"
>;

/** The provider of the Agent Intent BFF: Keycloak signs in the App-18 identity of `environment`. */
export function createDesktopAgentIntentAuthMiddleware(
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
      selectFeature(state, "lwdAgentIntentAuth").enabled ?? false,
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
        },
      ),
  });
}
