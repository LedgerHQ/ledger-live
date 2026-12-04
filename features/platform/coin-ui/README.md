# @features/platform-coin-ui

> [!CAUTION]
> **Status: UNSTABLE.** New package, the first family (Tron) adopts it, then the others one slot at a time.

The one contract between a coin family's UI and the screens that host it, for Desktop and Mobile. A slot receives `{ accountUUID, tokenId? }` (`CoinUIAccountProps`), ids, primitives and callbacks, never a legacy `Account`, `Operation`, `Transaction`, `Currency`, `Unit`, `Device`, app step props, `dispatch` or a navigation object.

```mermaid
flowchart TB
  contract["features/platform/coin-ui: CoinUI, CoinUIHost, middleware"]
  family["features/flow/coin-ui-family: createFamilyCoinUI(), .web and .native slots"]
  kind["domain/entity/account-family-family: data no generic entity holds"]
  app["apps: loaders, host, adapter to the legacy slots"]
  family --> contract
  family --> kind
  app --> contract
  app -->|"import()"| family
```

## Surfaces

A family fills a `CoinUI`, nested by UI concept and not by legacy slot name. Add a slot when a family moves it.

- `accountDetail`: balance summary and header, sub header, earn banner, delegations, pending transfer proposals, token list.
- `accountActions`: `useAccountActions` returns platform-neutral `CoinUIAction`s that each app maps to its own button or menu type; an optional `tracking: { event, properties }` is the event the press sends, none by default.
- `receive`: `addressConfig` (the receive screen config, as `@features/flow-receive` reads it, without the legacy account).

Every legacy slot with its surface slot and status is in [docs/slots.md](./docs/slots.md).

## Host

`CoinUIHost` is what only the app can do: format an amount in the user's unit, discreet mode, the earn wording, address explorer, whether earning is offered, and `useNavigate` (`earn`, `earnProvider`, `receive`, `send` intents). The app gives `createCoinUIMiddleware` a `loadHost: () => import(...)`, so the store module never imports the host (and its navigation and device UI): the host loads with the first family request, and a slot reads it with `useCoinUIHost()`, which suspends while it loads like `useCoinUI` and throws a `CoinUIHostMissingError` without the middleware. Analytics stay in the family package: the host only navigates. A family package declares an extra host only for family data (Tron's Super Representatives).

## Lazy loading

`createCoinUIMiddleware({ loaders, loadHost })` is installed once in the app store, like `createAppConfigMiddleware`. It takes one `() => import(...)` per family and one for the host, caches each promise, retries a failed chunk, and answers `useCoinUI(family)` and `useCoinUIHost()` from `dispatch` without the request reaching the reducers; `preloadCoinUI(family)` starts a load early. `useCoinUI` reads the promise with `use()`: it suspends while the family loads and returns `{}` without the middleware, without a family or for an unregistered family, so a host renders a slot only when it exists. A host wraps what it renders from `useCoinUI` in `CoinUIErrorBoundary`: a failed load of a family or of the host renders nothing, and the next mount loads it again.

Rules of hooks: a host calls a slot hook (`useAccountActions`) from a component rendered once the family is resolved, so the hook set is stable per mount. A hook slot takes `props: CoinUIAccountProps | undefined` and returns an empty result while it is `undefined`, so a host calls it unconditionally.

## Migrate a family

1. Create `features/flow/coin-ui-<family>` with `create<Family>CoinUI(host?)` returning a `CoinUI`, and write the slots in `.web` and `.native` files (Lumen).
2. Add `domain/entity/account-family-<family>` only for data no generic entity holds, as a kind served by FullSync.
3. Register a loader per app: Desktop in `apps/ledger-live-desktop/src/renderer/families/coinUI/coinUILoaders.ts` (the store reads it from the `~/renderer/families` contract); Mobile by adding `src/families/<family>/coinUI.ts` with the family's `CoinUI` as default export, which `scripts/sync-families-dispatch.mjs` turns into a lazy entry of `src/generated/coinUILoaders.ts`.
4. Desktop: spread `toLegacyFamily(familyUI)` in the family's legacy entry, `{ ...legacySlots, ...toLegacyFamily(familyUI) }`. Generic hosts are not touched.
5. Delete the legacy views the slots replace.

`toLegacyFamily` cannot produce `BalanceHeader`: Desktop has no such slot. Desktop's legacy family entry imports the family UI inside its own lazy chunk, so the coin-ui loaders are the path for hosts calling `useCoinUI` directly (Mobile).

## What waits

Slots that need a legacy `Transaction` (send, confirm fields) wait on the send capability, and so do the add asset, manage assets and receive gate actions: opening a token, trustline or activation is a transaction. Slots that need an `Operation` (operation details) wait on the operation entity. The legacy account page and the legacy receive modal steps keep the legacy contract. See [docs/slots.md](./docs/slots.md).
