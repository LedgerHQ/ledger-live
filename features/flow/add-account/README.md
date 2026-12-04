# @features/flow-add-account

> [!CAUTION]
> **Status: UNSTABLE**. New package, in active development.

The Add Account journey both apps mount: one currency in, the accounts the user selects out.

## Entry

`AddAccount` takes the currency, the caller's `sourceFlow`, and `onComplete(accounts)` / `onCancel(trigger)`. `sourceFlow` is the flow the user came from (`swap` stays `swap`) and is the value passed to the executor. The app also passes `derive`, `complete`, `needsCompletion`, `add`, `buildSetupInput`, and the executor wrapper. `lock` is the app's device lock, shown while a completion approval is on the device.

Remount the component to add another currency. The scan and the completion each mount their own device session, so a coin that needs a second approval connects and opens the app again.

## What it keeps

A scan registers the accounts it finds and clears that register when the user scans again, leaves, the flow unmounts, or the accounts are added. The list shows the status that scan already read. The screen shows the index, the derivation mode, and whether the account is used. It does not show the descriptor.

`add_account` starts when the flow mounts. Desktop reads `source` and mobile reads `context`, so both attributes carry `sourceFlow`. The journey stays open until it ends, including when tracking does not start. A rescan during that attempt keeps the attempt. A rescan after it ended is the next attempt.

The accounts the app receives are the descriptors the user selected, plus the context a completion run produced.
