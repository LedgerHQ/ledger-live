# @features/platform-agent-intent

> [!CAUTION]
> **Status: UNSTABLE**. New package, in active development.

Headless Agent Intent logic shared by Ledger Wallet Desktop and Mobile: the App-18 identity of this
instance, and the enrollment, recovery and removal of agents. Each app implements the ports. The
identity itself and its slice live in `@domain/entity-agent-intent-identity`.

The Agent Intent flows also share its display logic and React Native UI:

- `@features/platform-agent-intent`: headless display logic: agent names and avatars, intent summaries and amounts.
- `@features/platform-agent-intent/native`: React Native components: agent avatar, agent source logo, intent row, loading and error states.
- `@features/platform-agent-intent/swap`: headless swap preparation and the swap provider table.
- `@features/platform-agent-intent/testing`: `renderWithProviders` for the flows' tests.

An agent is drawn with the agent mark of agent-intent-frontend, read from its profile's `iconRef`. An asset's ticker is guessed from its Ledger id and a token send counts as unavailable, until the asset catalog is wired in.

## App-18 identity

`createApp18IdentityRunner(onState)` runs it one run at a time and reports `idle`, `resolving`,
`device-step`, `completing`, `ready` or `failed`. Each run gets from the app:
- `dependencies`: the `IdentityStorePort` of the environment (`createIdentityStore` with
  `agentIntentEnvironmentOfSession` of the app config session), a `TrustchainPort` (the App-18 SDK
  operations signed with the member credentials, none needs the device) and
  `persist(memberCredentials)`, which writes to disk what the app's persistence middleware holds
  (`readPersistedAgentIntentIdentity`) and refuses when that does not hold these pending
  credentials (`persistedHoldingPending`);
- `ledgerSyncRootId` from `ledgerSyncRootIdFor`: set only when Ledger Sync runs on the same
  trustchain backend;
- `createDeviceStep`: what the app mounts for the device step, `getOrCreateTrustchain` as a Device
  Intent with the Ledger Sync app at `AGENT_LEDGER_SYNC_MIN_VERSION` or later. It reports every
  result with `deliver`, also one that comes after the run stopped, and a failure with `fail`.

A new run or a cancel ends the device step in progress. A result the device delivers afterwards, or
after a failure, is still stored unless a run already stored its identity, and the next run starts
once the previous one stopped writing to the store. `cancelDeviceStep(step)` is the
executor's close: it cancels only that step, and only while it is still in progress, so a
replaced executor's close leaves a newer run alone. `sharedApp18IdentityRunner(store)` keeps one
runner per store, shared by every screen that mounts the step; the last screen's unsubscribe
cancels its run. The app mounts the device step once, in a host that only `watch`es the runner, so
two screens never open two dialogs for one step. Pass
`app18ResultOrder` as the device step's result order: it passes every result on, and the runner
keeps the newest identity that reached the store.

Underneath, `ensureApp18Identity` chains the steps over a `TrustchainPort` and an
`IdentityStorePort`:

1. `resolveApp18Identity`: either the stored identity is `ready`, or it returns an `App18DeviceStep`
   with the credentials for the device step. A stored identity it throws away is named in
   `discarded`: an unreadable record, another seed's identity, a member removed from the
   trustchain or whose App-18 stream is closed (new credentials, as Ledger Sync does after an
   ejection), or any stored record with `replaceStored`, for a user who connects another Ledger.
2. `persist(memberCredentials)`, so the pending credentials are on disk before the device adds
   them; a failure or a refusal stops the run.
3. The device step: `getOrCreateTrustchain` as a Device Intent on the app's device session, with
   the SDK `createApp18Sdk` builds: application 18, member added with KEY_READER | KEY_CREATOR.
   Pass `onInitialResponse: app18SeedGuard(deviceStep)`: with a known Ledger Sync root, another
   seed is refused before the device creates a trustchain or adds the member, and the pending
   credentials stay for a retry with the right device.
4. `completeApp18Identity` with that `App18DeviceStep` and the device step's result. It clears the
   credentials when the device joined another seed's trustchain anyway, so the next resolve starts
   over.

What to know when wiring it:
- A resolve during the device step returns the same pending credentials and starts a second
  approval on the device. Pending credentials are reused, not replaced: the device may already
  have added them before the app stopped. On a resolve, only `replaceStored` clears them: the next
  Ledger may hold another seed, which gets its own identity.
- `replaceStored` clears the stored identity before the device step, so a user who then cancels
  connects a Ledger again to list agents. With `ledgerSyncRootId`, another seed than the Ledger
  Sync one is still refused.
- Pass `ledgerSyncRootId` only when Ledger Sync runs on the same trustchain backend as the identity
  (`ledgerSyncRootIdFor`): the same seed has the same root in App-16 and App-18 only within one
  backend. The device step carries it to `completeApp18Identity`.
- `App18MemberPermissionsError` is final for these credentials: the SDK never adds a member twice,
  so a retry gets the same permissions. It means the device step did not use `createApp18Sdk`.

`createIdentityStore(host, environment)` is the `IdentityStorePort` of one environment over the
entity's slice. The host's `getState` reads the slice the persistence middleware stores
(`readPersistedAgentIntentIdentityState`), not the store state Redux DevTools can replace, so no
write is decided from a replaced state. Writing the slice to disk is the app's job: the pending
credentials must be on disk before the device step adds them. `clear` takes the record the caller
read and refuses with `App18IdentityStaleError` when another one replaced it, and `saveComplete`
refuses the same way unless the store still holds those credentials. The store holds the member
private key and the application encryption key: keep them encrypted at rest where the app can, out
of dumps and out of Ledger Sync.

`selectAgentIntentAuthIdentity(state, environment)` is the identity the agent-intent auth provider
signs in with: undefined until the device step completed. Pass `agentIntentAuthIdentityKey` as the
auth middleware's `identityOf`, so a token is never reused once that identity changes.

## Agents

An agent sends a signed link; the wallet adds it to its own App-18 stream and answers over an
encrypted relay. With the identity `ready`:

1. `validateAgentLink(search, environment)`: an enrollment (v2) or recovery (v3) link with a relay
   channel, a compressed agent key and a name a Ledger device takes (210 bytes in UTF-8 at most),
   for this environment.
2. `createAgentEnrollment(dependencies, request)`, then in order. One enrollment or removal runs
   per agent and `PossibleCommitStorePort` (one per app). An enrollment holds the agent until
   `close()`, which the app calls when the user leaves it, and the end of its calls still running
   (device steps, rejection, delivery, profile): the same open link returns it, and another link
   of the agent, the same one while the closed enrollment finishes, or a removal of the agent is
   refused (`AgentEnrollmentInProgressError`), so two never run at once. A closed enrollment
   starts no device step, sends no device write approved after `close()`, and makes no further
   rejection, profile call or delivery, also when one was already running
   (`AgentEnrollmentClosedError`):
   - `connect()` before any device work, so an unreachable agent stops the flow early;
   - `runDeviceSteps(session, { identity, environment, ledgerSync, app16 })` in one Device Intent
     session: the agent's App-18 stream, then, for an enrollment the user shares accounts with, its
     Ledger Sync access. A retry skips the steps already done. Without `ledgerSync`, an enrollment
     needs `app16` (the agents list's status) to be missing and no Ledger Sync grant started for
     the agent on this trustchain, by this request or another, also before a restart: a completion
     without access would hide access the agent may hold. The Ledger Sync context is checked
     before any device step. An agent the web app left in its shared App-18 stream is refused,
     with or without its own stream;
   - `saveProfile({ iconRef })`: creates the BFF profile, or updates it for a recovery (and creates
     it when it was deleted). Its failure never undoes the device steps;
   - `deliver()`: the completion, with account access or without it. Without it, it waits for a
     Ledger Sync grant that may have committed, also before a restart, and needs the last `app16`
     to be missing. Its first call fixes the completion and refuses any device step from then on;
     a retry resends it only when the agent did not acknowledge it.

   `reject({ app18, app16 })` is refused while device steps run, once a device step of any link of
   the agent may have committed, and while either access is present or unknown, for a recovery too.
   Device steps are refused once a rejection started; overlapping rejections share one attempt. A
   recovery for another trustchain is refused before the request is marked. Overlapping deliveries
   share one. No device step starts, and no write the user approves on the device is sent, within
   30 seconds of the expiry, the time the completion needs to reach the agent, nor more than
   `DEVICE_STEP_WINDOW_MS` after the step started (`AgentDeviceStepExpiredError`), whatever expiry
   the agent signed.
3. Removal: `removeAgentAccess` checks the App-18 side, takes the Ledger Sync access away, then
   closes the agent's App-18 streams; a stream that holds a member other than the agent and this
   wallet's is refused before anything changes, and so is a removal while an access the agent may
   have been given is not listed yet, also next to a listed stream: an App-18 record without a
   stream, or with one the listing lacks (`AgentAccessPendingError`), or while an enrollment or
   another removal of the agent runs (`AgentEnrollmentInProgressError`): a removal holds the agent
   until it forgot the records. A record refuses for `POSSIBLE_COMMIT_RETENTION_MS` after a lost
   response, and for a step that never settled (the app stopped) at most `DEVICE_STEP_WINDOW_MS`
   plus `POSSIBLE_COMMIT_RETENTION_MS` after the step started. A completed removal forgets the
   agent's records on this trustchain. The profile is deleted on its own with
   `AgentProfilePort.delete`.

`agentRestoreOffer` says which access the agent screen can restore, `agentFingerprint` the code the
agent shows for its key, and `findSenderAccount` the wallet account an intent is sent from.

What the app provides:
- `AgentDeviceSession`: the App-18 SDK `createApp18Sdk` builds on the Device Intent session, with
  the Ledger Sync app at `AGENT_LEDGER_SYNC_MIN_VERSION` or later
  (`buildEnsureAppReadyInput({ minVersion })`).
- `relayBaseUrl`: the Trustchain API of the link's environment.
- `AgentProfilePort` over the BFF profile endpoints, `PossibleCommitStorePort` kept across app
  restarts with one record per device step attempt, under the agent's lowercase key: kept past
  the step's last allowed write while it may still write, then `POSSIBLE_COMMIT_RETENTION_MS` after
  it settled, with the agent's stream once an App-18 write is known done, and forgotten only by its
  own attempt when the device never signed anything, the user refused or the expiry stopped it.
  `App16MembershipPort` over the wallet's Ledger Sync.

The link validation, the relay, the stream paths, the member name and the fingerprint are a
temporary copy of `@ledgerhq/agent-intent-sdk` in `src/internals/agentIntentSdk`, until the wallet
depends on the SDK.

## Swap preparation

```ts
const { craftParameters } = await prepareSwap(operation, ports, signal);
```

It fetches a fresh quote and the provider's transaction through the host's `SwapPreparationPorts`, as agent-intent-frontend does. A transaction whose router or native value doesn't match the quote, or a swap that needs an approval first, throws `SwapBlockedError` with a `reason`.
