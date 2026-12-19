# @domain/api-account-data

> [!CAUTION]
> **Status: STABLE** — Production-ready; API is considered stable.

The source contract, the router that picks a source per account, and the thunks that read into the slices.

- `AccountDataSource`: an `id`, a pure synchronous `supports(descriptor, kind)`, the descriptor `purposes` it serves (`account` by default), and per kind a single reader under `read` or a batch reader under `readBatch` (with both, `readBatch` is always used). Optional `maxBatchSize` and `concurrency`.
- `createAccountDataRouter(sources, { concurrency })`: `read(kind, descriptor, { query, sourceId, cursor })`. The first ranked source with a reader for the kind that supports the account answers; reads of one tick are batched per source. `addSource(source, { first })` ranks a source loaded on demand last, or first to take over accounts another source serves (or in place of the one sharing its id), and returns its remover. `sourcesFor(descriptor)` lists, in rank order, the sources serving the descriptor's purpose, for the source capabilities other than reads to route on the same ranking: ask it on each use (runtime sources come and go) and check the capability's own support, since `supports` is per read kind.
- `accountDataExtra(sources)`: the router as the `accountData` entry of the thunk `extraArgument`.
- `addAccountDataSource(source, { first })`: a thunk adding a source to the store's router, for a devtool that cannot reach the app's setup.
- `subscribeToAccountData(kind, descriptor, onChange)` observes changes from sources that implement a subscription for that kind and returns a cleanup function when available.
- `fetchAccountData(kind, descriptor, { query, maxAge })` and `fetchMoreAccountData(kind, descriptor, { query })`: head read and next page, guarded by freshness and by the read in flight.
- `NoAccountDataSourceError`, `AccountDataRouterMissingError`.
- `AccountDataNotServedError`: a source rejects one account with it to hand the account to the next ranked source (not on a next page, whose cursor belongs to one source).
- `./testing`: two toy kinds (`counter`, `feed`) and a store, for the tests of other packages.

See [the account data layer](../../../docs/account-models/data-layer.md) for the read flow and how to add a source.
