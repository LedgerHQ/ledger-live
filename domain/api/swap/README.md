# @domain/api-swap

> [!CAUTION]
> **Status: UNSTABLE** — Being migrated out of `live-common`; API may change.

Domain API client for the swap backend. The quotes code is in `src/quotes/`. It
owns the `/quote` request: how it is built, how it is authenticated, and how the
raw payload is split into usable quotes and per-provider rejections. Other swap
endpoints go in sibling folders of `src/quotes/`.

## Scope

This package is the network boundary only. It does not know about accounts,
currencies or the wallet store. Each request gets all its input from the caller.
For quotes, everything arrives in `FetchQuotesQueryArgs`, with wallet-side
lookups already resolved into `ResolvedQuotesInput`. Normalising, formatting,
sorting and error digestion of quotes stay with the caller.

## Main exports

- `swapQuotesApi` — RTK Query API with a single `fetchQuotes` query. Register it
  in the app's `rtkQueryApi.ts` so its reducer and middleware are wired up.
- `buildQuotesParams`, `splitQuotes`, `transformFetchQuotesResponse` — the pure
  pieces of the request/response mapping, exported for testing and reuse.
- The zod schemas, and the `Raw*` payload types inferred from them.
- `./store` — `setSwapQuotesStore` / `getSwapQuotesDispatch`, the dispatch holder
  the endpoint runs against.
- The helpers and types that all swap requests share, in `src/utils/`. The
  calls in this package use these helpers. live-common keeps its own copy until
  the callers move here.
  - `SwapRequestContext` is the config that each swap request function gets from
    its caller: `baseUrl`, `userIP` and `useMocks`. Build it for each request and
    do not keep it: `baseUrl` is a fixed value, and testers can change
    `SWAP_API_BASE` while the app runs.
  - `swapUserIPHeader` gives the `X-Forwarded-For` header for a user IP, or
    `undefined` when the IP is empty.
  - `DEFAULT_SWAP_TIMEOUT_MS` is the timeout of the `/currencies` requests only.
    The swap payload, state and status calls have no timeout.
  - `flattenV5CurrenciesAll` and `flattenV5CurrenciesToAndFrom` give the unique
    currency ids of a `/currencies` response.
  - The request and response types: `SwapStatusRequest`, `SwapStatus`,
    `SwapStateAcceptedRequest`, `SwapStateCancelledRequest`,
    `SwapPayloadRequestData`, `SwapPayloadResponse`, `SwapFeatureFlags`,
    `SwapCurrenciesResponse`, `SwapCurrenciesAllResponse` and the related types.
  - `TransactionStatusValue` is a copy of the union in
    `@ledgerhq/wallet-api-exchange-module`. The other types are copies of the
    live-common swap types. A type test in live-common keeps each copy the same
    as its source.
- `fetchCurrencyAll`, `fetchCurrencyFrom`, `fetchCurrencyTo` — the `/currencies/all`,
  `/currencies/from` and `/currencies/to` requests, in `src/currencies/`. Each
  one takes a `SwapRequestContext` first and returns the unique currency ids.
  `fetchCurrencyTo` needs `currencyFromId`. When `useMocks` is set, each one
  returns its mock data and makes no request.
  The caller sets `useMocks`. In live-common, `fetchCurrencyTo` uses a
  different mock condition than the two other calls.
- `retrieveSwapPayload` — the `POST /swap` request, in `src/swap/`. It takes the
  `baseUrl` of a `SwapRequestContext` and a `SwapPayloadRequestData` and returns
  a `SwapPayloadResponse`. It needs no other context field: the live-common call
  has no mock mode and no user IP header. It uses plain `axios`, not
  `@ledgerhq/live-network`, and it has no timeout.
- `postSwapAccepted` and `postSwapCancelled` — the `POST /swap/accepted` and
  `/swap/cancelled` calls, in `src/state/`. They take a `SwapRequestContext`
  first, log failures and return `null`. When `useMocks` is set, they call the
  `./mock` functions and make no request.
- `getMultipleStatus` — the `POST /swap/status` request, in `src/status/`. It
  takes a `SwapRequestContext` and a list of `SwapStatusRequest`, and returns
  the status of each swap (`provider`, `swapId`, `status`, optional
  `finalAmount`, `txHash` and `payinTxHash`). `txHash` is the payout hash.
  `payinTxHash` is the payin hash, which a pending `swapkit_hyperliquid`
  withdrawal returns before it has a payout hash. When `useMocks` is set, it calls
  `mockGetStatus` and makes no request. It rejects when the request fails. It
  has no timeout.
- `./mock` — `mockGetStatus`, `mockPostSwapAccepted` and
  `mockPostSwapCancelled`, the status and swap-state mocks for the mock mode.

Only the quotes request uses the authenticated RTK Query base. The currency
requests are plain asynchronous functions. They use the `@ledgerhq/live-network`
client directly, with no `Authorization` header and with the 10 second timeout.

`postSwapAccepted` and `postSwapCancelled` send only the approved fields in the
request body. They log a request failure with `log` and resolve `null`. The log
contains only the name, the message and the status of the error, because the raw
error can contain the request body. They do not call `console.error`, so one
failure does not make a duplicate error event.

The package reads no env: callers pass the base URL, the user IP and the mock
flag in `SwapRequestContext`. Callers set `useMocks` for each endpoint group,
because the groups do not use the same mock rule.

## Swap base copy

`src/base/` holds a copy of the swap RTK Query base from
`@shared/api-services`: `swapApi`, `swapService`, `swapApiExtra`, the schema,
the types and the constants. Nothing uses this copy yet. The package root does
not export it. The apps and `swapQuotesApi` still use the base in
`@shared/api-services`. A later change moves all the consumers to the copy and
then deletes the original. Until then, a change to the original base must also
go into the copy. Never register both in one store: they share the reducer path
`swapApi`.

Move `src/quotes/api.ts` and the desktop, mobile and wallet-cli stores in the
same PR. If only one side moves, `swapQuotesApi` injects into a base that the
store does not register. Then quotes can come back empty with no error.

## Schema first

`src/quotes/schema.ts` is the source of truth: every payload type in
`src/quotes/types.ts` is `z.infer`red from it, and the fixtures are produced by
parsing through it, so a fixture cannot drift from the contract.

Validation in `transformFetchQuotesResponse` is **observational**: a row failing the schema is
logged but still returned, because discarding it would make that provider's
quote silently vanish on any unmodelled field. Tighten to drop-invalid once real
payloads are known to conform.

## Usage

The endpoint is consumed imperatively rather than through a hook, because the
swap `getQuotes` flow runs server-side in the wallet-api handler:

```ts
const promise = dispatch(
  swapQuotesApi.endpoints.fetchQuotes.initiate(args, { forceRefetch: true }),
);
try {
  const result = await promise;
  // ...
} finally {
  promise.unsubscribe();
}
```

Do not pass `subscribe: false`: without a subscriber, `keepUnusedDataFor: 0` can
evict the cache entry before the promise resolves and the result reads back
empty.

## Authentication

The base query is `createAuthenticatedBaseQuery` from `@shared/auth`. Whether a
request carries an `Authorization` header is decided by each app's injected auth
provider: Desktop and Mobile gate it behind the `lwdAuth`/`lwmAuth` feature
flags, which are off by default, and wallet-cli always requests a token. HTTP
status errors are deliberately left as RTK Query errors so the adapter's 401
refresh-and-retry can fire; mapping them to a caller-facing outcome is the
caller's job.

## Migration note

This package does not depend on `@ledgerhq/wallet-api-exchange-module`. It
keeps a copy of the wire types it needs. `@ledgerhq/devices` is an npm
dependency for the `DeviceModelId` type only. Pending confirmation that the
monorepo layers may depend on published packages as ordinary npm dependencies.
