import {
  agentIntentEnvironmentOfSession,
  selectAgentIntentAuthIdentity,
} from "@features/platform-agent-intent";
import { selectFeature } from "@shared/feature-flags";
import type { State } from "~/reducers/types";
import { appConfigSession } from "~/setup";

export function selectCanUseAgentIntentApi(state: State): boolean {
  const isIdentityRequired =
    selectFeature(state, "lwmAgentIntentAuth").enabled === true &&
    process.env.MSW_ENABLED !== "true";
  if (!isIdentityRequired) return true;
  const environment = agentIntentEnvironmentOfSession(appConfigSession);
  return selectAgentIntentAuthIdentity(state, environment) !== undefined;
}
