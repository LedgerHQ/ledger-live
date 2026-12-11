# 5 · CloudSyncDataManager

> Layer 4 of the [Ledger Sync stack](./README.md). Code:
> [`shared/cloud-sync-module`](../../shared/cloud-sync-module) (aggregation core) · entity modules in [`domain/entity/`](../../domain/entity/) · accounts module in [`domain/entity/account/src/cloud-sync`](../../domain/entity/account/src/cloud-sync).

`CloudSyncDataManager` is where Ledger Wallet's world (rich `Account` objects, names, …) meets
the wallet-sync data model (minimal descriptors stored in Cloud Sync). It owns all the
**reconciliation** between local and distant state.

## Four concepts

| Concept | Role | 💡 In short |
|---|---|---|
| **LocalState** | All the data the client holds locally. | the **INPUT** of reconciliation |
| **DistantState** | The subset stored in Cloud Sync (enough to restore LocalState). | the **OUTPUT** of reconciliation |
| **Update** | A payload describing the mutation to apply to LocalState. | a **MUTATION** on LocalState |
| **Schema** | A Zod type validating what we store in Cloud Sync. | a **Zod description** of DistantState |

The whole system is captured by one equation — *new local state = old local state, plus the
distant transition*:

```
stateB = stateA + (distA → distB)
```

## The interface

```ts
interface CloudSyncDataManager<LocalState, Update, Schema extends ZodType,
                                 DistantState = z.infer<Schema>> {
  schema: Schema;
  diffLocalToDistant: (local: LocalState, latest: DistantState | null) => DistantDiff<DistantState>;
  resolveIncrementalUpdate: (ctx, local: LocalState, latest: DistantState | null,
                             incoming: DistantState | null) => Promise<UpdateDiff<Update>>;
  applyUpdate: (local: LocalState, update: Update) => LocalState;
}
```

- **`diffLocalToDistant`** — *synchronous*. Did the local state diverge from the last known
  distant state? Returns `{ hasChanges, nextState }` — what we should **push**.
- **`resolveIncrementalUpdate`** — *asynchronous*. Given a distant transition `latest → incoming`,
  what `Update` should we apply locally? May fetch from the blockchain (e.g. full account sync).
- **`applyUpdate`** — *synchronous*. `stateA + Update → stateB`. Agnostic to how the integration
  stores the state.

In pseudo-code, push decision and pull resolution are:

```
distB ?= diffLocalToDistant(stateB, distA)               // what to push

resolution = await resolveIncrementalUpdate(ctx, stateA, distA, distB)
if (resolution.hasChanges) stateB = applyUpdate(stateA, resolution.update)
```

## A modular architecture

To make new synced features cheap to add, the manager is **composed of feature modules**, each
implementing the interface for its own slice of the data. An `createAggregator` builds one root
manager that dispatches every field to its module and re-aggregates the results — all types are
inferred automatically.

```mermaid
flowchart TB
    root["root CloudSyncDataManager<br/>(createAggregator)"]
    root --> accounts["<b>accounts</b><br/>AccountEntry[] ⇄ descriptor strings"]
    root --> accountNames["<b>accountNames</b><br/>id → name"]
    root --> recent["<b>recentAddresses</b>"]
```

Current modules (composed via `createAggregator` in apps):

```ts
const modules = { accounts, accountNames, recentAddresses };
const root = createAggregator(modules);
// DistantState = { accounts?, accountNames?, recentAddresses? }   (each field optional)
```

| Module | Package |
|---|---|
| `accounts` | [`domain/entity/account`](../../domain/entity/account/src/cloud-sync) (`@domain/entity-account/cloud-sync`) |
| `accountNames` | [`domain/entity/account-name`](../../domain/entity/account-name) |
| `recentAddresses` | [`domain/entity/recent-addresses`](../../domain/entity/recent-addresses) |

> [!NOTE]
> The Confluence docs only listed `accounts` and `accountNames`; a third module
> **`recentAddresses`** has since been added. The point of the design is exactly this: adding a
> module (e.g. a future swap history) does not touch the others.

> [!TIP]
> Forward compatibility: the aggregator **preserves unknown fields** of the distant state it
> doesn't recognise, and every module field is optional. This lets different app versions
> (which may know more or fewer modules) sync against the same data without clobbering it.
> See [scenarios](./scenarios.md): *preserves unknown fields*, *compatibility tests*.

## The `accounts` module

[`createAccountsSyncModule`](../../domain/entity/account/src/cloud-sync/cloudSyncModule.ts) syncs the account list as [`AccountDescriptor`](../../domain/entity/account-descriptor) strings. It works on the entries of the `accounts` slice of [`@domain/entity-account`](../../domain/entity/account), never on a legacy `Account`.

- **LocalState**: `{ entries, complete, contexts }`. `entries` are the slice's `{ accountUUID, descriptor, legacyId? }`: the legacy accounts mirrored by `connectAccountsStore`, and the remote-only accounts (no `legacyId`). `complete` is false while a legacy account has no entry. `contexts` are what the legacy accounts keep beside their descriptor (Aleo: the view key), by `AccountUUID`.
- **DistantState**: `{ descriptors: string[], contexts?: { [accountUUID]: object }, unmigrated?: unknown[] }`, compared by `AccountUUID`. The document is end-to-end encrypted, so a context may hold a secret, as the v1 id did.

```text
{ "descriptors": ["account:2:utxo:bitcoin:xpub6B…:m/84h/0h/0h", "account:2:address:ethereum:0x71C7…:m/44h/60h/0h/0/0"] }
```

```mermaid
flowchart TB
    subgraph local["LocalState: accounts slice entries"]
        legacy["legacy accounts<br/>connectAccountsStore"]
        remote["remote-only entries<br/>persisted with the wallet state"]
    end
    subgraph module["createAccountsSyncModule"]
        diff["diffLocalToDistant<br/>push local descriptors, drop what was removed locally"]
        resolve["resolveIncrementalUpdate<br/>added → remote-only entries, removed → AccountUUIDs"]
    end
    local --> diff --> distant["{ descriptors, unmigrated? }"]
    distant --> resolve --> local
    remote --> importer["app hook: importRemoteAccount (live-common)<br/>FullSync placeholder + full sync, backoff"]
    importer --> legacy
```

- An account another instance added becomes a remote-only entry. An app hook turns it into a legacy `Account` with [`importRemoteAccount`](../../libs/ledger-live-common/src/walletSync/accounts.ts): the FullSync `placeholderAccount`, then one full sync, retried with backoff (≈30s, ×1.3, capped at 2h). Once the legacy account is mirrored, the entry has its `legacyId`.
- Remote-only entries are persisted with `walletSyncState` (`exportRemoteAccounts` / `importRemoteAccounts`): an instance that forgot one would delete it everywhere on its next push. A wallet state saved by a version without them is seeded once from its cached `accounts` slice (`seedRemoteAccounts`), where that version kept what it failed to import.
- An import reads the account's context from the latest distant state (`accountSyncContextOf`) and hands it to `placeholderAccount`.
- While `complete` is false, a push removes nothing: a legacy account the mirror could not convert must not delete its distant descriptor.
- A `mock` descriptor (generated account) is never pushed nor imported.
- Leaving Ledger Sync (ejected, deleted, reset) clears the remote-only entries, so they never reach another trustchain.

### Older versions' format

Versions before this module wrote a v1 array of `{ id, currencyId, freshAddress, seedIdentifier, derivationMode, index }`. The module reads it, converting each entry with the injected `migrateLegacyEntry` (live-common `fromLegacyAccount` over the xpub or address the v1 `id` holds, and the view key its custom data holds), and rewrites it as v2 on the next push. An entry that holds no key of its family (Aptos, Canton) is carried verbatim in `unmigrated` until an instance holding that account replaces it with its descriptor. Entries and fields the module cannot read are kept verbatim.

## The `accountNames` module

Minimal ([`domain/entity/account-name/src/cloudSyncModule.ts`](../../domain/entity/account-name/src/cloudSyncModule.ts)):
`Map<id, name>` locally, `Record<id, name>` distant, **last-write-wins** (an incoming state that
differs from both local and latest replaces all names). Names are applied on top of the UI, not
on the blockchain.

> [!NOTE]
> This module is explicitly expected to evolve — see [LIVE-13452](https://ledgerhq.atlassian.net/browse/LIVE-13452).
