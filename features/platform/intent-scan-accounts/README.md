# @features/platform-intent-scan-accounts

> [!CAUTION]
> **Status: UNSTABLE**. New package, in active development.

Cross-platform [Device Intent](../device-intent/README.md) that scans one currency on the
executor's open device session. Both apps use it. There is no second discovery intent:
the scan is a function the app passes in. Add Account passes account discovery.

## What the job does

The executor already connected the device and opened the coin app. The job calls the
app's `startScan` with that session and maps the items it emits:

| State      | Meaning                                                                                        | Terminal |
| ---------- | ---------------------------------------------------------------------------------------------- | -------- |
| `scanning` | Items found so far, and `stop`. Emitted when the scan starts, then again as each item arrives. | no       |
| `done`     | The scan finished, or the user stopped it. `items` are everything found so far.                | yes      |
| `error`    | The scan failed. `items` are everything found before the failure.                              | yes      |

`stop` unsubscribes the scan, keeps the items already found, and ends the job as `done`.
`onResult` runs before `done`. If it throws, the job emits `error` and still completes.
A scan failure becomes `error` too: the observable itself does not error, and `onResult`
is not called.

The item type is the caller's. Add Account passes the `ScannedAccount`s of
`@features/platform-account-discovery`, which carry a descriptor and do not have to carry
a string `id`. This package does not import account discovery or `libs/`, and it does not
call `withDevice`.

## Usage

The app owns the scan. Add Account passes `discoverAccounts`, with a host whose `derive`
runs on the executor session, through `registerDiscoveredAccounts`. The screen is added by
the Add Account flow, not by this package. The legacy flow stays the fallback behind the
flag, and it does not use this package.

```ts
import { createIntent } from "@features/platform-device-intent";
import { createScanAccountsIntentDefinition } from "@features/platform-intent-scan-accounts";
import type { ScannedAccount } from "@features/platform-account-discovery";
import {
  discoverAccounts,
  registerDiscoveredAccounts,
} from "@features/platform-account-discovery/descriptor";

const scanAccountsIntent = {
  ...createScanAccountsIntentDefinition<ScannedAccount>(),
  component: ScanAccountsView,
};

const intent = createIntent(scanAccountsIntent, {
  startScan: connection =>
    discoverAccounts({ derive: createDerive(connection), readStatus }, { currencyId }).pipe(
      registerDiscoveredAccounts(dispatch, isHeld),
    ),
});
```

`startScan` must stop when it is unsubscribed. `discoverAccounts` already does.
