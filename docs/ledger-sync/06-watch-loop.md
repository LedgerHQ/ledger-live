# 6 · The watch loop

> How everything above runs continuously inside a Ledger Wallet instance. Code:
> [`features/platform/wallet-sync/src/createWalletSyncWatchLoop.ts`](../../features/platform/wallet-sync/src/createWalletSyncWatchLoop.ts) ·
> [`features/platform/wallet-sync/src/incrementalUpdates.ts`](../../features/platform/wallet-sync/src/incrementalUpdates.ts).

The watch loop is the lifecycle that ties [CloudSyncSDK](./04-cloud-sync-sdk.md) and the
[CloudSyncDataManager](./05-wallet-sync-data-manager.md) together so the app stays in sync
**automatically** — the user does nothing.

## Startup

```mermaid
flowchart TB
    s([Start Ledger Wallet]) --> q{Trustchain<br/>initialized?}
    q -->|No| e([END — nothing to sync])
    q -->|"Yes (Trustchain + MemberCredentials)"| w["start watch loop<br/><i>after initialTimeout</i>"]
    w --> loop[["unified watch loop<br/>(repeats every pollingInterval)"]]
```

The loop only starts when the [Ledger Sync feature flag](./07-app-integration.md#feature-flags--entry-points)
is enabled **and** a `trustchain` + `memberCredentials` exist.

> [!NOTE]
> Timing is configurable via `watchConfig`. Code defaults: `initialTimeout` 1 s,
> `pollingInterval` 10 s, `userIntentDebounce` 1 s. (The original diagram showed 5 s / 10 s.)

## The unified watch loop

One iteration, guarded by a `pending` flag so iterations never overlap:

```mermaid
flowchart TB
    start([loop tick]) --> pull["PULL — walletSyncSdk.pull()<br/><i>incoming data → saveNewUpdate</i>"]
    pull --> local["localIncrementalUpdate()<br/><i>resolve any pending local work</i>"]
    local --> diff["diffLocalToDistant(local, latestDistant)"]
    diff --> has{hasChanges?}
    has -->|No| done([up to date — nothing to push])
    has -->|Yes| push["PUSH — walletSyncSdk.push(diff.nextState)<br/><i>→ saveNewUpdate</i>"]
    push --> done2([done])
    pull -. error .-> err[[Error handlers]]
    local -. error .-> err
    push -. error .-> err
```

**Error handling**: in the legacy loop `createWalletSyncWatchLoop` (web-tools),
`TrustchainEjected` / `TrustchainOutdated` trigger `onTrustchainRefreshNeeded` (which
[restores or empties the trustchain](./02-trustchain-sdk.md#errors--automatic-recovery)); any
other error goes to `onError`.

### The shared watcher

`useWalletSyncWatcher` (desktop and mobile) runs `createKeyRingWatchLoop`. An error of a polling
cycle and an error of the notification stream take the same path, by category of
`classifyKeyRingError`:

| Category                                   | Outcome, for both origins                                        |
| ------------------------------------------ | ---------------------------------------------------------------- |
| `member-removed`, `outdated`               | `onRefreshNeeded`; no report, no reset                           |
| `not-allowed`                              | reported, then the loop stops and Ledger Sync resets             |
| `not-member`, `network`, any other error   | reported only                                                    |
| an error thrown by `onRefreshNeeded`       | reported: reset on `not-allowed` or `member-removed`, else none  |

The reset clears the key ring state and the saved document (`{ data: null, version: 0 }`). The
notification stream fails with an error of its token refresh (`not-allowed`, `outdated`,
`member-removed`, `network`) or with a WebSocket error, which has no category. A failure ends the
notifications; the polling goes on.

Guarantees:

- One cycle or one refresh runs at a time. While `onRefreshNeeded` runs, no cycle starts and a
  second refresh is skipped. A refresh that a notification asks for while a cycle runs starts
  when that cycle ends, so the cycle never merges or pushes beside it.
- A reset that follows a reported error stops the loop before it dispatches, even for an error
  raised before the loop handle exists. The stop aborts the signal of the call in flight, so its
  response and its incremental merge save nothing.
- A reset from elsewhere (a backup deletion, the refresh port) changes the session. The watcher
  stops the loop when it re-renders on it; from then on a pending pull or merge saves nothing.
- A loop that a new stream replaced saves nothing, reports nothing and no longer moves the
  pending indicator. Its visual timer is cleared when it stops.
- A stopped loop starts no refresh. A refresh still running at the stop reports nothing; what it
  does on success is up to the app port (each app's `useOnTrustchainRefreshNeeded` drops only the
  result of a replaced client).
- A `push` aborted in flight still uploads the document; only its save is dropped.

> [!TIP]
> A **user intent** (rename, manual refresh, …) calls `onUserRefreshIntent()`, which reschedules
> the next tick to `userIntentDebounce` (≈1 s) instead of waiting a full `pollingInterval` — so
> the change propagates almost immediately. An optional WebSocket
> ([listenNotifications](./04-cloud-sync-sdk.md#listennotifications-optional)) can trigger a tick
> the moment another instance pushes.

## `saveNewUpdate` — applying an incoming update

`CloudSyncSDK.pull()` hands each [UpdateEvent](./04-cloud-sync-sdk.md#the-updateevent) to the
`saveNewUpdate` callback built by `makeSaveNewUpdate`. This is the glue that runs the data
manager and then asks the integration to persist via its own `saveUpdate`:

```mermaid
flowchart TB
    ev{event.type} -->|new-data| nd["resolve = resolveIncrementalUpdate(local, latest, data)<br/><i>async · delegated to modules (accounts does full sync)</i>"]
    nd --> hc{hasChanges?}
    hc -->|No| done([DONE])
    hc -->|Yes| ap["newLocalState = applyUpdate(local, resolve.update)<br/><i>sync · delegated to modules</i>"]
    ap --> su["saveUpdate(newLocalState, data, version)"]
    su --> done
    ev -->|pushed-data| sp["saveUpdate(data, version)"]
    ev -->|deleted-data| sd["saveUpdate(null, 0)"]
```

> [!IMPORTANT]
> `saveUpdate` is provided by **each integration** — it's where the result lands in the app's
> store (Redux for Desktop/Mobile, local React state for the web-tools). See
> [app integration](./07-app-integration.md#the-saveupdate-callback).

## `localIncrementalUpdate` — draining pending local work

`localIncrementalUpdate` is a variant of `saveNewUpdate` with **no incoming data**: it passes the
`latest` distant state as *both* the current and incoming state to `resolveIncrementalUpdate`.
Modules that have nothing local to do return early; modules with pending work act.

```mermaid
flowchart TB
    start(["localIncrementalUpdate()"]) --> res["resolveIncrementalUpdate(local, latest, incoming = latest)<br/><i>accounts: retry zombie nonImportedAccounts · accountNames: do nothing</i>"]
    res --> hc{hasChanges?}
    hc -->|No| done([DONE])
    hc -->|Yes| ap["applyUpdate → newLocalState"]
    ap --> su["saveUpdate(newLocalState, data, version)"] --> done
```

> [!NOTE]
> This exists because the `accounts` module stores failed imports as
> [`nonImportedAccountInfos`](./05-wallet-sync-data-manager.md#the-accounts-module). Like a
> garbage collector, these "zombies" must be periodically retried even when no new distant data
> arrives — that's the job of `localIncrementalUpdate` on every tick.
