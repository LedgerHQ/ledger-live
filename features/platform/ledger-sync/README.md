# @features/platform-ledger-sync

> [!CAUTION]
> **Status: UNSTABLE.** New package, not used by an app yet: the apps move their Ledger Sync hooks onto it next.

Ledger Sync = `@features/platform-key-ring` (trust) + `@features/platform-wallet-sync` (data) + `@features/platform-ledger-sync` (product logic), with `@domain/entity-key-ring` and `@domain/entity-wallet-sync` (state). This package is the product part. It depends on `@features/platform-key-ring` and `@features/platform-wallet-sync`; no package depends on it, only the apps.

The Ledger Sync product logic of both apps: activation, QR code pairing, instances, backup deletion. Headless: the journeys and their views stay in the apps. It owns the business logic Desktop and Mobile duplicated, on top of the key ring client of `@features/platform-key-ring`.

## What it exposes

Logic only: hooks and functions, no component. Every hook takes the app's `KeyRingClient` and reads the store through `react-redux`. Where the apps behave differently, the difference is an explicit option, never a default that favours one app. Results are this package's own types (`LedgerSyncMembers`, `LedgerSyncDestroy`, ...), never RTK Query's.

| Export | Use |
| --- | --- |
| `ledgerSyncService` | The `ledgerSyncApi` service the app lists in its store |
| `useRestoreKeyRing` | Reloads the key tree after a rotation; runs on `refetch` only, resolves `restored`, `dropped` or `failed` |
| `useInitMemberKey` | Gives this instance a member key when it has none |
| `useLedgerSyncMembers` | The members list of the key tree; errors go to `onError` |
| `useLedgerSyncErrorRecovery` | Resets, restores or ignores after a members error, by category; `logError`, and two required options: `namedTreeNotFound` (`reset`: any `tree-not-found` while the store holds a key tree resets; `ignore`: left to the app, only one `keyRingTreeNotFoundSource` traces to the backend resets) and `unresolvedMembers` (`ignore`: a members `refetch` without a member key never resets; `reset-without-key-tree`: it resets when the store holds no key tree either) |
| `useOnKeyRingRefreshNeeded` | The `onRefreshNeeded` port of the watcher; `resetOnCategories`, `readTreeIdAt` |
| `useDestroyLedgerSync` | Deletes the backup and resolves how it ended (`destroyed`, `local-reset`, `unavailable`, `superseded` with `backupDeleted`, true once the Cloud Sync data was deleted, whether or not the key tree was left); `onBeforeReset`, `onAfterReset`, `onError` |
| `useLedgerSyncServiceStatus` | Health of the key ring backend (through the client) and of Cloud Sync, as a `state` (`disabled`, `checking`, `available`, `failed`); `enabled` (required) |
| `useKeyRingRuntime` | The key ring runtime of the thunk `extraArgument`, for the app's `createKeyRingClient` |
| `useLedgerSyncPairingHost` | Shows the QR code another instance scans; `startBinding`, `notifyPaired`, `onFailure`, `onDropped` (required: the key ring was reset or another key tree stored while it ran; the QR code is cleared and no other callback runs) |
| `useLedgerSyncPairingJoin` | Joins the key tree of a scanned QR code; `onFailure`, `onDropped` (required, as for the host); `start` resolves `joined` (`onJoined` ran), `failed` (a failure `onFailure` handled; one it does not handle is thrown), `dropped` (key ring reset or another key tree, `onDropped` ran) or `superseded` (a newer `start` of the hook replaced it, no callback ran) |
| `useLedgerSyncActivation`, `useLedgerSyncMemberRemoval` | The legacy (non-DIE) device calls; each returns the function that takes the options and resolves a `LedgerSyncDeviceOutcome`: `done`, `dropped` (the key ring was reset or replaced while the call ran: nothing stored, no callback), `rejected` (refused on the device) or `failed` with a key ring reason |
| `useLedgerSyncResultAcceptance` | Accepts device intent results once per Ledger Sync |
| `buildAddMemberIntentInput`, `buildRemoveMemberIntentInput`, `ledgerSyncResultOrder` | Device intent inputs with the one result order of the process |
| `WalletSyncContext`, `useWalletSyncUserState` | The watch loop state; each app mounts the provider |
| `useLedgerSyncLoadingSettled` | True once the loading step waited for the watch loop |
| `trackLedgerSyncActivated`, `trackLedgerSyncRejectedOnDevice` | The lifecycle events; the app passes its `flow` |
| `ledgerSyncErrorForDisplay`, `isLedgerSyncTreeGone` | Error helpers; `isLedgerSyncTreeGone(error, isKeyRingMember, namedTreeNotFound)` answers as the members recovery does under the same policy, so a screen that hides the error on a reset hides it only then; branch on `classifyKeyRingError` of `@features/platform-key-ring` otherwise |
| `LedgerSyncMembersUnresolvedError` | A members `refetch` without a member key |

## What stays in the apps

Screens, drawers, navigation and deep links; the page and button analytics and the `flow` resolution; the device intent platform definitions and executors; the composition root (`useKeyRingClient`, the device bridge); `useWatchWalletSync` and `useCloudSyncSDK`; the feature flags, passed in as values.

## Requests

The members list, the key ring status, the restore, the backup deletion and the QR code pairing run as RTK Query endpoints of this package's own `ledgerSyncApi` (reducer path `ledgerSyncApi`). It has no HTTP endpoint: its base query is `fakeBaseQuery`, and each endpoint calls the `KeyRingClient` passed as argument. The Cloud Sync status is not here: `useLedgerSyncServiceStatus` reads it through `useCloudSyncServiceStatus` of `@features/platform-wallet-sync`, whose `cloudSyncApi` lives in `@shared/api-services`. This package imports neither `@shared/cloud-sync` nor `@domain/api-cloud-sync-status`.

What an app does:

- lists `ledgerSyncService()` and `cloudSyncService()` (from `@shared/api-services`) in its store, with the reducers and middleware they carry;
- calls `setupListeners(store.dispatch)`, which drives the refetches on focus and reconnection and reports whether the network is up.

Without the middleware, a hook throws in development; without the reducer, it logs one `console.error`.

Behaviour, the same as the query library the apps used before:

| Request | Mount, focus, reconnection | Retries |
| --- | --- | --- |
| Members list | refetch | never |
| Key ring and Cloud Sync status | refetch | 3, after 1, 2 and 4 seconds |
| Restore | on `refetch` only | 3, after 1, 2 and 4 seconds |

While the network is down, every request waits for it, retries included, and a screen keeps the data and the error it shows, however long it lasts. The members list is keyed on the key tree stream and on the client, so a rotation, another tree or a client rebuilt after an environment change fetches it again, and two hooks share one entry. The key ring status is keyed on the client too.

No argument or cache entry holds a key. A request carries the client, and reads the key ring session from the store when it runs; a restore and a backup deletion end, with an aborted error, if the key ring changed while they waited for the network. The one exception is the pairing host started with the `session` binding: its argument carries a function that hands over its session, and its instance name comes from a function too, so neither is a value of the argument. A test searches the stored state and actions for the sessions of the restore, the deletion and the pairing.

## Peer dependencies

`react-redux`, `@reduxjs/toolkit` and `react` are singletons of the app bundle: the app provides the store.

## Tests

`pnpm nx run @features/platform-ledger-sync:test`. Hook tests run on jsdom with a real store that carries `ledgerSyncApi` and `cloudSyncApi` with their middleware, a `fakeKeyRingClient` from `@features/platform-key-ring/testing`, and MSW for the status endpoints. Two test files import `@features/platform-key-ring/v1`, for a real client and a member key update that `/testing` has no fixture for.
