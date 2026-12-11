# Proposal: sync account descriptors

> [!WARNING]
> **Status: exploratory** ([LIVE-43730](https://ledgerhq.atlassian.net/browse/LIVE-43730)). Nothing here is released. The [rollout](#rollout) must be decided first.

The `accounts` module of Ledger Sync stores its own legacy account entries today. This proposal stores [`AccountDescriptor`](../../domain/entity/account-descriptor) strings instead, the identity every other new-architecture layer already uses, and rebuilds accounts with the FullSync tooling. The old format stays readable and is migrated on the fly. Later, once Ledger Wallet itself persists `AccountDescriptor[]` instead of `Account[]` ([migration plan](../account-models/migration.md)), the module becomes a plain set diff of strings.

## Wire format

```mermaid
flowchart TB
  subgraph v1["v1 (today): accounts = LegacyEntry[]"]
    e1["{ id: 'js:2:bitcoin:xpub6B…:native_segwit',<br/>currencyId: 'bitcoin', freshAddress: 'bc1q…',<br/>seedIdentifier: '02ab…', derivationMode: 'native_segwit', index: 0 }"]
  end
  subgraph v2["v2 (proposed): accounts = { descriptors, unmigrated? }"]
    d1["descriptors: [<br/>'account:2:utxo:bitcoin:xpub6B…:m/84h/0h/0h',<br/>'account:2:address:ethereum:0x71C7…:m/44h/60h/0h/0/0' ]"]
    u1["unmigrated?: LegacyEntry[]<br/>v1 entries no instance could express yet, carried verbatim"]
  end
  v1 -->|"first push of a new version"| v2
```

- `descriptors`: `<purpose>:2:<type>:<network_id>:<key>:<path>`, see [the descriptor format](../../domain/entity/account-descriptor/README.md#format-version-2). Compared by `accountDescriptorKey`, so case and hardened-marker variants are one account.
- `unmigrated`: only written while a v1 entry cannot become a descriptor and no instance holds it as an imported account (Aptos and Canton, see [limits](#limits)). It is never used for a new account, and it empties itself once an instance imports the account and can express it.
- Entries this version cannot read (a future descriptor version, a corrupt string) and fields it does not know are kept verbatim, so a newer version's data survives an older one's push.
- The schema accepts both formats (`accountsDistantStateSchema` in [`distantState.ts`](../../libs/live-wallet/src/accounts/distantState.ts)) and checks no entry: the hooks read the raw JSON and skip what they cannot parse, so one bad entry never quarantines the slice.

## How it works

The module is [`bindDescriptorsCtx`](../../libs/live-wallet/src/accounts/descriptorsSyncModule.ts). `live-wallet` cannot import `live-common`, so the apps inject the two conversions of `accountDescriptorConversions` (`live-common/walletSync`), next to the bridge they already inject:

| Context | Implementation | Role |
| --- | --- | --- |
| `toDescriptor` | `fromLegacyAccount` (`live-common/account/accountDescriptor`) | the descriptor of a local `Account`, or of a v1 entry |
| `toPlaceholderAccount` | `placeholderAccount` (`live-common/account-data/full-sync`) | the `Account` the first sync fills, from a descriptor |

### Reading either format

```mermaid
flowchart TB
  raw["raw accounts slice"] --> isArray{"v1 array?"}
  isArray -->|yes| entry["each LegacyEntry"]
  isArray -->|no| obj["descriptors[] and unmigrated[]"]
  obj --> str["each descriptor string"] --> parse{"parseAccountDescriptor"}
  parse -->|ok| acc["synced account<br/>key = accountDescriptorKey"]
  parse -->|fails| foreign["kept verbatim, ignored"]
  obj --> entry
  entry --> id["identity from the entry:<br/>xpub or address = 4th field of its id"]
  id --> conv{"toDescriptor"}
  conv -->|ok| acc
  conv -->|throws| legacy["unmigrated account<br/>key = legacy:&lt;id&gt;"]
```

A migrated v1 entry keeps its legacy id beside its descriptor key, so a local account, or a `nonImportedAccountInfos` id persisted by an older version, is matched by either.

### Push: `diffLocalToDistant`

```mermaid
flowchart TB
  local["local Account[]"] --> d["toDescriptor (cached per Account object)"]
  d --> keys["keys: descriptor key + legacy:&lt;id&gt;"]
  latest["latest distant, read as above"] --> diff["added: local keys not distant<br/>dropped: distant not local and not waiting to import<br/>migrating: latest is a non-empty v1 array"]
  keys --> diff
  diff --> next["{ ...unknown fields, descriptors, unmigrated? }"]
```

A non-empty v1 array always reports `hasChanges`: that push is the migration. A migrated v1 entry whose local account gives another descriptor is replaced by the local one, so an account is never pushed twice.

### Pull: `resolveIncrementalUpdate`

```mermaid
flowchart TB
  inc["incoming vs latest, both read as above"] --> add["added: incoming entries neither in latest nor local"]
  inc --> rem["removed: local accounts latest held and incoming no longer does"]
  add --> kind{"entry"}
  kind -->|descriptor| ph["toPlaceholderAccount = FullSync placeholderAccount"]
  kind -->|unmigrated v1| old["legacy descriptorToAccount"]
  ph --> sync["bridge.sync, 3 at a time"]
  old --> sync
  sync -->|ok| added["update.added"]
  sync -->|fails| retry["nonImportedAccountInfos, keyed by descriptor string, same backoff"]
```

An account another instance migrated from `unmigrated` to `descriptors` is not removed: it is still held under its descriptor key.

## Rollout

The `cloud-sync-module` rule is that the wire format never changes. This proposal changes it, so older versions must be considered:

| Instance | Reads v2 | Effect |
| --- | --- | --- |
| This version | yes | reads v1 and v2, writes v2 |
| 4.18 and above (per-module quarantine, [`9e0c7036313`](https://github.com/LedgerHQ/ledger-live/commit/9e0c7036313)) | no | `accounts` slice quarantined: preserved verbatim, not read; names, contacts and recent addresses keep syncing; accounts added or removed there do not sync; both apps report the quarantine through `logger.critical` on every such instance |
| below 4.18 | no | `CloudSyncSDK.pull` fails on the whole document: Ledger Sync is frozen for every module on that instance |

Recommended: read before write.

```mermaid
flowchart TB
  p1["Phase 1: release the reader<br/>reads v1 and v2, still writes v1"] --> gate{"share of Ledger Sync instances<br/>below the phase 1 version is negligible"}
  gate --> p2["Phase 2: a feature flag turns the v2 writer on"]
  p2 --> p3["Phase 3: Ledger Wallet persists AccountDescriptor[]<br/>the module diffs strings, no bridge sync on pull"]
```

This PR goes straight to phase 2 to show the end state. Phase 1 means keeping the v1 writer one more release, which the request ruled out: to decide.

## Limits

Measured over every currency with a coin module, every listed derivation mode, index 0 and 1 (374 v1 entries built as Ledger Sync stores them): 357 become a descriptor whose placeholder has the same legacy id; 10 (Aptos, Canton) cannot become a descriptor; 7 (Casper, NEAR, Stacks) do, but their placeholder needs the coin config, absent from the test environment.

| Limit | Impact | Way out |
| --- | --- | --- |
| Aptos and Canton v1 entries carry no public key (Aptos keeps it in `xpub`, Canton in `cantonResources`) | they stay in `unmigrated` until an instance imports them with the legacy path and pushes their descriptor | none needed; `unmigrated` empties itself |
| Aleo: the v1 `id` carries the view key as custom data; a descriptor never holds a secret | an Aleo account rebuilt from a descriptor has no view key: no private balance until the device approves it again | an optional `contexts` field keyed by `AccountUUID`, e2e encrypted like the rest (open question, see [`@domain/entity-account-context`](../../domain/entity/account-context/README.md)) |
| Two derivation modes sharing one path (Celo `""` and `celo`) | the rebuilt account takes the listed mode, so its legacy id differs from the original | accepted: same account on chain |
| `accountNames` and other modules are keyed by the legacy `Account.id` | a rebuilt account whose id differs (above, or an id from an older encoding) loses its synced name | key them by `AccountUUID` |
| `seedIdentifier` is not carried (except Hedera, inside its key) | the placeholder falls back to the discovery hints or the key | its fate is "to decide" in the [migration plan](../account-models/migration.md#where-each-account-field-goes) |
| A local account `toDescriptor` rejects (no coin module, or missing the xpub or public key its family is identified by) | not pushed at all, while v1 pushed every account | report it; fix the conversion per family |
| `toDescriptor` runs per account on every loop tick | cached per `Account` object, recomputed after each sync of that account | goes away in phase 3 |
| `nonImportedAccountInfos` ids are now descriptor strings | an id persisted by an older version is matched once through the v1 entry, then rekeyed | none |
