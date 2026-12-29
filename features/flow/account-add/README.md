# @features/flow-account-add

> [!CAUTION]
> **Status: UNSTABLE**. New package, in active development.

The Add Account journey both apps mount: one currency in, the accounts the user selects out.

## Entry

`AddAccount` takes the currency, the caller's `sourceFlow`, and `onComplete(accounts)` / `onCancel()`. `sourceFlow` is the flow the user came from (`swap` stays `swap`) and is the value passed to the executor. The app also passes `derive`, `complete`, `needsCompletion`, `add`, `buildSetupInput`, and the executor wrapper. `lock` is the app's device lock, shown while a completion approval is on the device. `ConnectedIntro` is a screen shown once the device is connected and before the scan starts; allowing it starts the scan. On web it is a page of the flow, shown once the device dialog has closed; on native it stays in the device sheet. `add` may return `{ added }` when it did not add every account, for example when a family modal adds them later; the flow reports that count. `editAccountName(name, onRename)` opens the app's name editor for a found account; rows offer an edit action (a right swipe on native, a button on web) and `add` receives the new `name`. `continueVariant` (`"share-view-key"`) tells the flow what the continue button commits to, and the flow words it; the plain "Confirm" is used when it is absent. `scanningBackground` is drawn behind the scanning page. `onPageVisibleChange(visible)` tells the app when the flow shows one of those pages, so the app can hide its own container until then.

Remount the component to add another currency. The scan and the completion each mount their own device session, so a coin that needs a second approval connects and opens the app again.

## What it keeps

A scan registers the accounts it finds and clears that register when the user leaves, the flow unmounts, or the accounts are added. The list shows the existence that scan already read. The screen shows the index, the derivation tag of the account path, and whether the account is used. It does not show the descriptor.

Every journey ends with exactly one `onComplete`, `onAlreadyEmpty`, `onCannotAdd` or `onCancel`. A caller that removes the component before the journey ends gets `onCancel()`. If that happens while the accounts are being added, the result of the add decides: `onComplete` on success, `onCancel()` on failure.

`add_account` starts when the flow mounts. Desktop reads `source` and mobile reads `context`, so both attributes carry `sourceFlow`. The journey stays open until it ends, including when tracking does not start. When adding or completing the accounts fails, the user can confirm again: that starts a new `add_account` with the next `attempt`.

A scan whose only result is an account the wallet already holds empty shows a notice in the flow. An app that wants its own screen for it passes `onAlreadyEmpty(descriptor)`: the flow then ends the operation with `outcome: already_empty_account`, hands the held account to the app, and shows and tracks nothing for that dead end.

Every other scan that leaves nothing to add, failed scans included, works the same way with `onCannotAdd(message, reason)`: the operation ends as the table below says, and the app shows its own screen with the message. The app tracks the cannot add page only when `reason` is set, so a failed scan sends no page event. Without it, the flow shows the message itself.

The page on screen stays until the app replaces the flow, with its actions disabled.

`toDevice(connection)` lets the app describe a connection as `modelId` and `transport`, since the flow does not know the device models. The flow calls it for the connection of each scan and each completion run, adds the result to the `add_account` operation, and sends the latest one with `add_account_rejected_on_device`, so a reconnect to another device is reported with that device. `device` keeps the `inline` flag and whatever the app knows up front.

The accounts the app receives are the descriptors the user selected, plus the context a completion run produced.

## How a scan ends

The `add_account` operation ends once per journey. An expected dead end succeeds with an `outcome`, since `ERROR` counts against availability. A technical failure fails with `toErrorAttributes` of the original error, so `error_name` stays the real one.

| Scan ends with                                           | Operation                       | Message shown               |
| -------------------------------------------------------- | ------------------------------- | --------------------------- |
| Fresh accounts to choose from                            | keeps running                   | none                        |
| Nothing found, or only accounts already held and empty   | succeeds, `outcome` says which  | nothing to add, already empty |
| Asset restricted in the region                           | succeeds, `region_restricted`   | region restricted           |
| Unsupported derivation                                   | succeeds, `unsupported`         | unsupported derivation      |
| Server (5xx), network, or unknown discovery currency     | `ERROR`                         | its own message             |
| Any other scan error                                     | `ERROR`                         | generic scan failure        |

`logic/scanError.ts` sorts an error by its `name`, `code` and message, so the flow never imports `live-common` classes. A device disconnect is not a scan error: it fails the job, and the executor shows its Disconnected screen. Every other error, device errors included, reaches the flow as the job state, and shows the generic message unless it is one of those above.

## Tracking

The flow sends the events the legacy screens send today, through `@shared/analytics`, with the same route and source updates as `TrackScreen`, with the same names per app (`src/tracking/trackingNames.web.ts` for desktop, `trackingNames.native.ts` for mobile). Every event adds `addAccountFlow: "new"`. The legacy screens send `addAccountFlow: "legacy"`. `addAccountDeviceIntent` reaches every event through the apps' `segment.ts`, so the flow does not add it.

| Moment                                          | Event                                                                              |
| ----------------------------------------------- | ---------------------------------------------------------------------------------- |
| The scan is running, once per scan              | the scanning page, with `flow` and `source`                                        |
| The scan ends with accounts to choose from      | the found accounts page, with `flow` and `source`                                  |
| Nothing found, or only held empty accounts      | the cannot add page, with `reason` `NO_ASSOCIATED_ACCOUNTS` or `ALREADY_EMPTY_ACCOUNT` |
| Stop or continue                                | `button_clicked`, with `button`, `page`, `flow`                                    |
| The user refuses on the device while accounts complete | `add_account_rejected_on_device`, with `page` (the found accounts page), `modelId`, `connectionType` (`usb` or `ble`), `flow`, `addAccountFlow` |

When the app takes the hand off with `onAlreadyEmpty` or `onCannotAdd`, the flow does not send the cannot add page for that dead end: the app's screen sends it.

The flow does not send the device connection events. The Device Intent Executor wrapper of each app sends the `Connect Device`, `Connect App` and `Device Action` pages. That wrapper sets `sourceFlow` to `add_account`, like Receive and Ledger Sync set theirs, and the entry point goes in `source`. Scan errors are not events: they end the `add_account` operation.
