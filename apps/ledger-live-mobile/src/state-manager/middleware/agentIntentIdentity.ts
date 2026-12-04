import { isAction, type Middleware } from "@reduxjs/toolkit";
import agentIntentIdentityReducer, {
  AGENT_INTENT_IDENTITY_KEY,
  agentIntentIdentityInitialState,
  isPersistedAgentIntentIdentityRequest,
  selectPersistedAgentIntentIdentity,
  type PersistedAgentIntentIdentity,
} from "@domain/entity-agent-intent-identity";

type IdentitySlice = typeof agentIntentIdentityInitialState;

const persistedOf = (slice: IdentitySlice) =>
  selectPersistedAgentIntentIdentity({ [AGENT_INTENT_IDENTITY_KEY]: slice });

/**
 * Stores the identity before the store applies an action that changes it, so a failed write throws
 * and the action is not applied. It reduces its own copy of the slice from the actions that pass
 * through: Redux DevTools replaces the store state outside the middleware (jump, skip, commit,
 * import), so that state cannot tell what the disk holds. The hydration only mirrors the disk.
 * Answers `readPersistedAgentIntentIdentityState` with that copy.
 */
export function createAgentIntentIdentityPersistence(
  save: (persisted: PersistedAgentIntentIdentity) => void,
): Middleware {
  let slice = agentIntentIdentityInitialState;
  return () => next => action => {
    if (isPersistedAgentIntentIdentityRequest(action)) return slice;
    if (!isAction(action)) return next(action);
    const nextSlice = agentIntentIdentityReducer(slice, action);
    if (nextSlice !== slice) {
      const before = persistedOf(slice);
      const after = persistedOf(nextSlice);
      if (before !== undefined && after !== undefined && after !== before) save(after);
      slice = nextSlice;
    }
    return next(action);
  };
}
