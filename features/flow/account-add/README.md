# @features/flow-account-add

> [!CAUTION]
> **Status: UNSTABLE**. New package, in active development.

The Add Account journey both apps mount: one currency in, the accounts the user selects out.

## Entry

`AddAccount` takes the currency, the caller's `sourceFlow`, and `onComplete(accounts)` / `onCancel(trigger)`. `sourceFlow` is the flow the user came from (`swap` stays `swap`) and is the value passed to the executor. The app also passes `derive`, `complete`, `needsCompletion`, `add`, `buildSetupInput`, and the executor wrapper. `lock` is the app's device lock, shown while a completion approval is on the device.

Remount the component to add another currency. The scan and the completion each mount their own device session, so a coin that needs a second approval connects and opens the app again.

## What it keeps

A scan registers the accounts it finds and clears that register when the user scans again, leaves, the flow unmounts, or the accounts are added. The list shows the existence that scan already read. The screen shows the index, the derivation tag of the account path, and whether the account is used. It does not show the descriptor.

Every journey ends with exactly one `onComplete` or `onCancel`. A caller that removes the component before the journey ends gets `onCancel("close")`. If that happens while the accounts are being added, the result of the add decides: `onComplete` on success, `onCancel("close")` on failure.

`add_account` starts when the flow mounts. Desktop reads `source` and mobile reads `context`, so both attributes carry `sourceFlow`. The journey stays open until it ends, including when tracking does not start. A rescan during that attempt keeps the attempt. A rescan after it ended is the next attempt.

The accounts the app receives are the descriptors the user selected, plus the context a completion run produced.

## How a scan ends

The `add_account` operation ends once per attempt. An expected dead end succeeds with an `outcome`, since `ERROR` counts against availability. A technical failure fails with `toErrorAttributes` of the original error, so `error_name` stays the real one.

| Scan ends with                                           | Operation                       | Message shown               |
| -------------------------------------------------------- | ------------------------------- | --------------------------- |
| Fresh accounts to choose from                            | keeps running                   | none                        |
| Nothing found, or only accounts already held and empty   | succeeds, `outcome` says which  | nothing to add, already empty |
| Asset restricted in the region                           | succeeds, `region_restricted`   | region restricted           |
| Unsupported derivation                                   | succeeds, `unsupported`         | unsupported derivation      |
| Server (5xx), network, or unknown discovery currency     | `ERROR`                         | its own message             |
| Any other scan error                                     | `ERROR`                         | generic scan failure        |

`logic/scanError.ts` sorts an error by its `name`, `code` and message, so the flow never imports `live-common` classes. A device disconnect is not a scan error: it fails the job, and the executor shows its Disconnected screen. Every other error, device errors included, reaches the flow as the job state, and shows the generic message unless it is one of those above.
