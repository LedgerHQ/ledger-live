# @domain/entity-agent-intent-identity

> [!CAUTION]
> **Status: UNSTABLE**. New package, in active development.

The Agent Intent identity of a Ledger Wallet instance: its App-18 member credentials and the
trustchain they belong to, one record per environment (production, staging). The flow that creates
and checks it lives in `@features/platform-agent-intent`.

## Persistence

The app:

1. mounts the default export (the reducer) under `AGENT_INTENT_IDENTITY_KEY`,
2. dispatches `importAgentIntentIdentity` with the value it read (a string, still encrypted, is
   ignored until a later import),
3. persists `selectPersistedAgentIntentIdentity` whenever an action changes it, from a copy of the
   slice reduced from the actions themselves rather than from the store state, which Redux
   DevTools can replace (jump, skip, commit, import). The hydration only mirrors the disk. Before a
   device step adds a key, the app writes the pending credentials to disk and stops the step when
   that write fails. The middleware answers `isPersistedAgentIntentIdentityRequest` with that copy,
   which `readPersistedAgentIntentIdentityState` and `readPersistedAgentIntentIdentity` return: the
   identity writes decide from it, so a state DevTools replaced cannot overwrite the stored
   identity.

Over a key-value storage, `readStoredAgentIntentIdentity` reads the value for step 2 and
`writeStoredAgentIntentIdentity` does step 3. The storage's `get` rejects a value it cannot read or
parse instead of returning undefined: the slice then stays unread, and no later write replaces the
stored value.

A record that fails the schema is flagged corrupt until cleared, and entries this version cannot read
are kept in the persisted value.

The identity holds the member private key and the application encryption key. Keep the persisted
value encrypted where the app can, and keep the slice and its actions out of debug tools:
`isAgentIntentIdentityAction`, `redactAgentIntentIdentityAction`,
`redactAgentIntentIdentityState` and, for a JSON dump of the storage, `redactAgentIntentIdentityJson`
help.
