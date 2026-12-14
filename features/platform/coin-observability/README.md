# @features/platform-coin-observability

> [!CAUTION]
> **Status: UNSTABLE** — New package; API may change.

Coin-module call events, shared by Ledger Wallet Desktop and Mobile: the event shape, the observer
registry, and the transmission policy a sink applies before sending them anywhere.

The events are emitted by `withMetrics`, the adapter `@ledgerhq/live-common` applies to every module
its coin-module resolver hands out. That adapter is the only part left in live-common; everything a
host needs to consume the events lives here, with no legacy import.

## What is in it

- `CoinModuleCallEvent`: method, currency, family, duration and outcome
  (`success` / `failure` / `not_supported`), plus the error name and category on failure. Never the
  arguments or the result.
- `setCoinModuleCallObserver` / `emitCoinModuleCall`: a global registry. The coin-module is resolved
  outside React, so a host registers its observers once at startup. A throwing observer never breaks
  the call it observes.
- `DEFAULT_METHOD_TIERS` / `tierFor`: the coin-module methods that are observed, and their tier.
  - `transaction` (`craftTransaction`, `craftRawTransaction`, `combine`, `broadcast`): always sent.
  - `preparation` (`craftTransactionData`, `estimateFees`, `listFeeOptions`, `validateIntent`,
    `validateAddress`), called on every edit of a transaction: successes sampled.
  - `sync` (the reads, per account and sync cycle): successes sampled.
  - `off`: nothing sent, failures included.

  The flag's `methodTiers` param moves a method to another tier without a release, e.g.
  `{ "craftTransactionData": "off" }`; an entry with an unknown tier is ignored. The table is a
  whitelist: a method it does not list is `off`, so a framework release that adds a method sends
  nothing for it until it is listed or the flag gives it a tier.
- `createCoinModuleCallTransmitter`: the policy for a sink that leaves the process:
  - preparation and sync successes are sampled per app session, each tier with its own rate: a
    session sends all of them or none;
  - failures are capped per method, currency and error name, per hour. A `no_response` failure
    shares one budget across all methods and currencies: a client that loses its network fails on
    every key at once;
  - `includeSyncPath: false` drops the `sync` tier entirely, failures included;
  - each sent call carries its `tier`, the tier's `sampleRate` and whether the session is
    `inSample`. Failures come from every session and successes only from the sample, so a failure
    rate is computed on `inSample` calls only, and a success count is divided by `sampleRate` to
    estimate the volume.
- `classifyTransportFailure`: the failures that happen before the chain answers — `no_response`,
  `timeout`, `rate_limited`, `server_error`, `client_error`, `invalid_response` — read from the
  shapes axios, `@ledgerhq/live-network` and `fetch` throw. Anything else is `undefined`, left to
  the emitter's own classification.
- `setCoinObservabilityConfigReader` / `toCoinObservabilityConfig`: the host injects its
  `coinObservability` flag. Until it does, transmission stays off.

## Usage

```ts
import {
  createCoinModuleCallTransmitter,
  readCoinObservabilityConfig,
  setCoinModuleCallObserver,
  setCoinObservabilityConfigReader,
  toCoinObservabilityConfig,
} from "@features/platform-coin-observability";

// At boot, once the store exists.
setCoinObservabilityConfigReader(() =>
  toCoinObservabilityConfig(selectFeature(store.getState(), "coinObservability")),
);

// The sink: the transmitter decides, the host sends.
const transmit = createCoinModuleCallTransmitter(readCoinObservabilityConfig);
setCoinModuleCallObserver(event => {
  if (transmit(event)) sendToDatadog(event);
});
```

Consent stays the host's job: the config reader is the place to return `null` when the user has not
opted in.
