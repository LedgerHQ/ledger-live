import { formatAgentPublicKeyFingerprint } from "../internals/agentIntentSdk/fingerprint";

/** The short code the agent shows for its key, so the user can check it is the same agent. */
export function agentFingerprint(agentPublicKey: string): string {
  return formatAgentPublicKeyFingerprint(agentPublicKey);
}
