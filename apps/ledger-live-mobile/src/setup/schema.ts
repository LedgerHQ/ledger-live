import { defineConfigSchema } from "@shared/app-config";

export const appConfigSchema = defineConfigSchema(z => {
  // `z.httpUrl()` would reject the `localhost` backends of local and mocked runs.
  const url = z.url({ protocol: /^https?$/ });
  return {
    switches: {
      ledgerKeyRing: {
        trustchainApiBaseUrl: url,
        cloudSyncApiBaseUrl: url,
        keycloakBaseUrl: url,
      },
      agentIntent: {
        agentIntentBffUrl: url,
      },
    },
    fixed: {
      keycloakClientId: z.string().min(1),
      keycloakRealm: z.string().min(1),
      agentIntentKeycloakClientId: z.string().min(1),
      agentIntentKeycloakRealm: z.string().min(1),
    },
  };
});
