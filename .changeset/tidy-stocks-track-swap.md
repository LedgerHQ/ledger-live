---
"@ledgerhq/wallet-api-exchange-module": minor
"@ledgerhq/live-common": minor
"ledger-live-desktop": minor
"live-mobile": minor
---

Forward swap currency categories to the swap success screen analytics

- add optional `sourceCurrencyCategory` / `targetCurrencyCategory` to `custom.exchange.swap`
- send them on the desktop and mobile swap success `TrackScreen`
