# @features/platform-borrow

> [!CAUTION]
> **Status: UNSTABLE**. New package, in active development.

Borrow business rules shared by Ledger Wallet Desktop and Mobile. No React:
`@features/flow-borrow-asset-cta` renders the asset page CTA, and the apps keep the navigation and
the Borrow screen. Currency ids are `CryptoOrTokenCurrencyId` values from
`@domain/entity-currency`, the only runtime dependency. Every export is a pure function except
`createBorrowOpenId` and `createBorrowEntryOpenId`, which share a per-process counter.

## Exports

- `resolveBorrowAssetTarget({ markets, fundedCurrencyIds })`: the Borrow role (`collateral` or
  `loan`) an asset page shows, from the `borrowMarkets` flag params and the currency ids the user
  holds with a positive balance. The `@features/flow-borrow-asset-cta` CTA calls it, then
  `getBorrowAssetEntry` on press.
- `getBorrowAssetEntry(target)` and `getBorrowDeeplinkEntry(query)`: the `BorrowEntry` the host
  puts in its navigation state when it opens the Borrow live app from an asset page or from
  `ledgerlive://borrow`. A deep link query is untrusted: only `intent=deposit`,
  `collateralCurrencyId` and `loanCurrencyId` are kept, and `source` is always set by the host.
  Other params, such as `action=go-back`, are dropped.
- `parseBorrowEntry(state)`: reads an entry back from navigation state.
- `getBorrowWebviewInputs(entry, hostInputs)`: the Borrow webview inputs. A deposit entry adds
  `intent`, `source` and the currency id; the host inputs always win.
- `createBorrowOpenId()`, `createBorrowEntryOpenId(entry)` and `resolveBorrowSession(current,
  state)`: when an opening restarts the live app. The host puts an `openId` in its navigation state
  for a deposit entry or an asset page CTA press, and only a new `openId` starts a new session. A
  link without deposit intent carries none, so it keeps the open session.

## Live app contract

The Borrow live app receives these URL params:

| Param | Values |
| --- | --- |
| `intent` | `deposit` |
| `collateralCurrencyId` | Ledger currency id of the collateral, e.g. `ethereum/erc20/wrapped_bitcoin` |
| `loanCurrencyId` | Ledger currency id of the borrowed stablecoin, e.g. `ethereum/erc20/usd__coin` |
| `source` | `asset_page` or `deeplink` |

A Borrow entry without `intent=deposit` adds no param, so the live app opens at its root.

The live app goes back through the `custom.navigate` wallet-api method (`action: "go-back"`), not
through a deep link.
