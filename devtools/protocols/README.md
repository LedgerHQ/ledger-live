# @devtools/protocols

Message contracts and `TransportProtocol` implementations for DevTools host ⇄ tool communication.

Each protocol lives in its own folder under `src/` and exposes a single `index.ts`. Import from the named sub-path — no barrel index.

## Adding a protocol

Create `src/<protocol-name>/index.ts`. The wildcard export map picks it up automatically — no `package.json` change needed. Tests go in the same folder as `index.test.ts`.

## copy-store

```ts
import { createCopyStoreProtocol, withCopyStoreHydration } from "@devtools/protocols/copyStore";
```

Mirrors a Redux store across the wire. Both ends run the same loop: every locally dispatched action is relayed to the peer, and every action received from the peer is dispatched into the local store. A full snapshot is exchanged at connect for initial hydration.

### Wiring — app side (host or tool)

**1. Wrap the root reducer** so it can accept a full snapshot:

```ts
import { withCopyStoreHydration } from "@devtools/protocols/copyStore";

configureStore({
  reducer: withCopyStoreHydration(combineReducers({ featureFlags })),
});
```

**2. Register the listener middleware** in the store (do not call `startListening` yourself — the protocol owns it):

```ts
const listenerMiddleware = createListenerMiddleware();

configureStore({
  reducer: withCopyStoreHydration(combineReducers({ featureFlags })),
  middleware: gDM => gDM().prepend(listenerMiddleware.middleware),
});
```

**3. Create the protocol** and pass it to `createTransport`:

```ts
 import { createCopyStoreProtocol, replaceStoreAction, type CopyStoreMessages } from "@devtools/protocols/copyStore";
 import { createTransport } from "@devtools/transport";

const protocol = createCopyStoreProtocol({
  role: "host",
  dispatch: store.dispatch,
  setStoreState: snapshot => store.dispatch(replaceStoreAction(snapshot)),
  getSnapshot: store.getState,
  listener: listenerMiddleware,
});

const transport = createTransport<CopyStoreMessages>(
  { url: "ws://localhost:3000", origin: "app" },
  protocol,
);
```

### Role behaviour

| Role | `onOpen` |
|---|---|
| `host` | Pushes current snapshot immediately |
| `tool` | Requests a snapshot; hydrates whenever it arrives |

Running both roles covers either join order. Once connected, both roles relay and apply actions, but only the `host` answers a snapshot request: several tools can share one host, and a tool's copy must never replace the host's store.

### Filtering actions

`shouldRelay(action)` (optional, relays everything by default) decides which actions cross the wire, in both directions: a local action it refuses is not sent, and a peer's action it refuses is not dispatched. It does not filter snapshots; `@devtools/wire`'s `privateSlices` does both.

## retrieve-connected-devices

```ts
import { createRetrieveConnectedDevicesProtocol } from "@devtools/protocols/retrieve-connected-devices";
```

Keeps a tool's device list in sync with the relay. The relay pushes the full list whenever membership changes — the tool replaces its local state wholesale.

```ts
const protocol = createRetrieveConnectedDevicesProtocol({
  setDevices: devices => { /* replace local device list with the incoming snapshot */ },
});
```

## logs

```ts
import { createLogsHostProtocol, createLogsToolProtocol } from "@devtools/protocols/logs";
```

Streams the logs of an app to the tools that asked for them. Logs can hold xpubs, account ids and user data, so the host sends none until a tool subscribes, and hosts connect to the relay in dev builds only.

- The tool subscribes while something reads its `remoteLogs`, and renews its subscription every 30 seconds. The host drops a subscription that is no longer renewed, because the relay does not tell it when a tool leaves.
- The host answers a subscription with a `backlog`, then sends a `batch` of new logs at most every 250 ms. Each message has a size limit; a notice counts the logs left out.
- Each log travels as its own JSON text, so one that cannot be serialized does not break the others.
- An app without this protocol never answers: the tool stays on `waiting`.

Known limits, accepted because this only runs in dev builds:

- **Every paired tool receives the logs.** The relay forwards a host message to all the tools paired with that app, so one subscription is enough for the others to receive the logs too. A tool without this protocol also keeps them in its transport history. The `copyStore` state is shared the same way.
- **No backpressure.** The host sends at most one batch per interval, but does not check that the socket has drained. On a connection too slow for that rate, the batches queue in the memory of the app.
- **The backlog is serialized in one go.** It takes about 35 ms for 3,000 ordinary logs on a laptop, once per subscription, and longer when many logs are oversized or on a phone.
