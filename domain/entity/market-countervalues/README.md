# @domain/entity-market-countervalues

> [!CAUTION]
> **Status: UNSTABLE** — API may change.

Domain entity for **countervalues**: the rate state the apps hold, and the pure logic over it.

A countervalue is what an amount of one currency is worth in another. This package owns the shape
of the rates once they have been fetched, and every computation that reads them. It knows nothing
about the network, React or accounts: fetching lives in `@domain/api-market-countervalues`, and
turning accounts into pairs to track lives in the app layer.

- `schema.ts` — the Zod schemas. `CounterValuesState` and its serialized twin
  `CounterValuesStateRaw`, `RateMap`, `TrackingPair`, `CountervaluesSettings`,
  `PairRateMapCache` and `RateMapStats`. Also the two branded strings: `CounterValueApiId`, the id
  `inferCurrencyAPIID` gives a currency, and `CounterValuePairKey`, the key `pairId` gives a pair.
  A currency id or a plain string is refused where either is expected: get one from those helpers,
  or parse it with its schema at a boundary (a fixture, a storage key).
- `types.ts` — the types inferred from them.
- `helpers.ts` — `pairId`, the `YYYY-MM-DD` / `YYYY-MM-DDTHH` date keys the rate maps are keyed by,
  `magFromTo` and `inferCurrencyAPIID`.
- `logic.ts` — `calculate` and `calculateMany`, the `lenseRate*` lookups, `initialState`,
  `importCountervalues` / `exportCountervalues`, the tracking-pair resolution, and `applyRatePatches`,
  which folds freshly fetched rates into the state.
- `slice.ts` — the rates slice (`countervaluesRatesSlice`) and its actions `setCountervaluesState`
  (`countervaluesRates/set`) and `wipeCountervalues` (`countervaluesRates/wipe`).
  `@features/platform-market-countervalues` mounts it inside the store's `countervalues` key and
  owns the selectors. A stored state is frozen shallowly
  only: immer's deep freeze would walk every rate entry on each load. Nothing writes into a stored
  state, because `applyRatePatches` copies each `Map` it patches.

Currencies come from `@domain/entity-currency`; only `type`, `id`, `ticker` and
`units[0].magnitude` are ever read.

## `./mock`

`@domain/entity-market-countervalues/mock` holds the reference rate table the mock countervalues
API derives its answers from. It is a fixture, deliberately outside the barrel.
