import { type AppConfigStorage, resolveAppConfig } from "@shared/app-config";
import { appConfigSchema } from "./schema";

/**
 * The default option of the build: its `CONFIG_PROFILE`, which the build script defines as staging
 * in development mode and prod otherwise, unless the `.env` file sets it. Any other value than
 * staging, or none, is prod.
 */
export const profileOf = (configProfile: string | undefined): "prod" | "staging" =>
  configProfile === "staging" ? "staging" : "prod";

export const loadAppConfig = (storage: AppConfigStorage, profile: "prod" | "staging") =>
  resolveAppConfig({
    schema: appConfigSchema,
    storage,
    default: profile,
    switches: {
      // WARNING: Keycloak and the Agent Intent App-18 identity read this switch. Ledger Sync still picks
      // its backend from its feature-flag parameter, so the two can disagree until LIVE-39065.
      ledgerKeyRing: {
        label: "Ledger Key Ring backends",
        options: {
          prod: {
            trustchainApiBaseUrl: "https://trustchain.api.live.ledger.com",
            cloudSyncApiBaseUrl: "https://cloud-sync.api.live.ledger.com",
            keycloakBaseUrl: "https://global.api.prd.ledger.com/keycloak",
          },
          staging: {
            trustchainApiBaseUrl: "https://trustchain-backend.api.ledger-test.com",
            cloudSyncApiBaseUrl: "https://cloud-sync-backend.api.ledger-test.com",
            keycloakBaseUrl: "https://global.api.stg.ledger-test.com/keycloak",
          },
        },
      },
      agentIntent: {
        label: "Agent Intent backend",
        options: {
          prod: { agentIntentBffUrl: "https://global.api.prd.ledger.com/agent-intent" },
          staging: { agentIntentBffUrl: "https://global.api.stg.ledger-test.com/agent-intent" },
        },
      },
    },
    fixed: {
      keycloakClientId: "ledger-keycloak",
      keycloakRealm: "ledger-bc-customers",
      agentIntentKeycloakClientId: "agentic-client",
      agentIntentKeycloakRealm: "agent-intent-customers",
    },
  });
