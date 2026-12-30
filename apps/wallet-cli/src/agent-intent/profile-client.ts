import { createAgentIntentClient, type AgentIntentClient } from "@ledgerhq/agent-intent-sdk";
import type { EnrolledAgentIntentProfile } from "./enrolled-profile";
import { loadProfileIdentity } from "./profile-identity";
import { errMessage } from "../shared/error-message";
import { keycloakOverride } from "./relay";
import { SignInRequestError } from "./service-errors";
import { trackRequests } from "./tracked-requests";

export async function createProfileClient(
  profile: EnrolledAgentIntentProfile,
): Promise<AgentIntentClient> {
  const requests = trackRequests();
  const signInFetch = (...request: Parameters<typeof fetch>) =>
    requests.fetch(...request).catch((error: unknown) => {
      throw new SignInRequestError(errMessage(error), { cause: error });
    });
  const client = createAgentIntentClient({
    bffBaseUrl: profile.bffBaseUrl,
    identity: await loadProfileIdentity(profile),
    trustchainId: profile.trustchainId,
    environment: profile.environment,
    ...keycloakOverride(profile.environment, profile.keycloakBaseUrl),
    fetch: requests.fetch,
    authFetch: signInFetch as typeof fetch,
  });
  const namingFailedHost = <T>(result: Promise<T>): Promise<T> =>
    result.catch((error: unknown) => {
      throw requests.withHostOfFailure(error);
    });
  return {
    ...client,
    createSendIntent: intent => namingFailedHost(client.createSendIntent(intent)),
    createSwapIntent: intent => namingFailedHost(client.createSwapIntent(intent)),
    listIntents: query => namingFailedHost(client.listIntents(query)),
    getIntent: intentId => namingFailedHost(client.getIntent(intentId)),
    cancelIntent: intentId => namingFailedHost(client.cancelIntent(intentId)),
  };
}
