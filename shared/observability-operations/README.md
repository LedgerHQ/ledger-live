# @shared/observability-operations

> [!CAUTION]
> **Status: UNSTABLE** — New package: the operation API may change while the first flows adopt it.

Tracks named operations (a step the app performs, from its start to a success or a failure) and
sends their events to a sink the app registers. React-free and vendor-agnostic: the app maps the sink to its
monitoring tool, for example Datadog RUM feature operations. The React hook lives in
[`@shared/observability-operations-react`](../observability-operations-react/README.md).

## Track an operation

```ts
import {
  annotateOperation,
  failOperation,
  startOperation,
  succeedOperation,
  toErrorAttributes,
} from "@shared/observability-operations";

const id = startOperation("checkout", { attributes: { currency_id: "bitcoin" } });
annotateOperation("checkout", { attributes: { step: "payment" } });
succeedOperation("checkout", { attributes: { items: 2 } });
failOperation("checkout", "ERROR", { attributes: toErrorAttributes(error) });
```

- **Start** sends only when a sink is registered and records. It returns the operation id, or
  `null`. Starting an active operation again keeps the first start.
- **Annotate** stores attributes on the active operation and sends them with its stop, whatever
  stops it.
- **Stop** (`succeedOperation`, `failOperation`) sends only when its start was sent, once, to the
  sink of that start. Its attributes override the annotations, which override the start
  attributes. `expectedId` acts on the operation only if it is still the one that id started.
- **Errors**: `toErrorAttributes(error)` gives `error_name`, `error_cause_name`, `error_message`,
  `error_apdu_status`, `error_http_status` and `error_code`, read from the error or its causes
  (`cause`, or `originalError` for a Device Management Kit error, whose `_tag` names it). The
  message goes through `sanitizeErrorMessage`, which replaces every word holding a digit, a dot, an
  `@` or a `/`, such as most addresses, amounts and URLs. It is best effort, not a PII boundary: a
  value made only of letters stays as it is (`invalid recipient address alice`). The `url` field is
  never read.
- **Failure reasons**: `ERROR` (a technical failure), `ABANDONED` (the user left it), `OTHER` (any
  other failure). Monitoring counts `OTHER` against availability like `ERROR`, so an expected dead
  end, such as nothing to add, succeeds with an `outcome` attribute instead.
- **Keys**: `operationKey` tells apart concurrent instances of one name.
- **Names** match `^[\w.@$-]+$`; any other name makes every call a no-op.
- **Attributes**: `undefined` values are dropped. Use snake_case keys, and never send addresses,
  amounts or account ids.
- **Stale operations**: an operation started more than 4 hours ago (the longest monitoring session)
  is dropped without a stop, so a leaked one never blocks its name. Each start drops the stale
  operations of every name and key, so a leaked one-off key is not kept either.
- **Safety**: a throwing sink never reaches the caller.

`isOperationActive(name, { operationKey, expectedId })` tells whether an operation is active, and
`getOperationId(name, operationKey)` gives the id of the active one, or `null`.

## Attributes

Flows share one vocabulary, so the same query works across operations. Reuse these keys before
adding one:

| Key | Value |
| --- | --- |
| `currency_id` | The currency or token id. |
| `network_id` | The network id, once known. |
| `source` | The entry point, only where the entry already knows it. |
| `outcome` | An expected dead end that succeeds (`unsupported`, `onboarding_required`), or a named failure (`mismatch`). |
| `attempt` | The attempt number from 1, set by `useOperationStatus`. |
| `trigger` | Why `useOperation` abandoned the operation (`unmount`, `identity_change`). |
| `error_*` | The `toErrorAttributes` fields. |

## Sink registration (apps only)

```ts
import { setOperationSink } from "@shared/observability-operations";

setOperationSink({
  isRecording: () => monitoringRecords(),
  start: (name, operationKey, attributes) => vendor.start(name, operationKey, attributes),
  succeed: (name, operationKey, attributes) => vendor.succeed(name, operationKey, attributes),
  fail: (name, operationKey, reason, attributes) => vendor.fail(name, operationKey, reason, attributes),
});
```

The sink handles its vendor's promises and errors. Mobile registers its Datadog sink in
`apps/ledger-live-mobile/src/datadogObservers.ts`, desktop in
`apps/ledger-live-desktop/src/datadog/registerObservers.ts`.

## Tests

`createOperationTracker({ now })` builds a tracker of its own, with the same `setSink`, `start`,
`succeed`, `fail`, `isActive` and `getId`, so a test needs no shared state or reset.
