# @shared/observability-operations-react

> [!CAUTION]
> **Status: UNSTABLE** — New package: the hook API may change while the first flows adopt it.

React hooks driving one operation of
[`@shared/observability-operations`](../observability-operations/README.md) from a component, on
web and native.

## Usage

```ts
import { useOperation } from "@shared/observability-operations-react";

const operation = useOperation("checkout", { operationKey: cartId });

operation.start({ currency_id: currency.id });
operation.annotate({ step: "payment" });
operation.succeed({ items: 2 });
operation.fail("ERROR", toErrorAttributes(error));
```

`useOperation(name, { operationKey?, abandonOnUnmount = true })` returns `start`, `annotate`,
`succeed`, `fail` and `isActive`, stable across renders.

- The handlers act on the operation this component started, with the name and key it was started
  with. Once that operation ended, they do nothing, even when another operation of the same name
  and key started since.
- One operation at a time: `start` returns `false` while the component's operation is active.
- A new `name` or `operationKey` is a new operation: the component's still active one fails as
  `ABANDONED` with `{ trigger: "identity_change" }`, and `start` opens the next.
- On unmount, a still active operation of this component fails as `ABANDONED` with
  `{ trigger: "unmount" }`, unless `abandonOnUnmount` is `false`.
- To end an operation another component started, call `failOperation` or `succeedOperation` from
  `@shared/observability-operations`.

## Derive an operation from state

A flow writes one pure mapping from its state to an `OperationStatus`, tests it as a table, and
calls `useOperationStatus` once:

```ts
const toOperationStatus = (data: ScreenData): OperationStatus => {
  if (data.type === "loading") return { type: "running" };
  if (data.type === "error") {
    return { type: "failed", reason: "ERROR", attributes: toErrorAttributes(data.error) };
  }
  return { type: "succeeded" };
};

useOperationStatus("receive_address", toOperationStatus(data), {
  attributes: { currency_id: currency.id, network_id: network?.id },
});
```

- The first status starts the operation with `attributes` and `attempt: 1`. A status already
  terminal on mount starts and stops it at once, so the operation is still counted.
- `running` to `succeeded` or `failed` stops it once. The status attributes override `attributes`.
- A Retry is `failed` to `running`: the next operation starts with `attempt` plus one. Nothing is
  sent after `succeeded`, or from one terminal status to another.
- `attributes` are compared by value. A change while running annotates the operation, so its stop
  carries the values known late.
- Unmount while running ends it as `ABANDONED` with `{ trigger: "unmount" }`. StrictMode's double
  mount in development sends one `ABANDONED` and starts it again.
- A new `name` or `operationKey` abandons the running operation and starts the new one at
  `attempt: 1`.
- A flow that ends in a callback just before it unmounts keeps a `useOperation` handle and calls
  `endOperation(handle, status)` with a `TerminalOperationStatus`.

## Tests

`createUseOperation(tracker)` and `createUseOperationStatus(tracker)` build the hooks on a tracker
of your own, made with `createOperationTracker` and a fake sink.
