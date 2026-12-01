# @ledgerhq/wallet-cli

## 3.8.0

### Minor Changes

- [#25043](https://github.com/LedgerHQ/ledger-live/pull/25043) [`baf40c7`](https://github.com/LedgerHQ/ledger-live/commit/baf40c7721ae8525c7d99d48667a749d8de4e59a) Thanks [@mateuszmarcinkowski-ext-afk](https://github.com/mateuszmarcinkowski-ext-afk)! - Name the host a failed network request could not reach, with a hint to allow it in a sandbox, or saying it timed out or its TLS certificate is not trusted (`host` and `hint` in JSON errors), give Earn HTTP failures the `EarnApiHttpError` code and `http_status`, and read a proxy's refused tunnel on Bun 1.4.4 as its HTTP status

- [#25436](https://github.com/LedgerHQ/ledger-live/pull/25436) [`8030207`](https://github.com/LedgerHQ/ledger-live/commit/803020759f7f1b66ddeede81a2cd88c4fc36708a) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Keep `@domain/entity-account-descriptor` for the edges: AccountUUID moves to `@domain/entity-account`, NetworkId and Address to the new `@domain/entity-network`, DerivationPath and the legacy path bridges to `@domain/entity-derivation`

- [#25359](https://github.com/LedgerHQ/ledger-live/pull/25359) [`5dfd2fc`](https://github.com/LedgerHQ/ledger-live/commit/5dfd2fcf31fb86d5f3336b349ee14effc89ffa6b) Thanks [@michalmisiejuk-ext-collab](https://github.com/michalmisiejuk-ext-collab)! - Fail `ring destroy` with exit 1 when stdin ends before the confirmation, exit 130 on Ctrl-C and cancel on Ctrl-D at the prompt, instead of hanging at 100% CPU

- [#25592](https://github.com/LedgerHQ/ledger-live/pull/25592) [`32dd38a`](https://github.com/LedgerHQ/ledger-live/commit/32dd38a82237a062e102d5cdc466db4682bf100c) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Deprecate `currencyIdFromNetwork`: keep it for legacy reconciliation only; prefer the asset or account data for product logic.

- [#25321](https://github.com/LedgerHQ/ledger-live/pull/25321) [`71d36df`](https://github.com/LedgerHQ/ledger-live/commit/71d36dffa7755351d345333b50530392b194dd7b) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Replace isomorphic-ws with the native global WebSocket

- [#25043](https://github.com/LedgerHQ/ledger-live/pull/25043) [`baf40c7`](https://github.com/LedgerHQ/ledger-live/commit/baf40c7721ae8525c7d99d48667a749d8de4e59a) Thanks [@mateuszmarcinkowski-ext-afk](https://github.com/mateuszmarcinkowski-ext-afk)! - Stop retrying a CAL request answered with 403 or 407, as a proxy that denies the host answers the same way every time, and keep the HTTP status on LedgerAPI4xx and LedgerAPI5xx, which a CAL 4xx or 5xx page that is not JSON now raises with an empty message instead of an Error with the parse text

- [#25299](https://github.com/LedgerHQ/ledger-live/pull/25299) [`101c8e3`](https://github.com/LedgerHQ/ledger-live/commit/101c8e3d6c41276e59352a23fee3883767b9b79b) Thanks [@renovate-operator-ledger](https://github.com/apps/renovate-operator-ledger)! - chore(deps): update dependency @types/debug to v4.1.13

  - Updated `@types/debug` to `4.1.13`

- [#25302](https://github.com/LedgerHQ/ledger-live/pull/25302) [`fad072f`](https://github.com/LedgerHQ/ledger-live/commit/fad072fe09bf0f17548890472f1f123749d71351) Thanks [@renovate-operator-ledger](https://github.com/apps/renovate-operator-ledger)! - chore(deps): update dependency @types/node to v24.12.4

  - Updated `@types/node` to `24.12.4`

- [#25306](https://github.com/LedgerHQ/ledger-live/pull/25306) [`bae613e`](https://github.com/LedgerHQ/ledger-live/commit/bae613e410c4f3e0445a125896bc8e80bcd4d1f0) Thanks [@renovate-operator-ledger](https://github.com/apps/renovate-operator-ledger)! - chore(deps): update dependency oxfmt to v0.79.0

  - Updated `oxfmt` to `0.79.0`

- [#25307](https://github.com/LedgerHQ/ledger-live/pull/25307) [`6d30714`](https://github.com/LedgerHQ/ledger-live/commit/6d30714c27a4404642599a028613bc5ae32f8bd8) Thanks [@renovate-operator-ledger](https://github.com/apps/renovate-operator-ledger)! - chore(deps): update dependency oxlint to v1.94.0

  - Updated `oxlint` to `1.94.0`

- [#24445](https://github.com/LedgerHQ/ledger-live/pull/24445) [`b634442`](https://github.com/LedgerHQ/ledger-live/commit/b6344424eff1e187901bac36a87188e7cfb1ae7f) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Upgrade `usb` to 3.3.1 (Rust-based, WebUSB API) and drop the native addon embedding workaround

## 3.8.0-next.0

### Minor Changes

- [#25043](https://github.com/LedgerHQ/ledger-live/pull/25043) [`baf40c7`](https://github.com/LedgerHQ/ledger-live/commit/baf40c7721ae8525c7d99d48667a749d8de4e59a) Thanks [@mateuszmarcinkowski-ext-afk](https://github.com/mateuszmarcinkowski-ext-afk)! - Name the host a failed network request could not reach, with a hint to allow it in a sandbox, or saying it timed out or its TLS certificate is not trusted (`host` and `hint` in JSON errors), give Earn HTTP failures the `EarnApiHttpError` code and `http_status`, and read a proxy's refused tunnel on Bun 1.4.4 as its HTTP status

- [#25436](https://github.com/LedgerHQ/ledger-live/pull/25436) [`8030207`](https://github.com/LedgerHQ/ledger-live/commit/803020759f7f1b66ddeede81a2cd88c4fc36708a) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Keep `@domain/entity-account-descriptor` for the edges: AccountUUID moves to `@domain/entity-account`, NetworkId and Address to the new `@domain/entity-network`, DerivationPath and the legacy path bridges to `@domain/entity-derivation`

- [#25359](https://github.com/LedgerHQ/ledger-live/pull/25359) [`5dfd2fc`](https://github.com/LedgerHQ/ledger-live/commit/5dfd2fcf31fb86d5f3336b349ee14effc89ffa6b) Thanks [@michalmisiejuk-ext-collab](https://github.com/michalmisiejuk-ext-collab)! - Fail `ring destroy` with exit 1 when stdin ends before the confirmation, exit 130 on Ctrl-C and cancel on Ctrl-D at the prompt, instead of hanging at 100% CPU

- [#25592](https://github.com/LedgerHQ/ledger-live/pull/25592) [`32dd38a`](https://github.com/LedgerHQ/ledger-live/commit/32dd38a82237a062e102d5cdc466db4682bf100c) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Deprecate `currencyIdFromNetwork`: keep it for legacy reconciliation only; prefer the asset or account data for product logic.

- [#25321](https://github.com/LedgerHQ/ledger-live/pull/25321) [`71d36df`](https://github.com/LedgerHQ/ledger-live/commit/71d36dffa7755351d345333b50530392b194dd7b) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Replace isomorphic-ws with the native global WebSocket

- [#25043](https://github.com/LedgerHQ/ledger-live/pull/25043) [`baf40c7`](https://github.com/LedgerHQ/ledger-live/commit/baf40c7721ae8525c7d99d48667a749d8de4e59a) Thanks [@mateuszmarcinkowski-ext-afk](https://github.com/mateuszmarcinkowski-ext-afk)! - Stop retrying a CAL request answered with 403 or 407, as a proxy that denies the host answers the same way every time, and keep the HTTP status on LedgerAPI4xx and LedgerAPI5xx, which a CAL 4xx or 5xx page that is not JSON now raises with an empty message instead of an Error with the parse text

- [#25299](https://github.com/LedgerHQ/ledger-live/pull/25299) [`101c8e3`](https://github.com/LedgerHQ/ledger-live/commit/101c8e3d6c41276e59352a23fee3883767b9b79b) Thanks [@renovate-operator-ledger](https://github.com/apps/renovate-operator-ledger)! - chore(deps): update dependency @types/debug to v4.1.13

  - Updated `@types/debug` to `4.1.13`

- [#25302](https://github.com/LedgerHQ/ledger-live/pull/25302) [`fad072f`](https://github.com/LedgerHQ/ledger-live/commit/fad072fe09bf0f17548890472f1f123749d71351) Thanks [@renovate-operator-ledger](https://github.com/apps/renovate-operator-ledger)! - chore(deps): update dependency @types/node to v24.12.4

  - Updated `@types/node` to `24.12.4`

- [#25306](https://github.com/LedgerHQ/ledger-live/pull/25306) [`bae613e`](https://github.com/LedgerHQ/ledger-live/commit/bae613e410c4f3e0445a125896bc8e80bcd4d1f0) Thanks [@renovate-operator-ledger](https://github.com/apps/renovate-operator-ledger)! - chore(deps): update dependency oxfmt to v0.79.0

  - Updated `oxfmt` to `0.79.0`

- [#25307](https://github.com/LedgerHQ/ledger-live/pull/25307) [`6d30714`](https://github.com/LedgerHQ/ledger-live/commit/6d30714c27a4404642599a028613bc5ae32f8bd8) Thanks [@renovate-operator-ledger](https://github.com/apps/renovate-operator-ledger)! - chore(deps): update dependency oxlint to v1.94.0

  - Updated `oxlint` to `1.94.0`

- [#24445](https://github.com/LedgerHQ/ledger-live/pull/24445) [`b634442`](https://github.com/LedgerHQ/ledger-live/commit/b6344424eff1e187901bac36a87188e7cfb1ae7f) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Upgrade `usb` to 3.3.1 (Rust-based, WebUSB API) and drop the native addon embedding workaround

## 3.7.0

### Minor Changes

- [#24983](https://github.com/LedgerHQ/ledger-live/pull/24983) [`f8afe58`](https://github.com/LedgerHQ/ledger-live/commit/f8afe58413ae68f5331031c27d9655dca1a56143) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Brand the account descriptor's DerivationPath and move the legacy path bridges to @domain/entity-account-descriptor

- [#24934](https://github.com/LedgerHQ/ledger-live/pull/24934) [`696c871`](https://github.com/LedgerHQ/ledger-live/commit/696c8711cb852f12d747b0f41b011200e5ee46f3) Thanks [@mateuszmarcinkowski-ext-afk](https://github.com/mateuszmarcinkowski-ext-afk)! - `operations` returns `nextCursor` when the history is longer than `--limit`, `null` on the last page, and `--cursor` returns the next page; an unknown `--cursor` exits 1 with `InvalidOperationsCursorError`

## 3.7.0-next.0

### Minor Changes

- [#24983](https://github.com/LedgerHQ/ledger-live/pull/24983) [`f8afe58`](https://github.com/LedgerHQ/ledger-live/commit/f8afe58413ae68f5331031c27d9655dca1a56143) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Brand the account descriptor's DerivationPath and move the legacy path bridges to @domain/entity-account-descriptor

- [#24934](https://github.com/LedgerHQ/ledger-live/pull/24934) [`696c871`](https://github.com/LedgerHQ/ledger-live/commit/696c8711cb852f12d747b0f41b011200e5ee46f3) Thanks [@mateuszmarcinkowski-ext-afk](https://github.com/mateuszmarcinkowski-ext-afk)! - `operations` returns `nextCursor` when the history is longer than `--limit`, `null` on the last page, and `--cursor` returns the next page; an unknown `--cursor` exits 1 with `InvalidOperationsCursorError`

## 3.6.0

### Minor Changes

- [#24077](https://github.com/LedgerHQ/ledger-live/pull/24077) [`6f0c451`](https://github.com/LedgerHQ/ledger-live/commit/6f0c4519db2a01193ac508187195b795b46633f5) Thanks [@mmysl-ledger-ext](https://github.com/mmysl-ledger-ext)! - `agent-intent swap` takes tickers and ERC-20 contract addresses in `--from` and `--to` as well as currency ids, and fails with the candidates' currency ids when a ticker is ambiguous. It refuses another chain's coin in Ledger's currency list by currency id, ticker or name in any case (`bitcoin`, `BTC`, `Solana`) instead of an ERC-20 token that shares its ticker, unless the `--account` holds a token with that ticker to sell. `USDC` resolves to its ERC-20 token

- [#24077](https://github.com/LedgerHQ/ledger-live/pull/24077) [`6f0c451`](https://github.com/LedgerHQ/ledger-live/commit/6f0c4519db2a01193ac508187195b795b46633f5) Thanks [@mmysl-ledger-ext](https://github.com/mmysl-ledger-ext)! - `agent-intent send` and `agent-intent swap` find a ticker in the Crypto Assets List in any case (`steth` finds stETH), and take the token whose mixed-case ticker is spelled as typed over one that matches only in another case, so `mETH` no longer fails as ambiguous with `METH`. An all-lowercase or all-uppercase ticker matches every case, so `METH` fails listing mETH and the token listed as `METH`, and a token listed as `usdc` can't stand in for USD Coin. When the search for other letter cases fails or is cut off, the exact ticker lookups still answer, and stderr says another token may share the ticker

- [#25038](https://github.com/LedgerHQ/ledger-live/pull/25038) [`12c4404`](https://github.com/LedgerHQ/ledger-live/commit/12c44047b07b96aa4d65b6c7e8eafc00b0309abc) Thanks [@mateuszmarcinkowski-ext-afk](https://github.com/mateuszmarcinkowski-ext-afk)! - Pin the install commands of the skill copy published to LedgerHQ/agent-skills to its wallet-cli version, and have an agent on a newer wallet-cli follow the skill embedded in that binary

- [#24961](https://github.com/LedgerHQ/ledger-live/pull/24961) [`ff71f51`](https://github.com/LedgerHQ/ledger-live/commit/ff71f516effdd64c3f157de70a096475474815d6) Thanks [@oscarchaix](https://github.com/oscarchaix)! - `agent-intent enroll` warns when the state dir is on temporary storage (`/tmp`, the OS temp dir, `/dev/shm`, `$XDG_RUNTIME_DIR`), where a restart would wipe the agent's profile

- [#22205](https://github.com/LedgerHQ/ledger-live/pull/22205) [`361cdd8`](https://github.com/LedgerHQ/ledger-live/commit/361cdd89dd60ccfac2dd8a470f4f94477e091105) Thanks [@mmysl-ledger-ext](https://github.com/mmysl-ledger-ext)! - feat(wallet-cli): name the USB error when a Ledger cannot be opened, and stop discovery at once

### Patch Changes

- [#24647](https://github.com/LedgerHQ/ledger-live/pull/24647) [`af01e1d`](https://github.com/LedgerHQ/ledger-live/commit/af01e1d6d4b930c8ad6887e93201d38d4f434940) Thanks [@renovate-operator-ledger](https://github.com/apps/renovate-operator-ledger)! - chore(deps): update dependency oxlint to v1.93.0

  - Updated `oxlint` to `1.93.0`

## 3.5.0

### Minor Changes

- [#24776](https://github.com/LedgerHQ/ledger-live/pull/24776) [`427d4d3`](https://github.com/LedgerHQ/ledger-live/commit/427d4d3c3d80263f5026cd0b8fbe83ce881a1953) Thanks [@gre-ledger](https://github.com/gre-ledger)! - `addressFromKey` returns a branded `Address`; wallet-cli requires it wherever an address is expected, so a descriptor key can no longer be used as one

## 3.5.0-next.0

### Minor Changes

- [#24776](https://github.com/LedgerHQ/ledger-live/pull/24776) [`427d4d3`](https://github.com/LedgerHQ/ledger-live/commit/427d4d3c3d80263f5026cd0b8fbe83ce881a1953) Thanks [@gre-ledger](https://github.com/gre-ledger)! - `addressFromKey` returns a branded `Address`; wallet-cli requires it wherever an address is expected, so a descriptor key can no longer be used as one

## 3.4.0

### Minor Changes

- [#24380](https://github.com/LedgerHQ/ledger-live/pull/24380) [`eeb7e7e`](https://github.com/LedgerHQ/ledger-live/commit/eeb7e7e7038ec432f8f6c0bb159ee869a916af8a) Thanks [@michaldebek-ext-max](https://github.com/michaldebek-ext-max)! - `agent-intent enroll --detach` works on Windows, and a lock left behind by a reboot no longer counts as held once another user's process reuses its pid

- [#24387](https://github.com/LedgerHQ/ledger-live/pull/24387) [`abdcb44`](https://github.com/LedgerHQ/ledger-live/commit/abdcb441ad633fe6e7aca092bed6194302814a2d) Thanks [@michaldebek-ext-max](https://github.com/michaldebek-ext-max)! - On Windows, an agent key file is now refused with a clear error instead of one saying another user owns it.

- [#24495](https://github.com/LedgerHQ/ledger-live/pull/24495) [`3467ad1`](https://github.com/LedgerHQ/ledger-live/commit/3467ad1ed7633b293ee4ad307c8db5562af2adf9) Thanks [@koda-apps](https://github.com/apps/koda-apps)! - Connect Agent Intent enrollment and recovery relay WebSockets through standard proxy environment variables.

- [#24602](https://github.com/LedgerHQ/ledger-live/pull/24602) [`245f178`](https://github.com/LedgerHQ/ledger-live/commit/245f17847ed941d08c18bfbc2fef35fc8c14299e) Thanks [@michaldebek-ext-max](https://github.com/michaldebek-ext-max)! - wallet-cli warns on stderr when it skips a held token whose Crypto Assets List entry has no unit

### Patch Changes

- [#24745](https://github.com/LedgerHQ/ledger-live/pull/24745) [`5020021`](https://github.com/LedgerHQ/ledger-live/commit/5020021654f743e0e868cb9c8d011adc97f4ed9a) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Account descriptor: one `key` field for both types; Canton, Concordium, Internet Computer, TON, Aptos and Stacks accounts are keyed on their public key, their address computed through the coin module loaders; a legacy account left out is mirrored again once it converts

## 3.3.0

### Minor Changes

- [#24491](https://github.com/LedgerHQ/ledger-live/pull/24491) [`a52deaf`](https://github.com/LedgerHQ/ledger-live/commit/a52deafcd8f621c41c19f4cdf593cbade71a7f70) Thanks [@michaldebek-ext-max](https://github.com/michaldebek-ext-max)! - `balances` and `operations` no longer look up each held token in the Crypto Assets List to format its amounts

- [#24420](https://github.com/LedgerHQ/ledger-live/pull/24420) [`21c1140`](https://github.com/LedgerHQ/ledger-live/commit/21c1140a5e1593177e5cdacc2a929ed9b93d8141) Thanks [@michaldebek-ext-max](https://github.com/michaldebek-ext-max)! - `agent-intent send` without `--token` no longer looks up each token the `--account` holds a second time in the Crypto Assets List

- [#24566](https://github.com/LedgerHQ/ledger-live/pull/24566) [`09af998`](https://github.com/LedgerHQ/ledger-live/commit/09af998b94d2be8023bb2bdcb0952adabaca9771) Thanks [@michaldebek-ext-max](https://github.com/michaldebek-ext-max)! - `agent-intent swap` checks token approvals with the Agent Intent SDK rules: it skips quotes that approve the zero address, have malformed `approve` calldata, or need an approval on a non-DEX 1inch, Velora or OKX quote

- [#24323](https://github.com/LedgerHQ/ledger-live/pull/24323) [`770d2fe`](https://github.com/LedgerHQ/ledger-live/commit/770d2fe582869d404dcd75ef914d8e7cbf4709dc) Thanks [@michaldebek-ext-max](https://github.com/michaldebek-ext-max)! - After `session reset`, `agent-intent sync` pulls every Ledger Sync account again instead of reporting it up to date

- [#24324](https://github.com/LedgerHQ/ledger-live/pull/24324) [`211def6`](https://github.com/LedgerHQ/ledger-live/commit/211def676e1c8104b78f6bad43b00bdca3ac871c) Thanks [@michaldebek-ext-max](https://github.com/michaldebek-ext-max)! - `skill doctor` names the files of a locally modified skill that changed since wallet-cli installed it; `--output json` adds them as `changedFiles`

- [#24294](https://github.com/LedgerHQ/ledger-live/pull/24294) [`4b13cf2`](https://github.com/LedgerHQ/ledger-live/commit/4b13cf2aae14432b3e98603d120403e98fca8baf) Thanks [@michalmisiejuk-ext-collab](https://github.com/michalmisiejuk-ext-collab)! - Let `SWAP_API_BASE` point the swap commands at another Swap API, such as staging. wallet-cli prints that URL on stderr and refuses a value that is not an http(s) URL or carries `user:pass@`, a query or a fragment

- [#24439](https://github.com/LedgerHQ/ledger-live/pull/24439) [`59c8e4e`](https://github.com/LedgerHQ/ledger-live/commit/59c8e4e5c5d6308428361772922790cd4bac5959) Thanks [@michaldebek-ext-max](https://github.com/michaldebek-ext-max)! - Install `@ledgerhq/agent-intent-sdk` 0.2.0 from the npm registry instead of a vendored tarball

- [#24272](https://github.com/LedgerHQ/ledger-live/pull/24272) [`842a9a5`](https://github.com/LedgerHQ/ledger-live/commit/842a9a547be2224eec86295c57c288f0c51f8fbd) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Brand the account descriptor network as `NetworkId`, distinct from `CryptoCurrencyId`, bridged only by `currencyIdFromNetwork` and `networkFromCurrencyId`

- [#24392](https://github.com/LedgerHQ/ledger-live/pull/24392) [`934970a`](https://github.com/LedgerHQ/ledger-live/commit/934970adec67ed88f1d546d03b1bb555cbfd128f) Thanks [@renovate-operator-ledger](https://github.com/apps/renovate-operator-ledger)! - chore(deps): update dependency @reduxjs/toolkit to v2.13.0

  - Updated `@reduxjs/toolkit` to `2.13.0`

- [#24455](https://github.com/LedgerHQ/ledger-live/pull/24455) [`d4bccad`](https://github.com/LedgerHQ/ledger-live/commit/d4bccadbcafe6365dd589ada054bd05d307722d2) Thanks [@francois-guerin-ledger](https://github.com/francois-guerin-ledger)! - refactor(coin-solana): replace `rpcUrls` by a single `rpcUrl` per currency config. Breaking: `endpointByCurrencyId` is removed, `chainConfigFrom` and `createApi` no longer take a currency id.

- [#24522](https://github.com/LedgerHQ/ledger-live/pull/24522) [`e67063f`](https://github.com/LedgerHQ/ledger-live/commit/e67063fc1fdb96c419c42a452433870b588f201e) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Import bignumber.js through its default export, the form bignumber.js 11 types support

- [#24454](https://github.com/LedgerHQ/ledger-live/pull/24454) [`1bb9463`](https://github.com/LedgerHQ/ledger-live/commit/1bb94636a978707449705afcc04228983649b495) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Exit within about 3 s after a command when the analytics endpoint is unreachable, instead of waiting up to 75 s for Segment to give up.

- [#22506](https://github.com/LedgerHQ/ledger-live/pull/22506) [`437d3e2`](https://github.com/LedgerHQ/ledger-live/commit/437d3e254d041164ca6f77679ac22e7300fce55f) Thanks [@mmysl-ledger-ext](https://github.com/mmysl-ledger-ext)! - Reject networks wallet-cli does not support (e.g. `base`) up front with a clear error, instead of connecting to the device and running discovery

- [#24315](https://github.com/LedgerHQ/ledger-live/pull/24315) [`9ae389d`](https://github.com/LedgerHQ/ledger-live/commit/9ae389d1f0cf2b0641f4cd989be524f81addd26d) Thanks [@Justkant](https://github.com/Justkant)! - The embedded wallet-cli skill no longer says every `send --data` call is decoded on the device: when the device does not decode the call, the human rejects it and the agent stops instead of suggesting blind signing

- [#22441](https://github.com/LedgerHQ/ledger-live/pull/22441) [`aacc8ab`](https://github.com/LedgerHQ/ledger-live/commit/aacc8ab5ff32db1337d568e30431a08bd560cd0b) Thanks [@mmysl-ledger-ext](https://github.com/mmysl-ledger-ext)! - fix(wallet-cli): reject unaffordable swaps with a typed error instead of a raw HTTP status

  JSON error envelopes of every command now carry a `code` (the error name, omitted for built-in errors) and, for swap backend rejections, `http_status`.

## 3.3.0-next.0

### Minor Changes

- [#24491](https://github.com/LedgerHQ/ledger-live/pull/24491) [`a52deaf`](https://github.com/LedgerHQ/ledger-live/commit/a52deafcd8f621c41c19f4cdf593cbade71a7f70) Thanks [@michaldebek-ext-max](https://github.com/michaldebek-ext-max)! - `balances` and `operations` no longer look up each held token in the Crypto Assets List to format its amounts

- [#24420](https://github.com/LedgerHQ/ledger-live/pull/24420) [`21c1140`](https://github.com/LedgerHQ/ledger-live/commit/21c1140a5e1593177e5cdacc2a929ed9b93d8141) Thanks [@michaldebek-ext-max](https://github.com/michaldebek-ext-max)! - `agent-intent send` without `--token` no longer looks up each token the `--account` holds a second time in the Crypto Assets List

- [#24566](https://github.com/LedgerHQ/ledger-live/pull/24566) [`09af998`](https://github.com/LedgerHQ/ledger-live/commit/09af998b94d2be8023bb2bdcb0952adabaca9771) Thanks [@michaldebek-ext-max](https://github.com/michaldebek-ext-max)! - `agent-intent swap` checks token approvals with the Agent Intent SDK rules: it skips quotes that approve the zero address, have malformed `approve` calldata, or need an approval on a non-DEX 1inch, Velora or OKX quote

- [#24323](https://github.com/LedgerHQ/ledger-live/pull/24323) [`770d2fe`](https://github.com/LedgerHQ/ledger-live/commit/770d2fe582869d404dcd75ef914d8e7cbf4709dc) Thanks [@michaldebek-ext-max](https://github.com/michaldebek-ext-max)! - After `session reset`, `agent-intent sync` pulls every Ledger Sync account again instead of reporting it up to date

- [#24324](https://github.com/LedgerHQ/ledger-live/pull/24324) [`211def6`](https://github.com/LedgerHQ/ledger-live/commit/211def676e1c8104b78f6bad43b00bdca3ac871c) Thanks [@michaldebek-ext-max](https://github.com/michaldebek-ext-max)! - `skill doctor` names the files of a locally modified skill that changed since wallet-cli installed it; `--output json` adds them as `changedFiles`

- [#24294](https://github.com/LedgerHQ/ledger-live/pull/24294) [`4b13cf2`](https://github.com/LedgerHQ/ledger-live/commit/4b13cf2aae14432b3e98603d120403e98fca8baf) Thanks [@michalmisiejuk-ext-collab](https://github.com/michalmisiejuk-ext-collab)! - Let `SWAP_API_BASE` point the swap commands at another Swap API, such as staging. wallet-cli prints that URL on stderr and refuses a value that is not an http(s) URL or carries `user:pass@`, a query or a fragment

- [#24439](https://github.com/LedgerHQ/ledger-live/pull/24439) [`59c8e4e`](https://github.com/LedgerHQ/ledger-live/commit/59c8e4e5c5d6308428361772922790cd4bac5959) Thanks [@michaldebek-ext-max](https://github.com/michaldebek-ext-max)! - Install `@ledgerhq/agent-intent-sdk` 0.2.0 from the npm registry instead of a vendored tarball

- [#24272](https://github.com/LedgerHQ/ledger-live/pull/24272) [`842a9a5`](https://github.com/LedgerHQ/ledger-live/commit/842a9a547be2224eec86295c57c288f0c51f8fbd) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Brand the account descriptor network as `NetworkId`, distinct from `CryptoCurrencyId`, bridged only by `currencyIdFromNetwork` and `networkFromCurrencyId`

- [#24392](https://github.com/LedgerHQ/ledger-live/pull/24392) [`934970a`](https://github.com/LedgerHQ/ledger-live/commit/934970adec67ed88f1d546d03b1bb555cbfd128f) Thanks [@renovate-operator-ledger](https://github.com/apps/renovate-operator-ledger)! - chore(deps): update dependency @reduxjs/toolkit to v2.13.0

  - Updated `@reduxjs/toolkit` to `2.13.0`

- [#24455](https://github.com/LedgerHQ/ledger-live/pull/24455) [`d4bccad`](https://github.com/LedgerHQ/ledger-live/commit/d4bccadbcafe6365dd589ada054bd05d307722d2) Thanks [@francois-guerin-ledger](https://github.com/francois-guerin-ledger)! - refactor(coin-solana): replace `rpcUrls` by a single `rpcUrl` per currency config. Breaking: `endpointByCurrencyId` is removed, `chainConfigFrom` and `createApi` no longer take a currency id.

- [#24522](https://github.com/LedgerHQ/ledger-live/pull/24522) [`e67063f`](https://github.com/LedgerHQ/ledger-live/commit/e67063fc1fdb96c419c42a452433870b588f201e) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Import bignumber.js through its default export, the form bignumber.js 11 types support

- [#24454](https://github.com/LedgerHQ/ledger-live/pull/24454) [`1bb9463`](https://github.com/LedgerHQ/ledger-live/commit/1bb94636a978707449705afcc04228983649b495) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Exit within about 3 s after a command when the analytics endpoint is unreachable, instead of waiting up to 75 s for Segment to give up.

- [#22506](https://github.com/LedgerHQ/ledger-live/pull/22506) [`437d3e2`](https://github.com/LedgerHQ/ledger-live/commit/437d3e254d041164ca6f77679ac22e7300fce55f) Thanks [@mmysl-ledger-ext](https://github.com/mmysl-ledger-ext)! - Reject networks wallet-cli does not support (e.g. `base`) up front with a clear error, instead of connecting to the device and running discovery

- [#24315](https://github.com/LedgerHQ/ledger-live/pull/24315) [`9ae389d`](https://github.com/LedgerHQ/ledger-live/commit/9ae389d1f0cf2b0641f4cd989be524f81addd26d) Thanks [@Justkant](https://github.com/Justkant)! - The embedded wallet-cli skill no longer says every `send --data` call is decoded on the device: when the device does not decode the call, the human rejects it and the agent stops instead of suggesting blind signing

- [#22441](https://github.com/LedgerHQ/ledger-live/pull/22441) [`aacc8ab`](https://github.com/LedgerHQ/ledger-live/commit/aacc8ab5ff32db1337d568e30431a08bd560cd0b) Thanks [@mmysl-ledger-ext](https://github.com/mmysl-ledger-ext)! - fix(wallet-cli): reject unaffordable swaps with a typed error instead of a raw HTTP status

  JSON error envelopes of every command now carry a `code` (the error name, omitted for built-in errors) and, for swap backend rejections, `http_status`.

## 3.2.0

### Minor Changes

- [#23979](https://github.com/LedgerHQ/ledger-live/pull/23979) [`4271aa7`](https://github.com/LedgerHQ/ledger-live/commit/4271aa759904a9c3029f3cfe7c26340fab511e7f) Thanks [@michaldebek-ext-max](https://github.com/michaldebek-ext-max)! - `agent-intent sync` pulls every Ledger Sync account again only when the families, currencies or derivation modes this wallet-cli can import change, not after every upgrade

- [#23935](https://github.com/LedgerHQ/ledger-live/pull/23935) [`26c277d`](https://github.com/LedgerHQ/ledger-live/commit/26c277d4a667f5e02b0f4284d01612fa3629e4c3) Thanks [@michaldebek-ext-max](https://github.com/michaldebek-ext-max)! - `skill install` no longer needs `--force` to replace a skill that wallet-cli installed earlier; it still needs it for a skill edited since then. `skill install` and `skill doctor --fix` now delete the unedited files a newer skill dropped.

- [#23291](https://github.com/LedgerHQ/ledger-live/pull/23291) [`0f7ec9c`](https://github.com/LedgerHQ/ledger-live/commit/0f7ec9c49f815b5275f2285ec0f2d1559608738b) Thanks [@michaldebek-ext-max](https://github.com/michaldebek-ext-max)! - `agent-intent intents`, `status` and `cancel` show a swap's pair, amounts and provider (`displayAmount` was `null` for swaps) and a Solana send's amount and memo; `status` and `cancel` also name a token send's contract or mint

- [#23794](https://github.com/LedgerHQ/ledger-live/pull/23794) [`5cf4b8c`](https://github.com/LedgerHQ/ledger-live/commit/5cf4b8c918b9cd698eb0b9bc9ec71f5d5e0192ab) Thanks [@michaldebek-ext-max](https://github.com/michaldebek-ext-max)! - The `wallet-cli-usage` skill says how to enroll with the Agent Intent app named in its setup prompt (`--environment`, `--app-url`), to send the enrollment URL back right away and to keep credentials private.

- [#24049](https://github.com/LedgerHQ/ledger-live/pull/24049) [`7efbe00`](https://github.com/LedgerHQ/ledger-live/commit/7efbe007233285e87c57fee88fdde680aa35b1aa) Thanks [@michaldebek-ext-max](https://github.com/michaldebek-ext-max)! - `agent-intent swap` words its token approval hint for a `--to-amount` proposal too

### Patch Changes

- [#23755](https://github.com/LedgerHQ/ledger-live/pull/23755) [`a825d96`](https://github.com/LedgerHQ/ledger-live/commit/a825d967ec4ccf5b29be953291893c01b9a63b23) Thanks [@mateuszmarcinkowski-ext-afk](https://github.com/mateuszmarcinkowski-ext-afk)! - The embedded wallet-cli skill moves its details to references and adds the rules for agents that propose payments from a machine without a Ledger

- [#23896](https://github.com/LedgerHQ/ledger-live/pull/23896) [`a27b28a`](https://github.com/LedgerHQ/ledger-live/commit/a27b28a890df7ee744fd0df643ffe59e99c057c5) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Reject descriptors whose purpose is not `account`

- [#24290](https://github.com/LedgerHQ/ledger-live/pull/24290) [`94df3d0`](https://github.com/LedgerHQ/ledger-live/commit/94df3d0acc235f2aa429ffaea4f21bf327469fe3) Thanks [@renovate-operator-ledger](https://github.com/apps/renovate-operator-ledger)! - [LWDM] chore(deps): update dependency oxfmt to v0.75.0

  - Updated `oxfmt` to `0.75.0`

- [#24291](https://github.com/LedgerHQ/ledger-live/pull/24291) [`4fc4674`](https://github.com/LedgerHQ/ledger-live/commit/4fc4674c788390588d2d3733fc5928372d2c8382) Thanks [@renovate-operator-ledger](https://github.com/apps/renovate-operator-ledger)! - chore(deps): update dependency oxlint to v1.90.0

  - Updated `oxlint` to `1.90.0`

- [#24132](https://github.com/LedgerHQ/ledger-live/pull/24132) [`b04b778`](https://github.com/LedgerHQ/ledger-live/commit/b04b77802057f880ef2f0e15d21500233a03fa5a) Thanks [@renovate-operator-ledger](https://github.com/apps/renovate-operator-ledger)! - chore(deps): pin dependencies

## 3.1.0

### Minor Changes

- [#23894](https://github.com/LedgerHQ/ledger-live/pull/23894) [`4be13d5`](https://github.com/LedgerHQ/ledger-live/commit/4be13d5ee940cb84794b33bed7320287647cc82e) Thanks [@thesan](https://github.com/thesan)! - `@shared/auth` replaces `authApiExtra` with `createAuthMiddleware`: the auth provider is held by a store middleware instead of the thunk `extraArgument`, and `getAuthProvider(dispatch)` reads it.

- [#23789](https://github.com/LedgerHQ/ledger-live/pull/23789) [`a572634`](https://github.com/LedgerHQ/ledger-live/commit/a572634d9304f33e31e0ce69ec4df3f4b87a990f) Thanks [@mmysl-ledger-ext](https://github.com/mmysl-ledger-ext)! - Update the vendored `@ledgerhq/agent-intent-sdk`. `agent-intent enroll` takes its name and description limits from the SDK, and now rejects a blank `--name` or `--description` before creating an identity

- [#23084](https://github.com/LedgerHQ/ledger-live/pull/23084) [`d3788d3`](https://github.com/LedgerHQ/ledger-live/commit/d3788d3ade2bda83c63ad857bc89b5ccc7d10c89) Thanks [@michalmisiejuk-ext-collab](https://github.com/michalmisiejuk-ext-collab)! - Replace global module mocks in wallet-cli tests with injected fakes so the tests pass in any order

- [#24026](https://github.com/LedgerHQ/ledger-live/pull/24026) [`c10827f`](https://github.com/LedgerHQ/ledger-live/commit/c10827f93c49158bb6e2baa7d699643f527c22fb) Thanks [@ysitbon](https://github.com/ysitbon)! - Register the swap service api through `defineApiServices`

- [#23630](https://github.com/LedgerHQ/ledger-live/pull/23630) [`279128d`](https://github.com/LedgerHQ/ledger-live/commit/279128d944f8fde67c5a9190f73b70684cd11ee0) Thanks [@mateuszmarcinkowski-ext-afk](https://github.com/mateuszmarcinkowski-ext-afk)! - Add `agent-intent enroll --detach`, which prints the enrollment link and leaves a background listener waiting for the approval, and `agent-intent wait`, which reports within a bounded time whether that enrollment completed

## 3.1.0-next.0

### Minor Changes

- [#23894](https://github.com/LedgerHQ/ledger-live/pull/23894) [`4be13d5`](https://github.com/LedgerHQ/ledger-live/commit/4be13d5ee940cb84794b33bed7320287647cc82e) Thanks [@thesan](https://github.com/thesan)! - `@shared/auth` replaces `authApiExtra` with `createAuthMiddleware`: the auth provider is held by a store middleware instead of the thunk `extraArgument`, and `getAuthProvider(dispatch)` reads it.

- [#23789](https://github.com/LedgerHQ/ledger-live/pull/23789) [`a572634`](https://github.com/LedgerHQ/ledger-live/commit/a572634d9304f33e31e0ce69ec4df3f4b87a990f) Thanks [@mmysl-ledger-ext](https://github.com/mmysl-ledger-ext)! - Update the vendored `@ledgerhq/agent-intent-sdk`. `agent-intent enroll` takes its name and description limits from the SDK, and now rejects a blank `--name` or `--description` before creating an identity

- [#23084](https://github.com/LedgerHQ/ledger-live/pull/23084) [`d3788d3`](https://github.com/LedgerHQ/ledger-live/commit/d3788d3ade2bda83c63ad857bc89b5ccc7d10c89) Thanks [@michalmisiejuk-ext-collab](https://github.com/michalmisiejuk-ext-collab)! - Replace global module mocks in wallet-cli tests with injected fakes so the tests pass in any order

- [#24026](https://github.com/LedgerHQ/ledger-live/pull/24026) [`c10827f`](https://github.com/LedgerHQ/ledger-live/commit/c10827f93c49158bb6e2baa7d699643f527c22fb) Thanks [@ysitbon](https://github.com/ysitbon)! - Register the swap service api through `defineApiServices`

- [#23630](https://github.com/LedgerHQ/ledger-live/pull/23630) [`279128d`](https://github.com/LedgerHQ/ledger-live/commit/279128d944f8fde67c5a9190f73b70684cd11ee0) Thanks [@mateuszmarcinkowski-ext-afk](https://github.com/mateuszmarcinkowski-ext-afk)! - Add `agent-intent enroll --detach`, which prints the enrollment link and leaves a background listener waiting for the approval, and `agent-intent wait`, which reports within a bounded time whether that enrollment completed

## 3.0.0

### Major Changes

- [#23710](https://github.com/LedgerHQ/ledger-live/pull/23710) [`fd6a3a3`](https://github.com/LedgerHQ/ledger-live/commit/fd6a3a341b07baa2849a9e79e3a05b73863034b7) Thanks [@gre-ledger](https://github.com/gre-ledger)! - feat(account-descriptor): identify the network by its CAL network_id

  The descriptor becomes `account:2:<type>:<network_id>:<key>:<path>` and the entity only reads version 2.

  wallet-cli, breaking:

  - The upgrade is one-way: `session.yaml` is rewritten to version 2 on the next write (e.g. `account discover`), and an older wallet-cli can no longer read it. Don't roll back, pin an older install or run two versions on the same session.
  - `network` in the JSON envelope and in analytics events is now the network id (`ethereum`, `bitcoin_testnet`), no longer `<name>:<env>` (`ethereum:main`).

### Minor Changes

- [#23774](https://github.com/LedgerHQ/ledger-live/pull/23774) [`b3291d7`](https://github.com/LedgerHQ/ledger-live/commit/b3291d7f9f68daffe2f2561a4cc2c60138e59b8f) Thanks [@michaldebek-ext-max](https://github.com/michaldebek-ext-max)! - `agent-intent swap` proposes a swap whose best quote needs an ERC-20 approval the Agent Intent frontend can send, and says so on stderr and in JSON (`needsTokenApproval`)

- [#23292](https://github.com/LedgerHQ/ledger-live/pull/23292) [`9e6bc0e`](https://github.com/LedgerHQ/ledger-live/commit/9e6bc0eeeb0cb72e6aa9712eaf60ae87b1ac83d6) Thanks [@michaldebek-ext-max](https://github.com/michaldebek-ext-max)! - `agent-intent intents` shows creation times in UTC, prints the full command for the next page, and refuses `--status` and `--page-size` with `--cursor`

- [#23309](https://github.com/LedgerHQ/ledger-live/pull/23309) [`86d5ce5`](https://github.com/LedgerHQ/ledger-live/commit/86d5ce54ceeba8aa1c8e391f2e2eb5aa64d471db) Thanks [@michaldebek-ext-max](https://github.com/michaldebek-ext-max)! - `agent-intent send` resolves a token from the `--amount` ticker without `--token`, and fails with the candidates when the ticker is ambiguous

- [#23290](https://github.com/LedgerHQ/ledger-live/pull/23290) [`94470c1`](https://github.com/LedgerHQ/ledger-live/commit/94470c16c59c772094836fa0afd397d86dbd0c73) Thanks [@michaldebek-ext-max](https://github.com/michaldebek-ext-max)! - `agent-intent swap` warns on stderr when `--to-amount` is more than 5% above the quote

## 3.0.0-next.0

### Major Changes

- [#23710](https://github.com/LedgerHQ/ledger-live/pull/23710) [`fd6a3a3`](https://github.com/LedgerHQ/ledger-live/commit/fd6a3a341b07baa2849a9e79e3a05b73863034b7) Thanks [@gre-ledger](https://github.com/gre-ledger)! - feat(account-descriptor): identify the network by its CAL network_id

  The descriptor becomes `account:2:<type>:<network_id>:<key>:<path>` and the entity only reads version 2.

  wallet-cli, breaking:

  - The upgrade is one-way: `session.yaml` is rewritten to version 2 on the next write (e.g. `account discover`), and an older wallet-cli can no longer read it. Don't roll back, pin an older install or run two versions on the same session.
  - `network` in the JSON envelope and in analytics events is now the network id (`ethereum`, `bitcoin_testnet`), no longer `<name>:<env>` (`ethereum:main`).

### Minor Changes

- [#23774](https://github.com/LedgerHQ/ledger-live/pull/23774) [`b3291d7`](https://github.com/LedgerHQ/ledger-live/commit/b3291d7f9f68daffe2f2561a4cc2c60138e59b8f) Thanks [@michaldebek-ext-max](https://github.com/michaldebek-ext-max)! - `agent-intent swap` proposes a swap whose best quote needs an ERC-20 approval the Agent Intent frontend can send, and says so on stderr and in JSON (`needsTokenApproval`)

- [#23292](https://github.com/LedgerHQ/ledger-live/pull/23292) [`9e6bc0e`](https://github.com/LedgerHQ/ledger-live/commit/9e6bc0eeeb0cb72e6aa9712eaf60ae87b1ac83d6) Thanks [@michaldebek-ext-max](https://github.com/michaldebek-ext-max)! - `agent-intent intents` shows creation times in UTC, prints the full command for the next page, and refuses `--status` and `--page-size` with `--cursor`

- [#23309](https://github.com/LedgerHQ/ledger-live/pull/23309) [`86d5ce5`](https://github.com/LedgerHQ/ledger-live/commit/86d5ce54ceeba8aa1c8e391f2e2eb5aa64d471db) Thanks [@michaldebek-ext-max](https://github.com/michaldebek-ext-max)! - `agent-intent send` resolves a token from the `--amount` ticker without `--token`, and fails with the candidates when the ticker is ambiguous

- [#23290](https://github.com/LedgerHQ/ledger-live/pull/23290) [`94470c1`](https://github.com/LedgerHQ/ledger-live/commit/94470c16c59c772094836fa0afd397d86dbd0c73) Thanks [@michaldebek-ext-max](https://github.com/michaldebek-ext-max)! - `agent-intent swap` warns on stderr when `--to-amount` is more than 5% above the quote

## 2.13.0

### Minor Changes

- [#22763](https://github.com/LedgerHQ/ledger-live/pull/22763) [`6b445da`](https://github.com/LedgerHQ/ledger-live/commit/6b445da2f92d7c630424faa7cc31a01bc67db0b9) Thanks [@michalmisiejuk-ext-collab](https://github.com/michalmisiejuk-ext-collab)! - Run device commands against Speculos when `SPECULOS_API_PORT` is set, with stable exit codes when the emulator is unreachable. `live-dmk-shared` now owns the Speculos target parsing and transport factory shared with `live-dmk-desktop`

- [#23521](https://github.com/LedgerHQ/ledger-live/pull/23521) [`0b7d6fb`](https://github.com/LedgerHQ/ledger-live/commit/0b7d6fbcfc50ba33f6f3168bfc58ba1092014b1a) Thanks [@mateuszmarcinkowski-ext-afk](https://github.com/mateuszmarcinkowski-ext-afk)! - Fail `agent-intent enroll` with `keychain_unavailable` when Linux has no Secret Service, and add `--allow-plaintext-key` to store the agent key in a 0600 file after the human agrees. When a Secret Service is reachable but refuses the write (e.g. a locked collection), `enroll` also fails with `keychain_unavailable` and the write error, or, with `--allow-plaintext-key`, stores the key in the file and says so on stderr. Each profile records its `keyStore` (`os-keychain` or `plaintext-file`), shown by `agent-intent show` and in the `list`/`show` JSON. Older wallet-cli versions don't know `plaintext-file` profiles and drop `keyStore` when they rewrite the session file. On Linux, Agent Intent and Ledger API auth keychain entries are pinned to the Secret Service, so they never fall back to the kernel keyring. Existing Agent Intent profiles read on Linux without a reachable Secret Service now fail with `keychain_unavailable`, asking to make it reachable and re-run; only a profile an older wallet-cli enrolled without one (whose key went to the kernel keyring) is gone and must be re-enrolled under a new `--profile` id (with `--allow-plaintext-key` only after the human agrees). A keychain read error that may be transient asks to unlock the OS keychain, and a failed delete of a keychain entry (e.g. on `ring destroy` or an enroll rollback) is now reported instead of being taken as success. Swap quote requests no longer use a throwaway API key when the OS keychain is missing or can't save it: they are sent without a token, with a warning on stderr.

### Patch Changes

- [#23707](https://github.com/LedgerHQ/ledger-live/pull/23707) [`d0604f8`](https://github.com/LedgerHQ/ledger-live/commit/d0604f8c9ff42a19f5f73928f52353c63481a5da) Thanks [@Justkant](https://github.com/Justkant)! - Build the binaries with Bun 1.4.4, whose root certificate store (NSS 3.131.1) no longer trusts the compromised eMudhra CAs

- [#23243](https://github.com/LedgerHQ/ledger-live/pull/23243) [`b90f7c0`](https://github.com/LedgerHQ/ledger-live/commit/b90f7c0f6c705d945fe0ccd4f1231adeb4ee32b6) Thanks [@michaldebek-ext-max](https://github.com/michaldebek-ext-max)! - `agent-intent sync` imports accounts a previous wallet-cli version skipped

- [#22517](https://github.com/LedgerHQ/ledger-live/pull/22517) [`43e1ad1`](https://github.com/LedgerHQ/ledger-live/commit/43e1ad1af4578bfb965c5d79d53a7eeef2403562) Thanks [@mmysl-ledger-ext](https://github.com/mmysl-ledger-ext)! - Explain Solana `earn deposit` amount errors with the network minimum delegation, the max stakeable amount, and the balance needed to stake

- [#23612](https://github.com/LedgerHQ/ledger-live/pull/23612) [`6ea25da`](https://github.com/LedgerHQ/ledger-live/commit/6ea25da0c6060df6aa5056eceacaeedf3d76d2ba) Thanks [@jnicoulaud-ledger](https://github.com/jnicoulaud-ledger)! - The account sync hash is now the CAL token list hash of the account's network (`token_list_hash` from `/v1/networks`, new `getTokenListHash` endpoint) instead of the `X-Ledger-Commit` header. The commit header changed on every CAL deployment, so an update to any chain's tokens made every account of every network resync from scratch. A network the CAL lists no token for gets a fixed `no-tokens` hash.

  The token cache is still validated against the commit (`getTokensSyncHash` endpoint), so a metadata-only token correction still evicts it.

  Stored sync hashes were built from the commit, so each account resyncs from scratch once after this update.

- [#23690](https://github.com/LedgerHQ/ledger-live/pull/23690) [`750d4bf`](https://github.com/LedgerHQ/ledger-live/commit/750d4bf2f8c70aa114e98222e25770a9a2cdfa70) Thanks [@live-github-bot](https://github.com/apps/live-github-bot)! - Update @ledgerhq/coin-evm to 16.0.0 and drop the removed currencyId argument from its API and logic calls

## 2.12.0

### Minor Changes

- [#23036](https://github.com/LedgerHQ/ledger-live/pull/23036) [`b50561d`](https://github.com/LedgerHQ/ledger-live/commit/b50561d318555decaf22dd4988291051b63e81fc) Thanks [@michalmisiejuk-ext-collab](https://github.com/michalmisiejuk-ext-collab)! - Load only the invoked command's modules at startup, build the binaries without Bunli command generation, and report `ring encrypt` and `ring decrypt` under their own names in analytics

- [#23368](https://github.com/LedgerHQ/ledger-live/pull/23368) [`2a42474`](https://github.com/LedgerHQ/ledger-live/commit/2a424743c0aa773caccdb8d270c2bfd73dc1441f) Thanks [@LL782](https://github.com/LL782)! - Read an SPL mint's token program through getMaybeTokenMint

- [#23298](https://github.com/LedgerHQ/ledger-live/pull/23298) [`6f440f6`](https://github.com/LedgerHQ/ledger-live/commit/6f440f6c7d1a297826a48abbcd4d02cbffe3fc45) Thanks [@michalmisiejuk-ext-collab](https://github.com/michalmisiejuk-ext-collab)! - fix(wallet-cli): keep swap quotes authenticated while the keychain dialog is open

  The 10 s auth timeout no longer counts the time the macOS keychain dialog waits for the user. Before, answering it slowly sent the quote without a token.

## 2.12.0-next.0

### Minor Changes

- [#23036](https://github.com/LedgerHQ/ledger-live/pull/23036) [`b50561d`](https://github.com/LedgerHQ/ledger-live/commit/b50561d318555decaf22dd4988291051b63e81fc) Thanks [@michalmisiejuk-ext-collab](https://github.com/michalmisiejuk-ext-collab)! - Load only the invoked command's modules at startup, build the binaries without Bunli command generation, and report `ring encrypt` and `ring decrypt` under their own names in analytics

- [#23368](https://github.com/LedgerHQ/ledger-live/pull/23368) [`2a42474`](https://github.com/LedgerHQ/ledger-live/commit/2a424743c0aa773caccdb8d270c2bfd73dc1441f) Thanks [@LL782](https://github.com/LL782)! - Read an SPL mint's token program through getMaybeTokenMint

- [#23298](https://github.com/LedgerHQ/ledger-live/pull/23298) [`6f440f6`](https://github.com/LedgerHQ/ledger-live/commit/6f440f6c7d1a297826a48abbcd4d02cbffe3fc45) Thanks [@michalmisiejuk-ext-collab](https://github.com/michalmisiejuk-ext-collab)! - fix(wallet-cli): keep swap quotes authenticated while the keychain dialog is open

  The 10 s auth timeout no longer counts the time the macOS keychain dialog waits for the user. Before, answering it slowly sent the quote without a token.

## 2.11.2

### Patch Changes

- [#23334](https://github.com/LedgerHQ/ledger-live/pull/23334) [`ba7dd9c`](https://github.com/LedgerHQ/ledger-live/commit/ba7dd9c7d5dfcd87c922835ceaa4c1fc90dd403e) Thanks [@Justkant](https://github.com/Justkant)! - Send the wallet-cli User-Agent on fetch requests so swap quotes are no longer blocked

- [#23306](https://github.com/LedgerHQ/ledger-live/pull/23306) [`b641da8`](https://github.com/LedgerHQ/ledger-live/commit/b641da86d889e6e81278c5af70b16da216a19f92) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Coin modules declare their AccountDescriptor type; the legacy account converters read it instead of the bitcoin family, so Cardano, Kaspa and Zcash map to utxo descriptors

## 2.11.1

### Patch Changes

- [#23282](https://github.com/LedgerHQ/ledger-live/pull/23282) [`2313b36`](https://github.com/LedgerHQ/ledger-live/commit/2313b36146cf2cc04eee1dabdfb9697b6c0da8fd) Thanks [@Justkant](https://github.com/Justkant)! - fix(wallet-cli): keep agent-intent enrollment sessions open past 5 minutes

  Re-vendor `@ledgerhq/agent-intent-sdk` from `main` `00d6830`. `agent-intent enroll` and `recover` no longer lose the session when the user takes more than 5 minutes to open the link or approve on the device.

- [#22437](https://github.com/LedgerHQ/ledger-live/pull/22437) [`58c1bd3`](https://github.com/LedgerHQ/ledger-live/commit/58c1bd3c42d7698822c7308b8a9cfb06a28744f0) Thanks [@mmysl-ledger-ext](https://github.com/mmysl-ledger-ext)! - Fail `swap status` when `--provider` does not own the swap id.

  The swap API answers `unknown` for a swap id queried under the wrong provider, and the command used to print that as a successful `UNKNOWN` status. It now exits with code 1, and the error names the other allowed provider(s) that know the swap id, so the command can be re-run with the right `--provider`.

  A swap that its own provider still reports as `unknown` (for example, not yet registered by the partner) now also exits with code 1 instead of printing `UNKNOWN`. Callers that poll `swap status` should treat exit code 1 as "maybe not registered yet, retry" rather than a permanent failure.

## 2.11.0

### Minor Changes

- [#23045](https://github.com/LedgerHQ/ledger-live/pull/23045) [`1b2216c`](https://github.com/LedgerHQ/ledger-live/commit/1b2216cfa6763f92595e71b3f7d61bdf1436981d) Thanks [@michaldebek-ext-max](https://github.com/michaldebek-ext-max)! - feat(wallet-cli): add agent-intent swap to propose a swap for human review

  `agent-intent swap --profile <id> --from <currency id> --to <currency id> --amount <amount>` quotes the swap with the Swap API, then signs and submits the best quote the Agent Intent frontend can prepare (oneinch, velora, okx or lifi, with no pending token approval or Permit2) as a Swap intent, and prints the review link. `--provider` narrows the quote, `--to-amount` replaces the quoted amount, and `--dry-run` quotes and validates without submitting. Ethereum mainnet ETH and ERC-20 only; amounts are human units and stay exact.

- [#23105](https://github.com/LedgerHQ/ledger-live/pull/23105) [`4bd9273`](https://github.com/LedgerHQ/ledger-live/commit/4bd9273844b2a964baef76f1a193f405966a3e90) Thanks [@michaldebek-ext-max](https://github.com/michaldebek-ext-max)! - `agent-intent send` proposes Solana sends of SOL or an SPL token (a base58 `--token` mint; Token-2022 is refused) from a Solana mainnet account to a base58 `--to`, with an optional on-chain `--memo` and no fee strategy (NTTVS-953).

- [#23037](https://github.com/LedgerHQ/ledger-live/pull/23037) [`59a6452`](https://github.com/LedgerHQ/ledger-live/commit/59a64522a3f735da61fcea113a178e22faa3de19) Thanks [@michaldebek-ext-max](https://github.com/michaldebek-ext-max)! - feat(wallet-cli): add agent-intent status to read one intent's current state

  `agent-intent status --profile <id> --intent <id>` shows the current status and details of one intent the profile proposed, using its own key. JSON adds `terminal` (true once the state is final, null for a state this version does not know) for shell polling. An unknown id and another agent's intent get the same not-found answer.

- [#23174](https://github.com/LedgerHQ/ledger-live/pull/23174) [`ae6dff8`](https://github.com/LedgerHQ/ledger-live/commit/ae6dff8d85871d230dbbf4af7cd57f2ad7b53303) Thanks [@michaldebek-ext-max](https://github.com/michaldebek-ext-max)! - feat(wallet-cli): add agent-intent cancel to withdraw an intent before the user signs it

  `agent-intent cancel --profile <id> --intent <id>` cancels a `created` or `crafted` intent, after confirmation or with `--yes`. Other known states are refused; a state this version doesn't know is left to the service.

### Patch Changes

- [#23273](https://github.com/LedgerHQ/ledger-live/pull/23273) [`a5e458f`](https://github.com/LedgerHQ/ledger-live/commit/a5e458f5fc1fcc33a1c36efb6995e94730daa552) Thanks [@Justkant](https://github.com/Justkant)! - fix(wallet-cli): point agent-intent enrollment, recovery and intent links at app.agents.ledger(-test).com

## 2.10.0

### Minor Changes

- [#23033](https://github.com/LedgerHQ/ledger-live/pull/23033) [`c53df5b`](https://github.com/LedgerHQ/ledger-live/commit/c53df5b3975babf217153bf3d9a5029411a15097) Thanks [@michaldebek-ext-max](https://github.com/michaldebek-ext-max)! - feat(wallet-cli): add agent-intent intents to list an agent's own intents

  `agent-intent intents --profile <id>` lists the intents an enrolled profile proposed, most recent first, with `--status` filters, `--page-size` and `--cursor` pagination, using the profile's own key. The service scopes the list to that agent. Human output is a table with a next-page hint; `--output json` has stable fields, exact base-unit amounts as strings and `nextCursor`.

- [#22688](https://github.com/LedgerHQ/ledger-live/pull/22688) [`d7571c8`](https://github.com/LedgerHQ/ledger-live/commit/d7571c8da8ab4e5a4b4900d0d77c4ac645a477af) Thanks [@michaldebek-ext-max](https://github.com/michaldebek-ext-max)! - feat(wallet-cli): default agent-intent enroll --source to other and recover every source

  `agent-intent enroll` used to default `--source` to `openclaw`, so every agent that didn't pass it
  showed up as OpenClaw in the Agent Intent frontend. When `--source` is omitted it now defaults to
  `other`; pass `--source openclaw` to keep the previous value. The accepted values are unchanged (the
  SDK's controlled list), and the skill and README now tell agents to always pass the runtime they run
  in. The value is self-declared and not verified. `agent-intent recover` now works for profiles of
  every source, not only `openclaw` and `hermes`, using the updated vendored Agent Intent SDK.

- [#23116](https://github.com/LedgerHQ/ledger-live/pull/23116) [`5f6f6cb`](https://github.com/LedgerHQ/ledger-live/commit/5f6f6cbceb9cd330e828532e614056fd031cb412) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Use the shared account descriptor package for the V1 schema, string form and network mapping

- [#23083](https://github.com/LedgerHQ/ledger-live/pull/23083) [`4c28d72`](https://github.com/LedgerHQ/ledger-live/commit/4c28d726d50493ed3967c1a7eb84392442dfbeb9) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Bump `@ledgerhq/ledger-key-ring-protocol`, `@ledgerhq/hw-ledger-key-ring-protocol` to 1.0.0 and `@ledgerhq/evm-tools` to 2.0.0 (ts-libs). No API change.

- [#22582](https://github.com/LedgerHQ/ledger-live/pull/22582) [`973a17c`](https://github.com/LedgerHQ/ledger-live/commit/973a17c0676d9b81ca7368c0ebfeab01b1a6e5e1) Thanks [@michalmisiejuk-ext-collab](https://github.com/michalmisiejuk-ext-collab)! - Authenticate swap quote requests with a dedicated per-profile API key stored in the OS keychain

- [#22980](https://github.com/LedgerHQ/ledger-live/pull/22980) [`a055b5e`](https://github.com/LedgerHQ/ledger-live/commit/a055b5e1d7b6b50d7fc3c73022707608c06b079e) Thanks [@michaldebek-ext-max](https://github.com/michaldebek-ext-max)! - Fix `agent-intent sync` importing the seed public key instead of the account address for Ethereum and Solana accounts

- [#22992](https://github.com/LedgerHQ/ledger-live/pull/22992) [`ba3682a`](https://github.com/LedgerHQ/ledger-live/commit/ba3682a915168083c073b57879bc57e80606c0b4) Thanks [@michaldebek-ext-max](https://github.com/michaldebek-ext-max)! - Report Ledger Sync accounts that use a derivation mode this wallet-cli version doesn't know as skipped instead of invalid, so `agent-intent sync` doesn't re-pull every time

<!-- changelog-pruned: older entries were removed to keep this file small. Full history is in `git log -p CHANGELOG.md` and in the GitHub release for each version. -->
