---
"@shared/api-services": minor
"@domain/api-swap": minor
"ledger-live-desktop": minor
"live-mobile": minor
"@ledgerhq/wallet-cli": minor
---

Move the swap RTK Query base (`swapApi`, `swapService`, `swapApiExtra`) from `@shared/api-services` to `@domain/api-swap`. The reducer path stays `swapApi`. `@shared/api-services` now exports `isFunction` and `mustBeAFunction`.
