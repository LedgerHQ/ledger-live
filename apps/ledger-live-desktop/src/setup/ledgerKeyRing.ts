import { agentIntentEnvironmentOfSession } from "@features/platform-agent-intent";
import { appConfigSessionSelector } from "@shared/app-config";
import { appConfigSchema } from "./schema";

type AppConfigRootState = Parameters<typeof appConfigSessionSelector>[0];

/** The Ledger Key Ring backends of this session, or null before the app config middleware set it. */
export function ledgerKeyRingSessionSelector(state: AppConfigRootState) {
  const session = appConfigSessionSelector(state);
  if (session === null) return null;
  return {
    agentIntentEnvironment: agentIntentEnvironmentOfSession(session),
    trustchainApiBaseUrl: appConfigSchema.values.shape.trustchainApiBaseUrl.parse(
      session.values.trustchainApiBaseUrl,
    ),
  };
}
