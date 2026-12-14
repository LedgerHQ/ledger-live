# @features/platform-intent-complete-accounts

> [!CAUTION]
> **Status: UNSTABLE**. New package, in active development.

Cross-platform [Device Intent](../device-intent/README.md) for the completion step that runs after the user has selected accounts. The scan has ended. This intent is a new session: the executor checks the device and opens the coin app again, because the user can spend a long time on the selection.

It reuses the scan job. The label is "Complete accounts". The item type is the caller's. Add Account passes `AccountCompletionEvent` from `@features/platform-account-discovery/descriptor`. This package does not import account discovery, so it stays off the descriptor edge, as the scan intent does.

Account discovery keeps the completion events and the state folding. The host passes only the accounts that are not settled when the executor calls the start function again after a disconnect. It folds the new events with `mergeCompletionStates`, uses `failPending` when the batch fails, and `dropPending` when the user stops it. A refusal settles that one account. A failed account is asked again.

## What the screen shows

`completeAccountsView` reads the job type and the last account's state type. `useCompleteAccountsView` translates the key.

| Last account state | Key                            | Title                   | Lock |
| ------------------- | ------------------------------ | ----------------------- | ---- |
| awaiting approval   | `addAccount.completion.approve` | Approve on your device… | yes  |
| anything else       | `addAccount.completion.pending` | Completing accounts…    | no   |

The lock is the app's own: desktop mounts `DeviceBlocker`, mobile mounts `ModalLock`. A completed state carries a secret. The view never reads it. The host passes it to the sync that adds the account, and nothing logs it, tracks it, or puts it on screen.

## Usage

```ts
import { createIntent } from "@features/platform-device-intent";
import { createCompleteAccountsIntentDefinition } from "@features/platform-intent-complete-accounts";

const completeAccountsIntent = {
  ...createCompleteAccountsIntentDefinition<AccountCompletionEvent>(),
  component: CompleteAccountsView,
};

const intent = createIntent(completeAccountsIntent, {
  startScan: connection => completeOnSession(connection)(stillToComplete),
});
```

`startScan` is called again when the executor retries after a disconnect. It must receive only the accounts the host has not settled.
