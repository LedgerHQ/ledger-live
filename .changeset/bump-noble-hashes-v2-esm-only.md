---
"@ledgerhq/hw-app-aptos": major
"@ledgerhq/hw-app-btc": major
"@ledgerhq/hw-app-tezos": major
"@ledgerhq/coin-bitcoin": major
"@ledgerhq/coin-internet_computer": major
"@ledgerhq/coin-zcash": major
---

Bump `@noble/hashes` to 2.5.0 (ESM-only) and use the `.js` subpaths. CommonJS consumers of these packages now need synchronous `require(esm)`, enabled by default from Node 20.19 on the 20.x line and Node 22.12 on the 22.x line (Node 21 and 22.0–22.11 are not supported), or an ESM-capable bundler.
