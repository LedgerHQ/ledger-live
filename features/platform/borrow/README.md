# @features/platform-borrow

> [!CAUTION]
> **Status: UNSTABLE**. New package, in active development.

Pure Borrow business rules shared by Ledger Wallet Desktop and Mobile. No React, no runtime
dependency: the apps keep the flag reads, the navigation and the UI.

## Exports

- `resolveBorrowAssetTarget({ markets, fundedCurrencyIds })`: the Borrow role (`collateral` or
  `loan`) an asset page shows, from the `borrowMarkets` flag params and the currency ids the user
  holds with a positive balance. `normalizeBorrowMarkets` and `getBorrowAssetRole` are the building
  blocks.
- `getBorrowAssetEntry(target)` and `getBorrowDeeplinkEntry(query)`: the `BorrowEntry` the host
  puts in its navigation state when it opens the Borrow live app from an asset page or from
  `ledgerlive://borrow`. A deep link query is untrusted: only `intent=deposit`,
  `collateralCurrencyId` and `loanCurrencyId` are kept, and `source` is always set by the host.
- `parseBorrowEntry(state)`: reads an entry back from navigation state.
- `getBorrowWebviewInputs(entry, hostInputs)`: the Borrow webview inputs. A deposit entry adds
  `intent`, `source` and the currency id; the host inputs always win.

## Live app contract

The Borrow live app receives these URL params:

| Param | Values |
| --- | --- |
| `intent` | `deposit` |
| `collateralCurrencyId` | Ledger currency id of the collateral, e.g. `ethereum/erc20/wrapped_bitcoin` |
| `loanCurrencyId` | Ledger currency id of the borrowed stablecoin, e.g. `ethereum/erc20/usd__coin` |
| `source` | `asset_page` or `deeplink` |

A Borrow entry without `intent=deposit` adds no param, so the live app opens at its root.
