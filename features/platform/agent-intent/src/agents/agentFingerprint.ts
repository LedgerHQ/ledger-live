import { AgentPublicKeyError } from "../errors";
import { formatAgentPublicKeyFingerprint } from "../internals/agentIntentSdk/fingerprint";

/**
 * The short code the agent shows for its key, so the user can check it is the same agent.
 * Throws `AgentPublicKeyError` for a key that is not a secp256k1 public key.
 */
export function agentFingerprint(publicKey: string | Uint8Array): string {
  try {
    return formatAgentPublicKeyFingerprint(publicKey);
  } catch (error) {
    throw new AgentPublicKeyError(error);
  }
}
