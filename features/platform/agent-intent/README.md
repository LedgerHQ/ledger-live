# @features/platform-agent-intent

> [!CAUTION]
> **Status: UNSTABLE**. New package, in active development.

Headless Agent Intent logic shared by Ledger Wallet Desktop and Mobile. It starts with the App-18
identity of this instance; enrollment, recovery and removal of agents come next, each with the ports
it needs. It holds no UI: each app implements the ports. The identity itself and its slice live in
`@domain/entity-agent-intent-identity`.

## App-18 identity

The app runs these steps one at a time, over a `TrustchainPort` (software operations of an App-18
SDK) and an `IdentityStorePort`:

1. `resolveApp18Identity`: either the stored identity is `ready`, or the app runs the device step
   with the credentials it returns. A stored identity it throws away is named in `discarded`: an
   unreadable record, another seed's identity, or a member removed from the trustchain (new
   credentials, as Ledger Sync does after an ejection).
2. The device step: `getOrCreateTrustchain` as a Device Intent on the app's device session, with
   the SDK `createApp18Sdk` builds.
3. `completeApp18Identity` with the device step's result. It clears the credentials when the device
   joined another seed's trustchain, so the next resolve starts over.

Pass the same `ledgerSyncRootId` to both functions when the app knows the Ledger Sync trustchain.
`createIdentityStore(host, environment)` is the `IdentityStorePort` of one environment over the
entity's slice.
