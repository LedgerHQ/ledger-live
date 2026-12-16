import { AgentEnrollmentInProgressError } from "../errors";
import type { PossibleCommitStorePort } from "../ports/agents";

// One operation per agent and commit store, an enrollment or a removal: each decides from records
// and listings the other one may change meanwhile.
const operations = new WeakMap<PossibleCommitStorePort, Map<string, object>>();

function operationsOf(store: PossibleCommitStorePort): Map<string, object> {
  let held = operations.get(store);
  if (held === undefined) {
    held = new Map();
    operations.set(store, held);
  }
  return held;
}

/** The operation that holds the agent (lowercase key) in this store, if any. */
export function agentOperation(
  store: PossibleCommitStorePort,
  agentKey: string,
): object | undefined {
  return operationsOf(store).get(agentKey);
}

/**
 * Holds the agent (lowercase key) for `operation`, or refuses while another operation holds it
 * (`AgentEnrollmentInProgressError`). Returns the release, which frees only this operation's hold.
 */
export function holdAgent(
  store: PossibleCommitStorePort,
  agentKey: string,
  operation: object,
): () => void {
  const held = operationsOf(store);
  if (held.has(agentKey)) throw new AgentEnrollmentInProgressError();
  held.set(agentKey, operation);
  return () => {
    if (held.get(agentKey) === operation) held.delete(agentKey);
  };
}
