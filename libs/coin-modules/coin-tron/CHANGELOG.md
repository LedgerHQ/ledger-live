# @ledgerhq/coin-tron

## 10.9.0-next.0

### Minor Changes

- [#25519](https://github.com/LedgerHQ/ledger-live/pull/25519) [`8f2976d`](https://github.com/LedgerHQ/ledger-live/commit/8f2976de42a3ffee1275a81414e17c49b670b4cf) Thanks [@jcchevalier-ledger](https://github.com/jcchevalier-ledger)! - Report in `getBlock` the TRX and TRC10 a smart contract call moves besides its own transfer: the value its sender attaches (`call_value`, `call_token_value`, a created contract's endowment), as a transfer to the contract, and the value the contracts move during a successful transaction (internal transactions), as transfers between them and their recipients

- [#26414](https://github.com/LedgerHQ/ledger-live/pull/26414) [`e4401fc`](https://github.com/LedgerHQ/ledger-live/commit/e4401fc0e3c83373b978dfbcbf00d00ba93cbc65) Thanks [@amaslakov](https://github.com/amaslakov)! - Quote, order and price a Tronify energy rent paid in TRX, off unless coin-config enables it

- [#26640](https://github.com/LedgerHQ/ledger-live/pull/26640) [`f4265ce`](https://github.com/LedgerHQ/ledger-live/commit/f4265ce36bb20db7de25208a4445973119d7cafb) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Bump ts-libs packages (`@ledgerhq/domain-service` 1.10.2, `@ledgerhq/evm-tools` 2.1.2, `@ledgerhq/hw-ledger-key-ring-protocol` 1.2.1, `@ledgerhq/ledger-key-ring-protocol` 1.4.0), `axios` to 1.22.0 and `@noble/curves` to 2.5.0.

- [#26440](https://github.com/LedgerHQ/ledger-live/pull/26440) [`69f2402`](https://github.com/LedgerHQ/ledger-live/commit/69f240250506704b47a677bcf0141d7b347a10a2) Thanks [@amaslakov](https://github.com/amaslakov)! - Add a Tronify fee option paid in TRX, and let the sponsored send API take a fee option id

- [#26532](https://github.com/LedgerHQ/ledger-live/pull/26532) [`a79165b`](https://github.com/LedgerHQ/ledger-live/commit/a79165b0cc3ab7ec6287777d70bb58466745c2a6) Thanks [@amaslakov](https://github.com/amaslakov)! - Verify a Tronify rent paid in TRX before signing it

## 10.8.0

### Minor Changes

- [#25185](https://github.com/LedgerHQ/ledger-live/pull/25185) [`7ff19e7`](https://github.com/LedgerHQ/ledger-live/commit/7ff19e76a0aca141144faeb3e729558dde2447a0) Thanks [@koda-apps](https://github.com/apps/koda-apps)! - Report the native fee asset of each fee

- [#25944](https://github.com/LedgerHQ/ledger-live/pull/25944) [`63a262f`](https://github.com/LedgerHQ/ledger-live/commit/63a262f24c37436d9079a87683657242e46743c4) Thanks [@ishaba](https://github.com/ishaba)! - Check Tronify eligibility once per Send session and offer the sponsored fee only to eligible users

## 10.8.0-next.0

### Minor Changes

- [#25185](https://github.com/LedgerHQ/ledger-live/pull/25185) [`7ff19e7`](https://github.com/LedgerHQ/ledger-live/commit/7ff19e76a0aca141144faeb3e729558dde2447a0) Thanks [@koda-apps](https://github.com/apps/koda-apps)! - Report the native fee asset of each fee

- [#25944](https://github.com/LedgerHQ/ledger-live/pull/25944) [`63a262f`](https://github.com/LedgerHQ/ledger-live/commit/63a262f24c37436d9079a87683657242e46743c4) Thanks [@ishaba](https://github.com/ishaba)! - Check Tronify eligibility once per Send session and offer the sponsored fee only to eligible users

## 10.7.0

### Minor Changes

- [#25862](https://github.com/LedgerHQ/ledger-live/pull/25862) [`f864ead`](https://github.com/LedgerHQ/ledger-live/commit/f864ead9bc4b173305b1ee5145248959b223e6af) Thanks [@ishaba](https://github.com/ishaba)! - Add a Tronify eligibility check to the sponsored send API

## 10.7.0-next.0

### Minor Changes

- [#25862](https://github.com/LedgerHQ/ledger-live/pull/25862) [`f864ead`](https://github.com/LedgerHQ/ledger-live/commit/f864ead9bc4b173305b1ee5145248959b223e6af) Thanks [@ishaba](https://github.com/ishaba)! - Add a Tronify eligibility check to the sponsored send API

## 10.6.0

### Minor Changes

- [#25582](https://github.com/LedgerHQ/ledger-live/pull/25582) [`44c63d1`](https://github.com/LedgerHQ/ledger-live/commit/44c63d1ed48ea109d1d7328553f29cef9cd52653) Thanks [@qperrot](https://github.com/qperrot)! - Show a failed token transfer as a failed send of its attempted amount, without moving the token balance history

- [#25316](https://github.com/LedgerHQ/ledger-live/pull/25316) [`b5dfc59`](https://github.com/LedgerHQ/ledger-live/commit/b5dfc59ec046e0daca132e41002413a9fc0415d4) Thanks [@ishaba](https://github.com/ishaba)! - Sum TRC20 transfers of one token in one direction within a transaction so none is lost

- [#25313](https://github.com/LedgerHQ/ledger-live/pull/25313) [`d735125`](https://github.com/LedgerHQ/ledger-live/commit/d73512533b0b2e31337953877db54b735e725de5) Thanks [@ishaba](https://github.com/ishaba)! - Time out and retry TronGrid POSTs except broadcasts, and fail the history listing when the minHeight block lookup fails instead of restarting from zero

- [#25284](https://github.com/LedgerHQ/ledger-live/pull/25284) [`a376ffb`](https://github.com/LedgerHQ/ledger-live/commit/a376ffb073b8cebd8d59da988e21361f17d73a70) Thanks [@renovate-operator-ledger](https://github.com/apps/renovate-operator-ledger)! - fix(deps): update dependency tronweb to v6.5.2

  - Updated `tronweb` to `6.5.2`

- [#25294](https://github.com/LedgerHQ/ledger-live/pull/25294) [`5f2a864`](https://github.com/LedgerHQ/ledger-live/commit/5f2a8649a328cc929e823586b124d5a96d0cae42) Thanks [@ishaba](https://github.com/ishaba)! - Fix the operation history walk stopping early and dropping older operations

## 10.6.0-next.0

### Minor Changes

- [#25582](https://github.com/LedgerHQ/ledger-live/pull/25582) [`44c63d1`](https://github.com/LedgerHQ/ledger-live/commit/44c63d1ed48ea109d1d7328553f29cef9cd52653) Thanks [@qperrot](https://github.com/qperrot)! - Show a failed token transfer as a failed send of its attempted amount, without moving the token balance history

- [#25316](https://github.com/LedgerHQ/ledger-live/pull/25316) [`b5dfc59`](https://github.com/LedgerHQ/ledger-live/commit/b5dfc59ec046e0daca132e41002413a9fc0415d4) Thanks [@ishaba](https://github.com/ishaba)! - Sum TRC20 transfers of one token in one direction within a transaction so none is lost

- [#25313](https://github.com/LedgerHQ/ledger-live/pull/25313) [`d735125`](https://github.com/LedgerHQ/ledger-live/commit/d73512533b0b2e31337953877db54b735e725de5) Thanks [@ishaba](https://github.com/ishaba)! - Time out and retry TronGrid POSTs except broadcasts, and fail the history listing when the minHeight block lookup fails instead of restarting from zero

- [#25284](https://github.com/LedgerHQ/ledger-live/pull/25284) [`a376ffb`](https://github.com/LedgerHQ/ledger-live/commit/a376ffb073b8cebd8d59da988e21361f17d73a70) Thanks [@renovate-operator-ledger](https://github.com/apps/renovate-operator-ledger)! - fix(deps): update dependency tronweb to v6.5.2

  - Updated `tronweb` to `6.5.2`

- [#25294](https://github.com/LedgerHQ/ledger-live/pull/25294) [`5f2a864`](https://github.com/LedgerHQ/ledger-live/commit/5f2a8649a328cc929e823586b124d5a96d0cae42) Thanks [@ishaba](https://github.com/ishaba)! - Fix the operation history walk stopping early and dropping older operations

## 10.5.0

### Minor Changes

- [#25179](https://github.com/LedgerHQ/ledger-live/pull/25179) [`347dbb6`](https://github.com/LedgerHQ/ledger-live/commit/347dbb6c160a61827cfe69b7568426399ee56ae0) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Bump ts-libs packages (`@ledgerhq/live-network` 3.4.1, `@ledgerhq/ledger-key-ring-protocol` 1.2.2, `@ledgerhq/domain-service` 1.10.1, `@ledgerhq/evm-tools` 2.1.1), `axios` to 1.21.1 and `ws` to 8.23.0.

- [#25041](https://github.com/LedgerHQ/ledger-live/pull/25041) [`68769c3`](https://github.com/LedgerHQ/ledger-live/commit/68769c30208d8acedaef8a5c351a71b8cbb32f3f) Thanks [@lysyi3m](https://github.com/lysyi3m)! - Reject a signed energy-rent payment that is not signed by its owner key, or whose signature the network would refuse

- [#24639](https://github.com/LedgerHQ/ledger-live/pull/24639) [`a36827d`](https://github.com/LedgerHQ/ledger-live/commit/a36827d7be2d435960eb1689e9ffda6a5736d6b0) Thanks [@ishaba](https://github.com/ishaba)! - Tronify: say the energy delivery may take up to 2 minutes, and link to the provider terms without a source flag

## 10.5.0-next.0

### Minor Changes

- [#25179](https://github.com/LedgerHQ/ledger-live/pull/25179) [`347dbb6`](https://github.com/LedgerHQ/ledger-live/commit/347dbb6c160a61827cfe69b7568426399ee56ae0) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Bump ts-libs packages (`@ledgerhq/live-network` 3.4.1, `@ledgerhq/ledger-key-ring-protocol` 1.2.2, `@ledgerhq/domain-service` 1.10.1, `@ledgerhq/evm-tools` 2.1.1), `axios` to 1.21.1 and `ws` to 8.23.0.

- [#25041](https://github.com/LedgerHQ/ledger-live/pull/25041) [`68769c3`](https://github.com/LedgerHQ/ledger-live/commit/68769c30208d8acedaef8a5c351a71b8cbb32f3f) Thanks [@lysyi3m](https://github.com/lysyi3m)! - Reject a signed energy-rent payment that is not signed by its owner key, or whose signature the network would refuse

- [#24639](https://github.com/LedgerHQ/ledger-live/pull/24639) [`a36827d`](https://github.com/LedgerHQ/ledger-live/commit/a36827d7be2d435960eb1689e9ffda6a5736d6b0) Thanks [@ishaba](https://github.com/ishaba)! - Tronify: say the energy delivery may take up to 2 minutes, and link to the provider terms without a source flag

## 10.4.0

### Minor Changes

- [#24488](https://github.com/LedgerHQ/ledger-live/pull/24488) [`3835bab`](https://github.com/LedgerHQ/ledger-live/commit/3835babeb6da9775f5750a2219f480a5422269ab) Thanks [@gre-ledger](https://github.com/gre-ledger)! - chore: upgrade bs58 to 6.0.0 and bs58check to 4.0.0, drop @types/bs58 and @types/bs58check

- [#24373](https://github.com/LedgerHQ/ledger-live/pull/24373) [`6ab5a87`](https://github.com/LedgerHQ/ledger-live/commit/6ab5a87d796726b2fc38b34862209abf82521f72) Thanks [@francois-guerin-ledger](https://github.com/francois-guerin-ledger)! - Export the default coin configs from each coin package and wrap them in `ledger-live-common` (ADR-063). `coin-celo` and `coin-cosmos` replace their `celoConfig` and `cosmosConfig` exports, which wrapped the defaults in `ConfigInfo`, with plain typed `celoDefaults` and `cosmosDefaults`; their `features` now use the `status` key instead of `type`, Desmos gets the active status it was missing, and Gonka defaults to a minimum gas price of 1 ngonka

- [#23539](https://github.com/LedgerHQ/ledger-live/pull/23539) [`310127f`](https://github.com/LedgerHQ/ledger-live/commit/310127f2b7fbc19eba7b2e45bd1d6467e447e84e) Thanks [@ishaba](https://github.com/ishaba)! - Show the energy provider's terms on the Tronify rent signature step, which the user accepts by signing, and align the rent, polling and transfer step copy with the validated wording

- [#24522](https://github.com/LedgerHQ/ledger-live/pull/24522) [`e67063f`](https://github.com/LedgerHQ/ledger-live/commit/e67063fc1fdb96c419c42a452433870b588f201e) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Import bignumber.js through its default export, the form bignumber.js 11 types support

- [#24264](https://github.com/LedgerHQ/ledger-live/pull/24264) [`92d7620`](https://github.com/LedgerHQ/ledger-live/commit/92d7620ee6f6f3861fc856b61d29372e6b963843) Thanks [@jnicoulaud-ledger](https://github.com/jnicoulaud-ledger)! - getBlock reads TRC20 transfers from the Transfer events of every smart contract call (swaps, transferFrom, payouts, airdrops) and maps approve() calls to an APPROVE operation (BACK-11822)

## 10.4.0-next.0

### Minor Changes

- [#24488](https://github.com/LedgerHQ/ledger-live/pull/24488) [`3835bab`](https://github.com/LedgerHQ/ledger-live/commit/3835babeb6da9775f5750a2219f480a5422269ab) Thanks [@gre-ledger](https://github.com/gre-ledger)! - chore: upgrade bs58 to 6.0.0 and bs58check to 4.0.0, drop @types/bs58 and @types/bs58check

- [#24373](https://github.com/LedgerHQ/ledger-live/pull/24373) [`6ab5a87`](https://github.com/LedgerHQ/ledger-live/commit/6ab5a87d796726b2fc38b34862209abf82521f72) Thanks [@francois-guerin-ledger](https://github.com/francois-guerin-ledger)! - Export the default coin configs from each coin package and wrap them in `ledger-live-common` (ADR-063). `coin-celo` and `coin-cosmos` replace their `celoConfig` and `cosmosConfig` exports, which wrapped the defaults in `ConfigInfo`, with plain typed `celoDefaults` and `cosmosDefaults`; their `features` now use the `status` key instead of `type`, Desmos gets the active status it was missing, and Gonka defaults to a minimum gas price of 1 ngonka

- [#23539](https://github.com/LedgerHQ/ledger-live/pull/23539) [`310127f`](https://github.com/LedgerHQ/ledger-live/commit/310127f2b7fbc19eba7b2e45bd1d6467e447e84e) Thanks [@ishaba](https://github.com/ishaba)! - Show the energy provider's terms on the Tronify rent signature step, which the user accepts by signing, and align the rent, polling and transfer step copy with the validated wording

- [#24522](https://github.com/LedgerHQ/ledger-live/pull/24522) [`e67063f`](https://github.com/LedgerHQ/ledger-live/commit/e67063fc1fdb96c419c42a452433870b588f201e) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Import bignumber.js through its default export, the form bignumber.js 11 types support

- [#24264](https://github.com/LedgerHQ/ledger-live/pull/24264) [`92d7620`](https://github.com/LedgerHQ/ledger-live/commit/92d7620ee6f6f3861fc856b61d29372e6b963843) Thanks [@jnicoulaud-ledger](https://github.com/jnicoulaud-ledger)! - getBlock reads TRC20 transfers from the Transfer events of every smart contract call (swaps, transferFrom, payouts, airdrops) and maps approve() calls to an APPROVE operation (BACK-11822)

## 10.3.0

### Minor Changes

- [#23806](https://github.com/LedgerHQ/ledger-live/pull/23806) [`b947ef4`](https://github.com/LedgerHQ/ledger-live/commit/b947ef485dc1351050f14610ba9bf7054717252a) Thanks [@live-github-bot](https://github.com/apps/live-github-bot)! - Update coin modules dependencies (coin-module-framework 11, coin-evm, coin-hypercore, coin-stellar, coin-tezos, coin-xrp)

## 10.3.0-next.0

### Minor Changes

- [#23806](https://github.com/LedgerHQ/ledger-live/pull/23806) [`b947ef4`](https://github.com/LedgerHQ/ledger-live/commit/b947ef485dc1351050f14610ba9bf7054717252a) Thanks [@live-github-bot](https://github.com/apps/live-github-bot)! - Update coin modules dependencies (coin-module-framework 11, coin-evm, coin-hypercore, coin-stellar, coin-tezos, coin-xrp)

## 10.2.0

### Minor Changes

- [#23846](https://github.com/LedgerHQ/ledger-live/pull/23846) [`29ae68a`](https://github.com/LedgerHQ/ledger-live/commit/29ae68a1ad2429a224106f355f35d1190c0f7359) Thanks [@gre-ledger](https://github.com/gre-ledger)! - fix: ship lib and lib-es in the npm tarballs again, which pnpm 11 dropped

- [#23527](https://github.com/LedgerHQ/ledger-live/pull/23527) [`a389665`](https://github.com/LedgerHQ/ledger-live/commit/a389665d6256a750f539ec54516f667cca1fb011) Thanks [@qperrot](https://github.com/qperrot)! - Stop setting name / unit on returned assets

## 10.2.0-next.0

### Minor Changes

- [#23846](https://github.com/LedgerHQ/ledger-live/pull/23846) [`29ae68a`](https://github.com/LedgerHQ/ledger-live/commit/29ae68a1ad2429a224106f355f35d1190c0f7359) Thanks [@gre-ledger](https://github.com/gre-ledger)! - fix: ship lib and lib-es in the npm tarballs again, which pnpm 11 dropped

- [#23527](https://github.com/LedgerHQ/ledger-live/pull/23527) [`a389665`](https://github.com/LedgerHQ/ledger-live/commit/a389665d6256a750f539ec54516f667cca1fb011) Thanks [@qperrot](https://github.com/qperrot)! - Stop setting name / unit on returned assets

## 10.1.0

### Minor Changes

- [#22760](https://github.com/LedgerHQ/ledger-live/pull/22760) [`abf8d33`](https://github.com/LedgerHQ/ledger-live/commit/abf8d33f65a4177d2ab8c727c2b53c2b4439c676) Thanks [@ishaba](https://github.com/ishaba)! - Pay the Tronify energy rent in USDT instead of TRX: coin-tron offers it on USDT transfers only and rejects a rent payment that stays valid past the delivery window, and the default Tron config points at the Ledger Tronify proxy.

- [#21731](https://github.com/LedgerHQ/ledger-live/pull/21731) [`99f7c87`](https://github.com/LedgerHQ/ledger-live/commit/99f7c87afc8029eca9bf574df03123bf07ca7810) Thanks [@ishaba](https://github.com/ishaba)! - feat(tron): sponsored-send energy-rent logic and the SponsoredCoinApi seam

- [#23026](https://github.com/LedgerHQ/ledger-live/pull/23026) [`ef32df5`](https://github.com/LedgerHQ/ledger-live/commit/ef32df54a788270d9d01e84f05868902e82ef3c0) Thanks [@amaslakov](https://github.com/amaslakov)! - Check the Tronify rent payment before signing: it must pay an address from the remote `paymentAddresses` list (the option stays hidden without one) and cost at most the fee approved on Review plus `rentPriceMargin` (5%), capped at `maxRentAmount` (10 USDT); `buildEnergyRentRequest` now takes that approved fee.

- [#23112](https://github.com/LedgerHQ/ledger-live/pull/23112) [`7f0d867`](https://github.com/LedgerHQ/ledger-live/commit/7f0d867cc9f8715b9244979e42a035babe43d2ab) Thanks [@amaslakov](https://github.com/amaslakov)! - Harden the Tronify rent payment: Retry stays locked until a payment that may still land has expired, a rent price rise is shown and must be accepted before ordering again, a signed payment about to expire is refused before broadcast, and the unreachable contract-data failure is removed.

- [#23110](https://github.com/LedgerHQ/ledger-live/pull/23110) [`3ac5d88`](https://github.com/LedgerHQ/ledger-live/commit/3ac5d880557971ef69834eeccbdef83d381cd801) Thanks [@jnicoulaud-ledger](https://github.com/jnicoulaud-ledger)! - fix(coin-tron): surface TronGrid error messages instead of empty or querystring-encoded ones

## 10.1.0-next.0

### Minor Changes

- [#22760](https://github.com/LedgerHQ/ledger-live/pull/22760) [`abf8d33`](https://github.com/LedgerHQ/ledger-live/commit/abf8d33f65a4177d2ab8c727c2b53c2b4439c676) Thanks [@ishaba](https://github.com/ishaba)! - Pay the Tronify energy rent in USDT instead of TRX: coin-tron offers it on USDT transfers only and rejects a rent payment that stays valid past the delivery window, and the default Tron config points at the Ledger Tronify proxy.

- [#21731](https://github.com/LedgerHQ/ledger-live/pull/21731) [`99f7c87`](https://github.com/LedgerHQ/ledger-live/commit/99f7c87afc8029eca9bf574df03123bf07ca7810) Thanks [@ishaba](https://github.com/ishaba)! - feat(tron): sponsored-send energy-rent logic and the SponsoredCoinApi seam

- [#23026](https://github.com/LedgerHQ/ledger-live/pull/23026) [`ef32df5`](https://github.com/LedgerHQ/ledger-live/commit/ef32df54a788270d9d01e84f05868902e82ef3c0) Thanks [@amaslakov](https://github.com/amaslakov)! - Check the Tronify rent payment before signing: it must pay an address from the remote `paymentAddresses` list (the option stays hidden without one) and cost at most the fee approved on Review plus `rentPriceMargin` (5%), capped at `maxRentAmount` (10 USDT); `buildEnergyRentRequest` now takes that approved fee.

- [#23112](https://github.com/LedgerHQ/ledger-live/pull/23112) [`7f0d867`](https://github.com/LedgerHQ/ledger-live/commit/7f0d867cc9f8715b9244979e42a035babe43d2ab) Thanks [@amaslakov](https://github.com/amaslakov)! - Harden the Tronify rent payment: Retry stays locked until a payment that may still land has expired, a rent price rise is shown and must be accepted before ordering again, a signed payment about to expire is refused before broadcast, and the unreachable contract-data failure is removed.

- [#23110](https://github.com/LedgerHQ/ledger-live/pull/23110) [`3ac5d88`](https://github.com/LedgerHQ/ledger-live/commit/3ac5d880557971ef69834eeccbdef83d381cd801) Thanks [@jnicoulaud-ledger](https://github.com/jnicoulaud-ledger)! - fix(coin-tron): surface TronGrid error messages instead of empty or querystring-encoded ones

## 10.0.0

### Major Changes

- [#22227](https://github.com/LedgerHQ/ledger-live/pull/22227) [`2bc48af`](https://github.com/LedgerHQ/ledger-live/commit/2bc48af37bde7d5d66cba4f48dc186d06e4b08df) Thanks [@francois-guerin-ledger](https://github.com/francois-guerin-ledger)! - chore(coin-tron): remove stateful coin config

### Minor Changes

- [#22226](https://github.com/LedgerHQ/ledger-live/pull/22226) [`a503ca1`](https://github.com/LedgerHQ/ledger-live/commit/a503ca185ae15738cd8ec77949d0964baa8c679b) Thanks [@ishaba](https://github.com/ishaba)! - Fix broken TRC10 sends on Tron

  A TRC10 transfer is crafted with the token's numeric asset id (encoded into the
  TransferAssetContract `asset_name`), but the Tron family's `getAssetFromToken` returned the token's
  `contractAddress` — which, for a TRC10 token from CAL, is the issuer address, not the asset id. The
  crafted transfer then named a non-existent asset and the send failed. TRC10 now derives its asset
  reference from the token id (`tron/trc10/<id>`), mirroring `getTokenFromAsset`; TRC20 keeps using its
  contract address.

- [#22410](https://github.com/LedgerHQ/ledger-live/pull/22410) [`4efbefe`](https://github.com/LedgerHQ/ledger-live/commit/4efbefe6bf557124596a33f4a94849056953c391) Thanks [@YazhuEth](https://github.com/YazhuEth)! - chore: bump tronweb to 6.5.1 and @zondax/ledger-cosmos-js to 4.2.0, and drop their pnpmfile patches

- [#22026](https://github.com/LedgerHQ/ledger-live/pull/22026) [`88bae04`](https://github.com/LedgerHQ/ledger-live/commit/88bae04e2f7e7a3de8d55c340fe32b48e37bd78d) Thanks [@ishaba](https://github.com/ishaba)! - fix(coin-tron): take the TRC20 fee_limit from the estimate's ceiling

## 10.0.0-next.0

### Major Changes

- [#22227](https://github.com/LedgerHQ/ledger-live/pull/22227) [`2bc48af`](https://github.com/LedgerHQ/ledger-live/commit/2bc48af37bde7d5d66cba4f48dc186d06e4b08df) Thanks [@francois-guerin-ledger](https://github.com/francois-guerin-ledger)! - chore(coin-tron): remove stateful coin config

### Minor Changes

- [#22226](https://github.com/LedgerHQ/ledger-live/pull/22226) [`a503ca1`](https://github.com/LedgerHQ/ledger-live/commit/a503ca185ae15738cd8ec77949d0964baa8c679b) Thanks [@ishaba](https://github.com/ishaba)! - Fix broken TRC10 sends on Tron

  A TRC10 transfer is crafted with the token's numeric asset id (encoded into the
  TransferAssetContract `asset_name`), but the Tron family's `getAssetFromToken` returned the token's
  `contractAddress` — which, for a TRC10 token from CAL, is the issuer address, not the asset id. The
  crafted transfer then named a non-existent asset and the send failed. TRC10 now derives its asset
  reference from the token id (`tron/trc10/<id>`), mirroring `getTokenFromAsset`; TRC20 keeps using its
  contract address.

- [#22410](https://github.com/LedgerHQ/ledger-live/pull/22410) [`4efbefe`](https://github.com/LedgerHQ/ledger-live/commit/4efbefe6bf557124596a33f4a94849056953c391) Thanks [@YazhuEth](https://github.com/YazhuEth)! - chore: bump tronweb to 6.5.1 and @zondax/ledger-cosmos-js to 4.2.0, and drop their pnpmfile patches

- [#22026](https://github.com/LedgerHQ/ledger-live/pull/22026) [`88bae04`](https://github.com/LedgerHQ/ledger-live/commit/88bae04e2f7e7a3de8d55c340fe32b48e37bd78d) Thanks [@ishaba](https://github.com/ishaba)! - fix(coin-tron): take the TRC20 fee_limit from the estimate's ceiling

## 9.0.0

### Major Changes

- [#21897](https://github.com/LedgerHQ/ledger-live/pull/21897) [`3ad1c58`](https://github.com/LedgerHQ/ledger-live/commit/3ad1c58b2d2da192b8178e17c759a9d4e1558c4f) Thanks [@francois-guerin-ledger](https://github.com/francois-guerin-ledger)! - chore(coin-tron): promote `context.logger` and drop `@ledgerhq/logs` dependency

### Minor Changes

- [#22343](https://github.com/LedgerHQ/ledger-live/pull/22343) [`387619d`](https://github.com/LedgerHQ/ledger-live/commit/387619d7be17b3d7cd86031430769c6bb6638a68) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Drop the `documentation` doc-gen CLI: remove the `doc` script and `documentation` devDependency, and the related `micromark` patch in `.pnpmfile.cjs`

- [#22161](https://github.com/LedgerHQ/ledger-live/pull/22161) [`809cf40`](https://github.com/LedgerHQ/ledger-live/commit/809cf40a737cd79ee0da09fcc8c541955b11eb66) Thanks [@jnicoulaud-ledger](https://github.com/jnicoulaud-ledger)! - fix(tron): resolve the TRC20 contract address of a transfer minted by a contract creation

  A TRC20 minted from a contract's constructor was reported without its contract address: TronGrid
  has no `token_info` for a contract created in that very transaction, and a `CreateSmartContract`
  carries no `contract_address` parameter, so the operation shipped a `trc20` asset with no
  `assetReference`. Both `listOperations` and `getBlock` now take the token from the transaction's
  own `Transfer` event logs, under one rule: a token transfer is reported only when the logs name
  its token, otherwise no token asset is emitted at all — `listOperations` drops the operation and
  `getBlock` reports a plain contract operation. `getBlock` also reports these constructor mints as
  transfers now, instead of omitting them.

## 9.0.0-next.0

### Major Changes

- [#21897](https://github.com/LedgerHQ/ledger-live/pull/21897) [`3ad1c58`](https://github.com/LedgerHQ/ledger-live/commit/3ad1c58b2d2da192b8178e17c759a9d4e1558c4f) Thanks [@francois-guerin-ledger](https://github.com/francois-guerin-ledger)! - chore(coin-tron): promote `context.logger` and drop `@ledgerhq/logs` dependency

### Minor Changes

- [#22343](https://github.com/LedgerHQ/ledger-live/pull/22343) [`387619d`](https://github.com/LedgerHQ/ledger-live/commit/387619d7be17b3d7cd86031430769c6bb6638a68) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Drop the `documentation` doc-gen CLI: remove the `doc` script and `documentation` devDependency, and the related `micromark` patch in `.pnpmfile.cjs`

- [#22161](https://github.com/LedgerHQ/ledger-live/pull/22161) [`809cf40`](https://github.com/LedgerHQ/ledger-live/commit/809cf40a737cd79ee0da09fcc8c541955b11eb66) Thanks [@jnicoulaud-ledger](https://github.com/jnicoulaud-ledger)! - fix(tron): resolve the TRC20 contract address of a transfer minted by a contract creation

  A TRC20 minted from a contract's constructor was reported without its contract address: TronGrid
  has no `token_info` for a contract created in that very transaction, and a `CreateSmartContract`
  carries no `contract_address` parameter, so the operation shipped a `trc20` asset with no
  `assetReference`. Both `listOperations` and `getBlock` now take the token from the transaction's
  own `Transfer` event logs, under one rule: a token transfer is reported only when the logs name
  its token, otherwise no token asset is emitted at all — `listOperations` drops the operation and
  `getBlock` reports a plain contract operation. `getBlock` also reports these constructor mints as
  transfers now, instead of omitting them.

<!-- changelog-pruned: older entries were removed to keep this file small. Full history is in `git log -p CHANGELOG.md` and in the GitHub release for each version. -->
