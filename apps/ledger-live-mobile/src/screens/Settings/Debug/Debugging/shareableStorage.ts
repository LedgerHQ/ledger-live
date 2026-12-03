import { redactAgentIntentIdentityState } from "@domain/entity-agent-intent-identity";

export function redactPrivateValues(storageJson: string): string {
  return JSON.stringify(redactAgentIntentIdentityState(JSON.parse(storageJson)));
}
