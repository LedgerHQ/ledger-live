# @features/platform-agent-intent

> [!CAUTION]
> **Status: UNSTABLE**. New package, in active development.

Headless Agent Intent logic shared by Ledger Wallet Desktop and Mobile. It starts with the App-18
identity of this instance; enrollment, recovery and removal of agents come next, each with the ports
it needs. Each app implements the ports. The identity itself and its slice live in
`@domain/entity-agent-intent-identity`.

The Agent Intent flows also share its display logic and React Native UI:

- `@features/platform-agent-intent`: headless display logic: agent names and avatars, intent summaries and amounts.
- `@features/platform-agent-intent/native`: React Native components: agent avatar, agent page scroll view and the top bar that collapses with it, text lines that rise in under the avatar, agent source logo, intent row, loading and error states.
- `@features/platform-agent-intent/swap`: headless swap preparation and the swap provider table.
- `@features/platform-agent-intent/testing`: `renderWithProviders` for the flows' tests.

An agent is drawn with the agent mark of agent-intent-frontend, read from its profile's `iconRef`. An asset's ticker is guessed from its Ledger id and a token send counts as unavailable, until the asset catalog is wired in.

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

## Swap preparation

```ts
const { craftParameters } = await prepareSwap(operation, ports, signal);
```

It fetches a fresh quote and the provider's transaction through the host's `SwapPreparationPorts`, as agent-intent-frontend does. A transaction whose router or native value doesn't match the quote, or a swap that needs an approval first, throws `SwapBlockedError` with a `reason`.
