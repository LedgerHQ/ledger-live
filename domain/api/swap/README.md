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

`@ledgerhq/wallet-api-exchange-module` is a published package supplying the
wallet-api wire contract (`QuotesInput`, `ProviderErrorCodes`). It is the one
`@ledgerhq/*` dependency here, and it is type-only apart from the
`ProviderErrorCodes` enum. Pending confirmation that the monorepo layers may depend
on published packages as ordinary npm dependencies.
