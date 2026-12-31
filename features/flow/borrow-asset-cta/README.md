# @features/flow-borrow-asset-cta

> [!CAUTION]
> **Status: UNSTABLE**. New package, in active development.

The Borrow CTA on the asset page of Ledger Wallet desktop and mobile. It shows when the user holds
a positive balance of a Borrow collateral or a borrowable stablecoin, and opens the Borrow deposit
flow for that currency. The rules come from `@features/platform-borrow`.

## Exports

| Export | Description |
| --- | --- |
| `BorrowAssetCta` | The section and its card. Renders nothing without a target. Its view is split in `.web` / `.native` |
| `BorrowAssetCtaProps` | `{ fundedCurrencyTickers, page, onOpenBorrow }` |

`fundedCurrencyTickers` maps each currency id the user holds with a positive balance to its
ticker. The loan title shows the ticker of the targeted currency, not of the asset group.
`onOpenBorrow(entry)` receives the `BorrowEntry` from `getBorrowAssetEntry`.

## Feature flags

Both must be enabled: `ptxBorrowLiveApp` and `borrowMarkets`. The `borrowMarkets` params give the
collateral and loan currencies.

## Analytics

| Event | When | Properties |
| --- | --- | --- |
| `banner_impression` | Once per target, on mount | `banner: "borrow_asset_cta"`, `flow`, `page`, `currency`, `role` |
| `button_clicked` | Card press, before `onOpenBorrow` | `button: "borrow_asset_cta"`, `flow`, `page`, `currency`, `role` |

## Test ids

`asset-detail-borrow-cta` on the section, `asset-detail-borrow-cta-title` on the card title and
`asset-detail-borrow-cta-button` on the action, used by the desktop and mobile e2e page objects.

## Wording

`portfolio.borrowEntry.*`, shared with the portfolio Borrow entry, and `borrowAssetCta.loanTitle`,
in each app catalog.

## Usage

```tsx
import { BorrowAssetCta } from "@features/flow-borrow-asset-cta";

<BorrowAssetCta
  fundedCurrencyTickers={fundedCurrencyTickers}
  page="Asset"
  onOpenBorrow={openBorrow}
/>;
```

Navigation, the `openId` and, on desktop, the `returnTo` path stay in each app.
