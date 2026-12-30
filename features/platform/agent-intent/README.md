# @features/platform-agent-intent

> [!CAUTION]
> **Status: UNSTABLE**. New package, in active development.

Headless Agent Intent logic shared by Ledger Wallet Desktop and Mobile: the App-18 identity of this
instance, and the enrollment, recovery and removal of agents. It holds no UI: each app implements
the ports. The identity itself and its slice live in `@domain/entity-agent-intent-identity`.

## App-18 identity

The app runs these steps one at a time, over a `TrustchainPort` (the App-18 SDK operations signed
with the member credentials, none needs the device) and an `IdentityStorePort`:

1. `resolveApp18Identity`: either the stored identity is `ready`, or it returns an `App18DeviceStep`
   with the credentials for the device step. A stored identity it throws away is named in
   `discarded`: an unreadable record, another seed's identity, or a member removed from the
   trustchain or whose App-18 stream is closed (new credentials, as Ledger Sync does after an
   ejection).
2. The device step: `getOrCreateTrustchain` as a Device Intent on the app's device session, with
   the SDK `createApp18Sdk` builds: application 18, member added with KEY_READER | KEY_CREATOR.
   Pass `onInitialResponse: app18SeedGuard(deviceStep)`: with a known Ledger Sync root, another
   seed is refused before the device creates a trustchain or adds the member, and the pending
   credentials stay for a retry with the right device.
3. `completeApp18Identity` with that `App18DeviceStep` and the device step's result. It clears the
   credentials when the device joined another seed's trustchain anyway, so the next resolve starts
   over.

What to know when wiring it:
- A resolve during the device step returns the same pending credentials and starts a second
  approval on the device. Pending credentials are reused, never replaced: the device may already
  have added them before the app stopped.
- Pass `ledgerSyncRootId` only when Ledger Sync runs on the same environment as the identity: the
  same seed has the same root in App-16 and App-18 only within one backend. The device step carries
  it to `completeApp18Identity`.
- `App18MemberPermissionsError` is final for these credentials: the SDK never adds a member twice,
  so a retry gets the same permissions. It means the device step did not use `createApp18Sdk`.

`createIdentityStore(host, environment)` is the `IdentityStorePort` of one environment over the
entity's slice. Writing the slice to disk is the app's job: the pending credentials must be on disk
before the device step adds them. `clear` takes the record the caller read and refuses with
`App18IdentityStaleError` when another one replaced it, and `saveComplete` refuses the same way
unless the store still holds those credentials. The store holds the member private key and
the application encryption key: keep them encrypted at rest where the app can, out of dumps and out
of Ledger Sync.

## Agents

An agent sends a signed link; the wallet adds it to its own App-18 stream and answers over an
encrypted relay. With the identity `ready`:

1. `validateAgentLink(search, environment)`, with the link's query parameters (a repeated one as
   an array): an enrollment (v2) or recovery (v3) link with a relay channel, a compressed agent key,
   a name a Ledger device takes (210 bytes in UTF-8 at most) and the wallet can show (no control
   characters or line breaks, and at least one letter, digit, punctuation mark or symbol that
   renders), and a description the BFF can store (no control characters but line breaks and tabs,
   no malformed Unicode), for this environment.
2. `createAgentEnrollment(dependencies, request)`, a new one refused once the request expired
   (`AgentRequestExpiredError`), then in order. One enrollment or removal runs
   per agent and `PossibleCommitStorePort` (one per app). An enrollment holds the agent until
   `close()`, which the app calls when the user leaves it, and the end of its calls still running
   (device steps, rejection, delivery, profile): the same open link returns it, and another link
   of the agent, the same one while the closed enrollment finishes, or a removal of the agent is
   refused (`AgentEnrollmentInProgressError`), so two never run at once. A closed enrollment
   starts no device step or device prompt, also within a step already running, sends no device
   write approved after `close()`, and makes no further
   rejection, profile call or delivery, also when one was already running
   (`AgentEnrollmentClosedError`):
   - `connect()` before any device work, so an unreachable agent stops the flow early;
   - `runDeviceSteps(session, { identity, environment, ledgerSync, app16, name })` in one Device Intent
     session, on the link's environment (`AgentEnvironmentMismatchError` otherwise): the agent's
     App-18 stream, then, for an enrollment the user shares accounts with, its Ledger Sync access:
     the latest Ledger Sync generation, open and holding the agent
     (`AgentAccountAccessIncompleteError` otherwise). A retry skips the steps already done. Before
     reusing an earlier App-18 result, and after the Ledger Sync step, the agent's App-18 stream
     must still be open with the agent in the current generation (`AgentApp18AccessLostError` or
     `App18StreamRotatedError` otherwise), and a retry adds the agent again. Without `ledgerSync`,
     an enrollment needs `app16` (the agents list's status) to be missing and no Ledger Sync grant
     started for the agent on this trustchain, by this request or another, also before a restart: a
     completion without access would hide access the agent may hold. The Ledger Sync context is
     checked before any device step. An agent the web app left in its shared App-18 stream is
     refused, with or without its own stream. `name` is the name the user confirmed (the link's
     when absent), checked by the link's own name rules (`agentNameProblem`,
     `AgentNameUnsupportedError`) before any device step: the device saves it as the agent's
     App-18 and App-16 member name, and the profile takes it too, while the signed link keeps its
     own name for the agent's channel. Within this enrollment, once a device step may have written
     a name, later runs keep it and `fixedName()` returns it, also after a failed run, so the app
     can lock the name; the result's `name` is the one the steps used. An agent App-18 or Ledger
     Sync already holds keeps its member name there, since it is not added again;
   - `saveProfile({ iconRef, description })`, once the device steps succeeded
     (`AgentDeviceStepsMissingError` before, `AgentDeviceStepsRunningError` while they run,
     `AgentEnrollmentRejectedError` after a rejection, `AgentDescriptionUnsupportedError` for a
     description the link's rules would refuse): creates the BFF profile, or updates
     it for a recovery (and creates it when it was deleted). A failed create updates the profile a
     lost response may have left. Its failure never undoes the device steps;
   - `deliver()`: the completion, with account access or without it. Without it, it waits for a
     Ledger Sync grant that may have committed, also before a restart, and needs the last `app16`
     to be missing. The first call that passes these checks fixes the completion and refuses any
     device step from then on; a retry resends it only when the agent did not acknowledge it.

   `connect()`, `deliver()` and `reject()` are refused once the request expired
   (`AgentRequestExpiredError`), and a relay failure, also from `close()`, comes as
   `AgentRelayError` with its cause; `close()` releases the agent all the same.

   `reject({ app18, app16 })` is refused while device steps run, once a device step of any link of
   the agent may have committed, and while either access is present or unknown, for a recovery too.
   Device steps are refused once a rejection started; overlapping rejections share one attempt. A
   recovery for another trustchain is refused before the request is marked. Overlapping deliveries
   share one. No device step or device prompt starts, and no write the user approves on the
   device is sent, within
   30 seconds of the expiry, the time the completion needs to reach the agent
   (`AgentRequestExpiredError`), nor more than `DEVICE_STEP_WINDOW_MS` after the step started
   (`AgentDeviceStepExpiredError`), whatever expiry the agent signed.
3. Removal: `removeAgentAccess` checks the App-18 side, takes the Ledger Sync access away, then
   closes the agent's App-18 streams; a stream that holds a member other than the agent and this
   wallet's is refused before anything changes, and so is a removal while an access the agent may
   have been given is not listed yet, also next to a listed stream: an App-18 record without a
   stream, or with one the listing lacks (`AgentAccessPendingError`), or while an enrollment or
   another removal of the agent runs (`AgentEnrollmentInProgressError`): a removal holds the agent
   until it forgot the records, or after a failure rewrote them. A record written before a device
   step must succeed, or the step does not start; its later rewrites and forgets are best effort,
   and a failing store never fails the step for them. A record refuses for
   `POSSIBLE_COMMIT_RETENTION_MS` after a lost response, and for a step that never settled (the app
   stopped) at most `DEVICE_STEP_WINDOW_MS` plus `POSSIBLE_COMMIT_RETENTION_MS` after the step
   started. Before anything changes, a removal records each stream it closes, so a retry refuses
   while the listing lacks one of them. Its closes may write for `DEVICE_STEP_WINDOW_MS` from then,
   or from the end of the Ledger Sync access removal (`AgentDeviceStepExpiredError` after it, before
   a prompt or once the user approved), and the records last `POSSIBLE_COMMIT_RETENTION_MS` past
   that, or past a later failure. Once the Ledger Sync access is removed, it forgets the agent's
   grant records on this trustchain, so a retry after a failed close is not refused for them. A
   removal completes once Ledger Sync, read again, no longer holds the agent
   (`AgentAccountAccessRemainsError`, or `AgentApp16AccessError` when it cannot be read), the App-18
   stream was not rotated meanwhile (`App18StreamRotatedError` otherwise, as for an enrollment's
   device write), the shared App-18 stream still lacks the agent and the listing shows each stream
   it closed as closed, and no other open stream of the agent (`AgentLegacyAccessError` or
   `AgentStreamStillOpenError` otherwise), and then forgets the agent's records on this trustchain.
   The profile is deleted on its own with `AgentProfilePort.delete`.

Concurrency. These flows stay correct across lost responses, lagging listings, `close()`, deadlines
and app restarts, and the records make a retry refuse what may not be listed yet. They do not
guarantee a result while another wallet changes the agent's access during a step: rotating App-18 or
Ledger Sync, or adding or removing the agent elsewhere. Where such a change would make a step report
a wrong result, the step checks the state again at its end, or before reusing an earlier result: the
stream it wrote or closed, no other open stream after a removal, the App-18 generation, the shared
stream, Ledger Sync membership. Anything else another wallet changes is reconciled by the agents
list and by running the removal again.

`agentRestoreOffer` says which access the agent screen can restore, `agentFingerprint` the code the
agent shows for its key (`AgentPublicKeyError` for a key that is not on secp256k1), and
`findSenderAccount` the wallet account an intent is sent from.

What the app provides:
- `AgentDeviceSession`: the App-18 SDK `createApp18Sdk` builds on the Device Intent session.
- `relayBaseUrl`: the origin of the Trustchain API of the link's environment; a path is dropped.
- Ports and relay that settle: a call that never does holds the agent until the app restarts, so
  each port bounds its own requests.
- `AgentProfilePort` over the BFF profile endpoints, `PossibleCommitStorePort` kept across app
  restarts, under the agent's lowercase key. One record per device step attempt: kept past the
  step's last allowed write while it may still write, then `POSSIBLE_COMMIT_RETENTION_MS` after it
  settled, with the stream an App-18 write created once the listing shows that exact path (never
  another open stream of the agent), and forgotten only by its own attempt when the device never
  signed anything, the user refused or the expiry stopped it. One record per stream a removal
  closes, shared by its retries: kept past the closes' last allowed write, then
  `POSSIBLE_COMMIT_RETENTION_MS`, or that long after the last failure, and forgotten only by
  `forgetAgent`. `App16MembershipPort` over the wallet's Ledger Sync, reading the current
  membership on each call.

The link validation, the relay, the stream paths, the member name and the fingerprint come from
`@ledgerhq/agent-intent-sdk`. The wallet caps the agent's name at 210 bytes, what a Ledger device
takes, where the SDK still allows 212.
