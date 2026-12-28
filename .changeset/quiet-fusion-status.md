---
"@ledgerhq/wallet-cli": minor
"@ledgerhq/live-common": minor
---

Fix `swap status` returning unknown for 1inch Fusion orders: pass the order's network with the new `--network` option. `getSwapStatuses` accepts `throwOnFusionError` so the CLI fails instead of reporting a swap as pending when the Fusion lookup fails
