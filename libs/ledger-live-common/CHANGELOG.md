# @ledgerhq/live-common

## 39.1.0

### Minor Changes

- [#25576](https://github.com/LedgerHQ/ledger-live/pull/25576) [`7634f5c`](https://github.com/LedgerHQ/ledger-live/commit/7634f5cc4fd11c2de16baf063278884d18623867) Thanks [@jcchevalier-ledger](https://github.com/jcchevalier-ledger)! - Give each operation of a transaction its own id in the generic bridge: internal operations and token operations repeating an account, transaction and type are numbered (`encodeSubOperationId`), as the A4 client does, instead of sharing the first one's id

- [#26342](https://github.com/LedgerHQ/ledger-live/pull/26342) [`6cc11cd`](https://github.com/LedgerHQ/ledger-live/commit/6cc11cdf1565d2befd1018e0e742a5f2cc9ccdfd) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Fix the 6 months timeframe: read the 6M price change from the market API's 200D value, add 6M and 5Y to the mobile asset page with a scrollable timeframe selector, drop 6M from the mobile market filters, and label the desktop market columns "1D Volume" and "Price change"

- [#26052](https://github.com/LedgerHQ/ledger-live/pull/26052) [`e785d62`](https://github.com/LedgerHQ/ledger-live/commit/e785d621b6cd2455c46c579141c596b5ba120e00) Thanks [@alexstapenka-ledger](https://github.com/alexstapenka-ledger)! - Withdraw the SOL stake position dialog a live app opened, unless its transaction is signed, when the live app moves to another origin

- [#26054](https://github.com/LedgerHQ/ledger-live/pull/26054) [`f7acb9b`](https://github.com/LedgerHQ/ledger-live/commit/f7acb9b7e0402ed4d1185ecc272ed47c7f22d049) Thanks [@alexstapenka-ledger](https://github.com/alexstapenka-ledger)! - Withdraw the SOL stake position sheet a live app opened, unless its transaction is signed, when the live app moves to another origin

- [#25391](https://github.com/LedgerHQ/ledger-live/pull/25391) [`0c1e074`](https://github.com/LedgerHQ/ledger-live/commit/0c1e074a80478b571361d4369e592a0c41e80fb1) Thanks [@koda-apps](https://github.com/apps/koda-apps)! - Fix Wallet API exchange and device tracking events

- [#26096](https://github.com/LedgerHQ/ledger-live/pull/26096) [`7dcd26f`](https://github.com/LedgerHQ/ledger-live/commit/7dcd26f7b654e0ad18ccf7df87b88c684912a665) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Move the scan policy and the account candidate from @domain/entity-derivation to @features/platform-account-discovery, and name the candidate's mode legacyDerivationMode

- [#26310](https://github.com/LedgerHQ/ledger-live/pull/26310) [`cab360c`](https://github.com/LedgerHQ/ledger-live/commit/cab360c41bb305d2ee8daa8e9c007a845d0a7caf) Thanks [@francois-guerin-ledger](https://github.com/francois-guerin-ledger)! - Move the Solana wallet types and serialization to live-common and drop the types-live dependency from coin-solana source

- [#26277](https://github.com/LedgerHQ/ledger-live/pull/26277) [`584659d`](https://github.com/LedgerHQ/ledger-live/commit/584659dfddc66833dfc44539d3c6db53a0977ad0) Thanks [@Justkant](https://github.com/Justkant)! - Guard dApp JSON-RPC handlers against malformed params and rejected HTTPS passthrough requests

- [#26301](https://github.com/LedgerHQ/ledger-live/pull/26301) [`79665d8`](https://github.com/LedgerHQ/ledger-live/commit/79665d84617ab0cd8969dc47c0c34028c0312f3a) Thanks [@Justkant](https://github.com/Justkant)! - Support `allowNonOnboardedDevice` and `requireSecureConnection` in `ensureAppReady` and `ConnectAppDeviceAction`

- [#26309](https://github.com/LedgerHQ/ledger-live/pull/26309) [`af4941e`](https://github.com/LedgerHQ/ledger-live/commit/af4941e7b7ccfcee7f026b893541562d8561fe74) Thanks [@francois-guerin-ledger](https://github.com/francois-guerin-ledger)! - Move the Solana signer helpers to live-common and the signer types to live-signer-solana

- [#26174](https://github.com/LedgerHQ/ledger-live/pull/26174) [`14441d3`](https://github.com/LedgerHQ/ledger-live/commit/14441d307ad25dcdd01bcc96a03b57d8d1e48548) Thanks [@dilaouid](https://github.com/dilaouid)! - feat(wallet-api): Describe the live-app manifest dapp per chain family: evm keeps chainID, solana networks use a cluster

- [#26287](https://github.com/LedgerHQ/ledger-live/pull/26287) [`e78e6c9`](https://github.com/LedgerHQ/ledger-live/commit/e78e6c99d8f0ff873f35aabc0feb24d0274b1d3b) Thanks [@Justkant](https://github.com/Justkant)! - Prefer Number.NaN in walletSwitchEthereumChain handler

- [#26292](https://github.com/LedgerHQ/ledger-live/pull/26292) [`b417b77`](https://github.com/LedgerHQ/ledger-live/commit/b417b77a435fdc513a0d09599e8a79e38e84fbb0) Thanks [@Justkant](https://github.com/Justkant)! - Add per-family dApp handler registry keyed by `manifest.dapp.provider` and move the EVM dApp handler and logic into `evm/` subdirectories

- [#26064](https://github.com/LedgerHQ/ledger-live/pull/26064) [`d65f58c`](https://github.com/LedgerHQ/ledger-live/commit/d65f58caf641f395af5c0e5d97ba356ddcd7ed1b) Thanks [@dilaouid](https://github.com/dilaouid)! - feat(tracking): track late operations found by an account sync

- [#26156](https://github.com/LedgerHQ/ledger-live/pull/26156) [`5b8afa9`](https://github.com/LedgerHQ/ledger-live/commit/5b8afa9c5a47c6a475746942036bb954babe09d0) Thanks [@michalmisiejuk-ext-collab](https://github.com/michalmisiejuk-ext-collab)! - Bump ts-libs packages (`@ledgerhq/auth` 0.3.0, `@ledgerhq/devices` 8.19.1, `@ledgerhq/hw-ledger-key-ring-protocol` 1.2.0, `@ledgerhq/hw-transport` 6.37.1, `@ledgerhq/hw-transport-mocker` 6.36.1, `@ledgerhq/ledger-key-ring-protocol` 1.3.0); wallet-cli renews an expiring API token instead of logging in again.

- [#26346](https://github.com/LedgerHQ/ledger-live/pull/26346) [`d5a11d0`](https://github.com/LedgerHQ/ledger-live/commit/d5a11d0e4283870852433d59e0629c864a90ce27) Thanks [@henri-ly](https://github.com/henri-ly)! - Clear the blind-signing live-app context once overlapping signing requests have all settled, whatever order they settle in

- [#26402](https://github.com/LedgerHQ/ledger-live/pull/26402) [`8a4a77e`](https://github.com/LedgerHQ/ledger-live/commit/8a4a77e69a1f92b19557b1719b5e0791c06eddfb) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Replace the desktop toast overlay with the Lumen Toaster, add a Toasts DevTools tool and remove the unused ToastProvider

- [#26214](https://github.com/LedgerHQ/ledger-live/pull/26214) [`fd73056`](https://github.com/LedgerHQ/ledger-live/commit/fd7305623d5cb6515a0338230a9bfedc79e4c65b) Thanks [@vpenskyi-ledger](https://github.com/vpenskyi-ledger)! - Open the swap details from See details before the provider-sent transaction (1inch Fusion) is synced

- [#26455](https://github.com/LedgerHQ/ledger-live/pull/26455) [`c07f403`](https://github.com/LedgerHQ/ledger-live/commit/c07f40350b817dd8b24fc1cbe188d558e5439051) Thanks [@Moustafa-Koterba](https://github.com/Moustafa-Koterba)! - Select the dApp account from the manifest network currencies for any chain family, ignore an initial account that no manifest network supports, and cover the Desktop and Mobile account gates with a Solana manifest

- [#25944](https://github.com/LedgerHQ/ledger-live/pull/25944) [`63a262f`](https://github.com/LedgerHQ/ledger-live/commit/63a262f24c37436d9079a87683657242e46743c4) Thanks [@ishaba](https://github.com/ishaba)! - Check Tronify eligibility once per Send session and offer the sponsored fee only to eligible users

- [#26153](https://github.com/LedgerHQ/ledger-live/pull/26153) [`358397e`](https://github.com/LedgerHQ/ledger-live/commit/358397ee8ab9d78bfd0ee89f729f663329788a6c) Thanks [@qperrot](https://github.com/qperrot)! - Emit a settlement event when a sync confirms, fails or expires a pending operation, gated on the coinObservability flag

- [#25951](https://github.com/LedgerHQ/ledger-live/pull/25951) [`3280a81`](https://github.com/LedgerHQ/ledger-live/commit/3280a81858d4a40d363b59431646fa2361313f47) Thanks [@qperrot](https://github.com/qperrot)! - Keep each Live App's storage under its own key so store IDs can no longer collide; Recover's saved state carries over, other Live Apps start with empty storage

- [#25943](https://github.com/LedgerHQ/ledger-live/pull/25943) [`807a0c2`](https://github.com/LedgerHQ/ledger-live/commit/807a0c2cd8fe82163a85a7fcc607f43a22943382) Thanks [@ishaba](https://github.com/ishaba)! - Refuse the Tronify quote and rent order handlers with a TRONIFY_BLOCKED error for users Tronify blocks, or when its eligibility check fails

- [#26478](https://github.com/LedgerHQ/ledger-live/pull/26478) [`fda351c`](https://github.com/LedgerHQ/ledger-live/commit/fda351cdbb57d9a2c673d331e3008eb82c77616b) Thanks [@francois-guerin-ledger](https://github.com/francois-guerin-ledger)! - Restore the tx payload and the clear text error values in the broadcast log events sent to Datadog

- [#26225](https://github.com/LedgerHQ/ledger-live/pull/26225) [`1f1706d`](https://github.com/LedgerHQ/ledger-live/commit/1f1706df4f7e45418578ef081de29ded1fc9f053) Thanks [@qperrot](https://github.com/qperrot)! - Include the fees of unconfirmed descendants in the minimum fee to speed up or cancel a Bitcoin transaction, and offer speed up or cancel only when the replacement can be built

- [#26089](https://github.com/LedgerHQ/ledger-live/pull/26089) [`99a3f51`](https://github.com/LedgerHQ/ledger-live/commit/99a3f51373b7d08ce74909238ab8ad72bd48a8ec) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Split the account status entity into account existence and account gate, so reading a gate never needs a sync on a family without a gate rule

- [#26055](https://github.com/LedgerHQ/ledger-live/pull/26055) [`ee50de5`](https://github.com/LedgerHQ/ledger-live/commit/ee50de5b194fae68ac9633b34fbbf3872191f3a2) Thanks [@alexstapenka-ledger](https://github.com/alexstapenka-ledger)! - Serve native SOL deposit estimates to the Earn live app behind ptxEarnSolStaking

- [#25696](https://github.com/LedgerHQ/ledger-live/pull/25696) [`4e8aaf4`](https://github.com/LedgerHQ/ledger-live/commit/4e8aaf4a9c4e2a5cf165a1dd594ee696a4a7242f) Thanks [@alexstapenka-ledger](https://github.com/alexstapenka-ledger)! - Serve native SOL deposit estimates to the Earn live app behind ptxEarnSolStaking

- [#26377](https://github.com/LedgerHQ/ledger-live/pull/26377) [`e8a6fee`](https://github.com/LedgerHQ/ledger-live/commit/e8a6fee8405bc100735ebfa7e6f537b8702ad0c0) Thanks [@amaslakov](https://github.com/amaslakov)! - Key Cardano UTXOs by their on-chain output index and rebuild stored UTXOs once, so a failed transaction's collateral return no longer leaves a phantom balance

- [#26197](https://github.com/LedgerHQ/ledger-live/pull/26197) [`3848e8b`](https://github.com/LedgerHQ/ledger-live/commit/3848e8b05f86219fe975f78b8391649597a15d6e) Thanks [@dilaouid](https://github.com/dilaouid)! - Accept device apps whose version satisfies appVersionRange in wallet-api device.transport and device.select

- [#26321](https://github.com/LedgerHQ/ledger-live/pull/26321) [`21b2e6a`](https://github.com/LedgerHQ/ledger-live/commit/21b2e6ac3cc5f9048d397ba5e9d9cbfaf807896a) Thanks [@dilaouid](https://github.com/dilaouid)! - Harden wallet-api local live apps, ref access, exchange token accounts, device handlers and UI promise settlement against missing values and throwing callbacks

- [#26097](https://github.com/LedgerHQ/ledger-live/pull/26097) [`0e28d3e`](https://github.com/LedgerHQ/ledger-live/commit/0e28d3e849e077a12d42f6ca7dcf1f8a944b2c1f) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Import derivation paths from @domain/entity-derivation-path and remove the deprecated @domain/entity-derivation

- [#26279](https://github.com/LedgerHQ/ledger-live/pull/26279) [`121d0ea`](https://github.com/LedgerHQ/ledger-live/commit/121d0ea6aac7b6d0a660afa956bf4e40a1cf4c62) Thanks [@Justkant](https://github.com/Justkant)! - Clean up SonarQube code smells in wallet-api dApp handlers and logic

- [#26288](https://github.com/LedgerHQ/ledger-live/pull/26288) [`2ea727d`](https://github.com/LedgerHQ/ledger-live/commit/2ea727df7036e2f4d80b5e9f9671fea089ff608b) Thanks [@Justkant](https://github.com/Justkant)! - Extract DeviceSessionHandlerDeps type alias in wallet-api device handlers

- [#26311](https://github.com/LedgerHQ/ledger-live/pull/26311) [`771ff95`](https://github.com/LedgerHQ/ledger-live/commit/771ff95b55ae6cca799e9981fa2ff556a948e910) Thanks [@francois-guerin-ledger](https://github.com/francois-guerin-ledger)! - Replace @ledgerhq/logs with the injected context logger in coin-solana

- [#26446](https://github.com/LedgerHQ/ledger-live/pull/26446) [`7bc8fa9`](https://github.com/LedgerHQ/ledger-live/commit/7bc8fa94d87c9e2b6e9cc5452ea85e390f0607d6) Thanks [@cted-ledger](https://github.com/cted-ledger)! - Add an error.group attribute to broadcast failure logs to group them

- [#19509](https://github.com/LedgerHQ/ledger-live/pull/19509) [`be02968`](https://github.com/LedgerHQ/ledger-live/commit/be029687243665357c681f066d08561a54f5cc8d) Thanks [@Justkant](https://github.com/Justkant)! - Split wallet-api `useDappLogic` into granular logic/handlers/react modules mirroring the react.ts/logic.ts split. Internal refactor with no behavior change: the dApp EIP-1193 business logic moves to `wallet-api/logic/dapp`, the JSON-RPC method handlers to `wallet-api/handlers/dapp`, and the hooks (`useDappLogic`, `useDappAccountLogic`, `useDappCurrentAccount`) to `wallet-api/react`. Consumers updated to the new direct module imports.

- [#26302](https://github.com/LedgerHQ/ledger-live/pull/26302) [`d4f44be`](https://github.com/LedgerHQ/ledger-live/commit/d4f44be7a4e85c807124fc94d58bf2636c89e0b2) Thanks [@Justkant](https://github.com/Justkant)! - Support `options.path` in Wallet API `message.sign` for Bitcoin family accounts

- [#15563](https://github.com/LedgerHQ/ledger-live/pull/15563) [`e6a7bc0`](https://github.com/LedgerHQ/ledger-live/commit/e6a7bc05c69f213cefda0b948635e87385f9e7d8) Thanks [@Justkant](https://github.com/Justkant)! - Split monolithic wallet-api `react.ts` and `logic.ts` into granular per-handler/per-hook modules with ref-based handler registration. Internal refactor with no behavior change; consumers updated to direct module imports.

- [#26392](https://github.com/LedgerHQ/ledger-live/pull/26392) [`5022ec0`](https://github.com/LedgerHQ/ledger-live/commit/5022ec080c21b9c27dab469c29de5c8cdd817931) Thanks [@semeano](https://github.com/semeano)! - Verify the Zcash private address on the device in the new receive flow

- [#26444](https://github.com/LedgerHQ/ledger-live/pull/26444) [`8603344`](https://github.com/LedgerHQ/ledger-live/commit/8603344a06c0c893be5da85aaeb9db4e4932c6d1) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Verify the Zcash shielded receive address at the transparent device path the signer derives it from

### Patch Changes

- Updated dependencies [[`990d6fb`](https://github.com/LedgerHQ/ledger-live/commit/990d6fb635eb0ee5ed64ad7ed834f2445d1e6159), [`6cc11cd`](https://github.com/LedgerHQ/ledger-live/commit/6cc11cdf1565d2befd1018e0e742a5f2cc9ccdfd), [`ce314f3`](https://github.com/LedgerHQ/ledger-live/commit/ce314f34500c24ec971468fd4c13e9627be5ce6e), [`28ee3c8`](https://github.com/LedgerHQ/ledger-live/commit/28ee3c82c11b5d0c73aef44314a2ef105b649459), [`559acdc`](https://github.com/LedgerHQ/ledger-live/commit/559acdc84f77d4c962c6053c52c17185c8ca0787), [`7dcd26f`](https://github.com/LedgerHQ/ledger-live/commit/7dcd26f7b654e0ad18ccf7df87b88c684912a665), [`3c61d1a`](https://github.com/LedgerHQ/ledger-live/commit/3c61d1adf2ede13e3436bd607097b7f1298513fc), [`7ff19e7`](https://github.com/LedgerHQ/ledger-live/commit/7ff19e76a0aca141144faeb3e729558dde2447a0), [`cc6ecf7`](https://github.com/LedgerHQ/ledger-live/commit/cc6ecf7b6c21e6fa52d7aee4d1cb3a1b0119ea75), [`7d64d04`](https://github.com/LedgerHQ/ledger-live/commit/7d64d041fad40863e3d80eb5f92319fb8b896b41), [`37bb225`](https://github.com/LedgerHQ/ledger-live/commit/37bb225dc47da8f07f2145556e4f5d232578f1a9), [`cab360c`](https://github.com/LedgerHQ/ledger-live/commit/cab360c41bb305d2ee8daa8e9c007a845d0a7caf), [`c57ecc4`](https://github.com/LedgerHQ/ledger-live/commit/c57ecc4f83064335a46dcf7d356802a12ac7b4af), [`4932eea`](https://github.com/LedgerHQ/ledger-live/commit/4932eea7b4023658f9fe5e800d75de83f3f36afd), [`773506c`](https://github.com/LedgerHQ/ledger-live/commit/773506c00c7bc4b5d44b48dbe261ccf0f14da9db), [`305c715`](https://github.com/LedgerHQ/ledger-live/commit/305c715785c7a3faa92ae22a8e9d62b0476d5d6a), [`8e52893`](https://github.com/LedgerHQ/ledger-live/commit/8e528939906e058d0746ca490af6dbd6448a01b1), [`79665d8`](https://github.com/LedgerHQ/ledger-live/commit/79665d84617ab0cd8969dc47c0c34028c0312f3a), [`afc5557`](https://github.com/LedgerHQ/ledger-live/commit/afc5557496888a3a4ef97196a020568f82e3574d), [`eaa1056`](https://github.com/LedgerHQ/ledger-live/commit/eaa105608cf06738e276107d8f9b426357603ee8), [`af4941e`](https://github.com/LedgerHQ/ledger-live/commit/af4941e7b7ccfcee7f026b893541562d8561fe74), [`9f76e5e`](https://github.com/LedgerHQ/ledger-live/commit/9f76e5e08348038ee26c1331b482b94b0b5eee52), [`cc6ea2e`](https://github.com/LedgerHQ/ledger-live/commit/cc6ea2e8d4224d4900b0b6809cd2ab12bd38c122), [`57a25c5`](https://github.com/LedgerHQ/ledger-live/commit/57a25c57ef6d1fb0f8667ee6cdb6565b051f4be8), [`692aabe`](https://github.com/LedgerHQ/ledger-live/commit/692aabe0577b11ee74be3b72e853956611c7d0d0), [`cf522e0`](https://github.com/LedgerHQ/ledger-live/commit/cf522e0dc5a2a4fd51bca6c9af11590d701bd2a4), [`17970c8`](https://github.com/LedgerHQ/ledger-live/commit/17970c89f5ee3b0a743c302d1ed29d7bf17dfe79), [`bb981c0`](https://github.com/LedgerHQ/ledger-live/commit/bb981c0108a7381a02e593ec6fccd531588a2798), [`a032af1`](https://github.com/LedgerHQ/ledger-live/commit/a032af1e7effcb2b47d4087f63bfcedca62362aa), [`7592550`](https://github.com/LedgerHQ/ledger-live/commit/7592550957f84866a57c51d5d0aead03a02e8832), [`7ff38b6`](https://github.com/LedgerHQ/ledger-live/commit/7ff38b65144977181042cedc536ff3d732ffdd47), [`434dd6e`](https://github.com/LedgerHQ/ledger-live/commit/434dd6e889a9fb79000bf6d3669bbf7a4856c871), [`64726a8`](https://github.com/LedgerHQ/ledger-live/commit/64726a80552d04cc32a5e3cf68c5dc1ee1fdcf11), [`37c48d0`](https://github.com/LedgerHQ/ledger-live/commit/37c48d0f2a7d08a87846f6c3f7b44ff00ae95238), [`f8d3cbd`](https://github.com/LedgerHQ/ledger-live/commit/f8d3cbdbddcd453f5f2e45403472e59db7a9c56f), [`63a262f`](https://github.com/LedgerHQ/ledger-live/commit/63a262f24c37436d9079a87683657242e46743c4), [`0a97c21`](https://github.com/LedgerHQ/ledger-live/commit/0a97c217a51e83f33be3a37fdb02a618e1faed61), [`ae5f881`](https://github.com/LedgerHQ/ledger-live/commit/ae5f8818e962abe892a779767fa9fc32ef7243f9), [`3fa387a`](https://github.com/LedgerHQ/ledger-live/commit/3fa387a04470777fd21375c25e0c452a21a55686), [`32c77ab`](https://github.com/LedgerHQ/ledger-live/commit/32c77abb0e57a4b6164e503d6910d6c54bfdd143), [`358397e`](https://github.com/LedgerHQ/ledger-live/commit/358397ee8ab9d78bfd0ee89f729f663329788a6c), [`6fe0fce`](https://github.com/LedgerHQ/ledger-live/commit/6fe0fce1eca6af2fbe3f540c610da00da0769e56), [`5cafbb0`](https://github.com/LedgerHQ/ledger-live/commit/5cafbb0bb1f898af60226ce1bc2d21900a248337), [`af56903`](https://github.com/LedgerHQ/ledger-live/commit/af569036e6e30cea13ba4df8833662573539b9fe), [`1f1706d`](https://github.com/LedgerHQ/ledger-live/commit/1f1706df4f7e45418578ef081de29ded1fc9f053), [`d0011f7`](https://github.com/LedgerHQ/ledger-live/commit/d0011f71ea1a610e04c4b9054919dc451fc21801), [`99a3f51`](https://github.com/LedgerHQ/ledger-live/commit/99a3f51373b7d08ce74909238ab8ad72bd48a8ec), [`4e8aaf4`](https://github.com/LedgerHQ/ledger-live/commit/4e8aaf4a9c4e2a5cf165a1dd594ee696a4a7242f), [`e8a6fee`](https://github.com/LedgerHQ/ledger-live/commit/e8a6fee8405bc100735ebfa7e6f537b8702ad0c0), [`0e28d3e`](https://github.com/LedgerHQ/ledger-live/commit/0e28d3e849e077a12d42f6ca7dcf1f8a944b2c1f), [`771ff95`](https://github.com/LedgerHQ/ledger-live/commit/771ff95b55ae6cca799e9981fa2ff556a948e910), [`99b117d`](https://github.com/LedgerHQ/ledger-live/commit/99b117d91515c38ae54e105ad59ee6c485f97a03), [`5022ec0`](https://github.com/LedgerHQ/ledger-live/commit/5022ec080c21b9c27dab469c29de5c8cdd817931)]:
  - @ledgerhq/coin-sui@3.1.0
  - @domain/api-aggregated-assets@0.10.0
  - @shared/feature-flags@0.35.0
  - @features/platform-aggregated-assets@0.9.0
  - @features/platform-account-discovery@0.4.0
  - @domain/entity-account@0.7.0
  - @ledgerhq/coin-cosmos@4.2.0
  - @ledgerhq/coin-polkadot@9.7.0
  - @ledgerhq/coin-solana@5.0.0
  - @ledgerhq/coin-tron@10.8.0
  - @ledgerhq/coin-aleo@2.14.0
  - @ledgerhq/live-dmk-shared@0.44.0
  - @ledgerhq/coin-bitcoin@1.6.0
  - @ledgerhq/wallet-btc@2.1.0
  - @features/platform-device-intent@5.7.0
  - @ledgerhq/coin-hedera@3.6.0
  - @ledgerhq/hw-app-eth@7.15.0
  - @ledgerhq/live-signer-solana@0.25.0
  - @ledgerhq/transaction-observability@0.10.0
  - @domain/entity-currency-crypto@0.23.0
  - @ledgerhq/coin-stacks@0.39.0
  - @ledgerhq/coin-multiversx@1.10.0
  - @ledgerhq/coin-icon@0.35.0
  - @ledgerhq/coin-internet_computer@5.1.0
  - @ledgerhq/coin-ton@1.1.0
  - @ledgerhq/coin-aptos@4.10.0
  - @ledgerhq/coin-filecoin@3.3.0
  - @ledgerhq/coin-kaspa@2.10.0
  - @ledgerhq/coin-near@1.11.0
  - @ledgerhq/coin-cardano@4.1.0
  - @ledgerhq/coin-concordium@3.1.0
  - @features/platform-coin-observability@0.5.0
  - @ledgerhq/live-signer-evm@0.26.0
  - @domain/entity-derivation-path@0.5.0
  - @domain/entity-account-name@0.7.0
  - @domain/entity-account-existence@0.2.0
  - @domain/entity-account-gate@0.3.0
  - @features/platform-account-source-coin-module@0.7.0
  - @domain/entity-account-descriptor@0.10.0
  - @domain/entity-account-receive@0.3.0
  - @domain/api-account-data@0.9.0
  - @ledgerhq/coin-zcash@1.5.0
  - @ledgerhq/live-signer-zcash@0.15.0
  - @ledgerhq/ledger-wallet-framework@4.1.0
  - @ledgerhq/asset-aggregation@0.20.3
  - @features/platform-feature-flags@0.13.4
  - @features/platform-feature-flags-firebase@0.1.9
  - @domain/api-market-countervalues@0.5.2
  - @domain/entity-account-balance@0.5.1
  - @domain/entity-account-balance-history@0.4.2
  - @domain/entity-account-context@0.2.2
  - @domain/entity-account-data@0.7.2
  - @domain/entity-account-operation@0.5.1
  - @domain/entity-account-staking@0.2.1
  - @ledgerhq/live-signer-cosmos@0.6.10
  - @ledgerhq/live-signer-polkadot@0.1.10
  - @ledgerhq/live-signer-aleo@0.20.2
  - @ledgerhq/live-signer-tron@0.2.10
  - @domain/entity-interest-rate@0.4.1
  - @ledgerhq/coin-celo@5.0.1
  - @ledgerhq/live-signer-celo@1.2.19
  - @domain/api-currency-token@0.9.3
  - @domain/api-market-chart@0.2.2
  - @domain/api-swap-quotes@0.4.3
  - @domain/entity-currency@0.5.4
  - @domain/entity-currency-token@0.6.3
  - @domain/entity-market-countervalues@0.6.3
  - @domain/entity-network@0.2.2
  - @features/platform-account-analytics@0.2.0
  - @features/platform-market-countervalues@0.6.3
  - @ledgerhq/live-signer-icp@0.1.18
  - @ledgerhq/live-signer-concordium@0.9.11
  - @ledgerhq/coin-algorand@2.7.2
  - @ledgerhq/coin-canton@4.1.1
  - @ledgerhq/coin-casper@3.9.3
  - @ledgerhq/coin-mina@1.27.3
  - @ledgerhq/coin-vechain@4.7.3
  - @ledgerhq/live-signer-canton@0.9.32

## 39.1.0-next.0

### Minor Changes

- [#25576](https://github.com/LedgerHQ/ledger-live/pull/25576) [`7634f5c`](https://github.com/LedgerHQ/ledger-live/commit/7634f5cc4fd11c2de16baf063278884d18623867) Thanks [@jcchevalier-ledger](https://github.com/jcchevalier-ledger)! - Give each operation of a transaction its own id in the generic bridge: internal operations and token operations repeating an account, transaction and type are numbered (`encodeSubOperationId`), as the A4 client does, instead of sharing the first one's id

- [#26342](https://github.com/LedgerHQ/ledger-live/pull/26342) [`6cc11cd`](https://github.com/LedgerHQ/ledger-live/commit/6cc11cdf1565d2befd1018e0e742a5f2cc9ccdfd) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Fix the 6 months timeframe: read the 6M price change from the market API's 200D value, add 6M and 5Y to the mobile asset page with a scrollable timeframe selector, drop 6M from the mobile market filters, and label the desktop market columns "1D Volume" and "Price change"

- [#26052](https://github.com/LedgerHQ/ledger-live/pull/26052) [`e785d62`](https://github.com/LedgerHQ/ledger-live/commit/e785d621b6cd2455c46c579141c596b5ba120e00) Thanks [@alexstapenka-ledger](https://github.com/alexstapenka-ledger)! - Withdraw the SOL stake position dialog a live app opened, unless its transaction is signed, when the live app moves to another origin

- [#26054](https://github.com/LedgerHQ/ledger-live/pull/26054) [`f7acb9b`](https://github.com/LedgerHQ/ledger-live/commit/f7acb9b7e0402ed4d1185ecc272ed47c7f22d049) Thanks [@alexstapenka-ledger](https://github.com/alexstapenka-ledger)! - Withdraw the SOL stake position sheet a live app opened, unless its transaction is signed, when the live app moves to another origin

- [#25391](https://github.com/LedgerHQ/ledger-live/pull/25391) [`0c1e074`](https://github.com/LedgerHQ/ledger-live/commit/0c1e074a80478b571361d4369e592a0c41e80fb1) Thanks [@koda-apps](https://github.com/apps/koda-apps)! - Fix Wallet API exchange and device tracking events

- [#26096](https://github.com/LedgerHQ/ledger-live/pull/26096) [`7dcd26f`](https://github.com/LedgerHQ/ledger-live/commit/7dcd26f7b654e0ad18ccf7df87b88c684912a665) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Move the scan policy and the account candidate from @domain/entity-derivation to @features/platform-account-discovery, and name the candidate's mode legacyDerivationMode

- [#26310](https://github.com/LedgerHQ/ledger-live/pull/26310) [`cab360c`](https://github.com/LedgerHQ/ledger-live/commit/cab360c41bb305d2ee8daa8e9c007a845d0a7caf) Thanks [@francois-guerin-ledger](https://github.com/francois-guerin-ledger)! - Move the Solana wallet types and serialization to live-common and drop the types-live dependency from coin-solana source

- [#26277](https://github.com/LedgerHQ/ledger-live/pull/26277) [`584659d`](https://github.com/LedgerHQ/ledger-live/commit/584659dfddc66833dfc44539d3c6db53a0977ad0) Thanks [@Justkant](https://github.com/Justkant)! - Guard dApp JSON-RPC handlers against malformed params and rejected HTTPS passthrough requests

- [#26301](https://github.com/LedgerHQ/ledger-live/pull/26301) [`79665d8`](https://github.com/LedgerHQ/ledger-live/commit/79665d84617ab0cd8969dc47c0c34028c0312f3a) Thanks [@Justkant](https://github.com/Justkant)! - Support `allowNonOnboardedDevice` and `requireSecureConnection` in `ensureAppReady` and `ConnectAppDeviceAction`

- [#26309](https://github.com/LedgerHQ/ledger-live/pull/26309) [`af4941e`](https://github.com/LedgerHQ/ledger-live/commit/af4941e7b7ccfcee7f026b893541562d8561fe74) Thanks [@francois-guerin-ledger](https://github.com/francois-guerin-ledger)! - Move the Solana signer helpers to live-common and the signer types to live-signer-solana

- [#26174](https://github.com/LedgerHQ/ledger-live/pull/26174) [`14441d3`](https://github.com/LedgerHQ/ledger-live/commit/14441d307ad25dcdd01bcc96a03b57d8d1e48548) Thanks [@dilaouid](https://github.com/dilaouid)! - feat(wallet-api): Describe the live-app manifest dapp per chain family: evm keeps chainID, solana networks use a cluster

- [#26287](https://github.com/LedgerHQ/ledger-live/pull/26287) [`e78e6c9`](https://github.com/LedgerHQ/ledger-live/commit/e78e6c99d8f0ff873f35aabc0feb24d0274b1d3b) Thanks [@Justkant](https://github.com/Justkant)! - Prefer Number.NaN in walletSwitchEthereumChain handler

- [#26292](https://github.com/LedgerHQ/ledger-live/pull/26292) [`b417b77`](https://github.com/LedgerHQ/ledger-live/commit/b417b77a435fdc513a0d09599e8a79e38e84fbb0) Thanks [@Justkant](https://github.com/Justkant)! - Add per-family dApp handler registry keyed by `manifest.dapp.provider` and move the EVM dApp handler and logic into `evm/` subdirectories

- [#26064](https://github.com/LedgerHQ/ledger-live/pull/26064) [`d65f58c`](https://github.com/LedgerHQ/ledger-live/commit/d65f58caf641f395af5c0e5d97ba356ddcd7ed1b) Thanks [@dilaouid](https://github.com/dilaouid)! - feat(tracking): track late operations found by an account sync

- [#26156](https://github.com/LedgerHQ/ledger-live/pull/26156) [`5b8afa9`](https://github.com/LedgerHQ/ledger-live/commit/5b8afa9c5a47c6a475746942036bb954babe09d0) Thanks [@michalmisiejuk-ext-collab](https://github.com/michalmisiejuk-ext-collab)! - Bump ts-libs packages (`@ledgerhq/auth` 0.3.0, `@ledgerhq/devices` 8.19.1, `@ledgerhq/hw-ledger-key-ring-protocol` 1.2.0, `@ledgerhq/hw-transport` 6.37.1, `@ledgerhq/hw-transport-mocker` 6.36.1, `@ledgerhq/ledger-key-ring-protocol` 1.3.0); wallet-cli renews an expiring API token instead of logging in again.

- [#26346](https://github.com/LedgerHQ/ledger-live/pull/26346) [`d5a11d0`](https://github.com/LedgerHQ/ledger-live/commit/d5a11d0e4283870852433d59e0629c864a90ce27) Thanks [@henri-ly](https://github.com/henri-ly)! - Clear the blind-signing live-app context once overlapping signing requests have all settled, whatever order they settle in

- [#26402](https://github.com/LedgerHQ/ledger-live/pull/26402) [`8a4a77e`](https://github.com/LedgerHQ/ledger-live/commit/8a4a77e69a1f92b19557b1719b5e0791c06eddfb) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Replace the desktop toast overlay with the Lumen Toaster, add a Toasts DevTools tool and remove the unused ToastProvider

- [#26214](https://github.com/LedgerHQ/ledger-live/pull/26214) [`fd73056`](https://github.com/LedgerHQ/ledger-live/commit/fd7305623d5cb6515a0338230a9bfedc79e4c65b) Thanks [@vpenskyi-ledger](https://github.com/vpenskyi-ledger)! - Open the swap details from See details before the provider-sent transaction (1inch Fusion) is synced

- [#26455](https://github.com/LedgerHQ/ledger-live/pull/26455) [`c07f403`](https://github.com/LedgerHQ/ledger-live/commit/c07f40350b817dd8b24fc1cbe188d558e5439051) Thanks [@Moustafa-Koterba](https://github.com/Moustafa-Koterba)! - Select the dApp account from the manifest network currencies for any chain family, ignore an initial account that no manifest network supports, and cover the Desktop and Mobile account gates with a Solana manifest

- [#25944](https://github.com/LedgerHQ/ledger-live/pull/25944) [`63a262f`](https://github.com/LedgerHQ/ledger-live/commit/63a262f24c37436d9079a87683657242e46743c4) Thanks [@ishaba](https://github.com/ishaba)! - Check Tronify eligibility once per Send session and offer the sponsored fee only to eligible users

- [#26153](https://github.com/LedgerHQ/ledger-live/pull/26153) [`358397e`](https://github.com/LedgerHQ/ledger-live/commit/358397ee8ab9d78bfd0ee89f729f663329788a6c) Thanks [@qperrot](https://github.com/qperrot)! - Emit a settlement event when a sync confirms, fails or expires a pending operation, gated on the coinObservability flag

- [#25951](https://github.com/LedgerHQ/ledger-live/pull/25951) [`3280a81`](https://github.com/LedgerHQ/ledger-live/commit/3280a81858d4a40d363b59431646fa2361313f47) Thanks [@qperrot](https://github.com/qperrot)! - Keep each Live App's storage under its own key so store IDs can no longer collide; Recover's saved state carries over, other Live Apps start with empty storage

- [#25943](https://github.com/LedgerHQ/ledger-live/pull/25943) [`807a0c2`](https://github.com/LedgerHQ/ledger-live/commit/807a0c2cd8fe82163a85a7fcc607f43a22943382) Thanks [@ishaba](https://github.com/ishaba)! - Refuse the Tronify quote and rent order handlers with a TRONIFY_BLOCKED error for users Tronify blocks, or when its eligibility check fails

- [#26478](https://github.com/LedgerHQ/ledger-live/pull/26478) [`fda351c`](https://github.com/LedgerHQ/ledger-live/commit/fda351cdbb57d9a2c673d331e3008eb82c77616b) Thanks [@francois-guerin-ledger](https://github.com/francois-guerin-ledger)! - Restore the tx payload and the clear text error values in the broadcast log events sent to Datadog

- [#26225](https://github.com/LedgerHQ/ledger-live/pull/26225) [`1f1706d`](https://github.com/LedgerHQ/ledger-live/commit/1f1706df4f7e45418578ef081de29ded1fc9f053) Thanks [@qperrot](https://github.com/qperrot)! - Include the fees of unconfirmed descendants in the minimum fee to speed up or cancel a Bitcoin transaction, and offer speed up or cancel only when the replacement can be built

- [#26089](https://github.com/LedgerHQ/ledger-live/pull/26089) [`99a3f51`](https://github.com/LedgerHQ/ledger-live/commit/99a3f51373b7d08ce74909238ab8ad72bd48a8ec) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Split the account status entity into account existence and account gate, so reading a gate never needs a sync on a family without a gate rule

- [#26055](https://github.com/LedgerHQ/ledger-live/pull/26055) [`ee50de5`](https://github.com/LedgerHQ/ledger-live/commit/ee50de5b194fae68ac9633b34fbbf3872191f3a2) Thanks [@alexstapenka-ledger](https://github.com/alexstapenka-ledger)! - Serve native SOL deposit estimates to the Earn live app behind ptxEarnSolStaking

- [#25696](https://github.com/LedgerHQ/ledger-live/pull/25696) [`4e8aaf4`](https://github.com/LedgerHQ/ledger-live/commit/4e8aaf4a9c4e2a5cf165a1dd594ee696a4a7242f) Thanks [@alexstapenka-ledger](https://github.com/alexstapenka-ledger)! - Serve native SOL deposit estimates to the Earn live app behind ptxEarnSolStaking

- [#26377](https://github.com/LedgerHQ/ledger-live/pull/26377) [`e8a6fee`](https://github.com/LedgerHQ/ledger-live/commit/e8a6fee8405bc100735ebfa7e6f537b8702ad0c0) Thanks [@amaslakov](https://github.com/amaslakov)! - Key Cardano UTXOs by their on-chain output index and rebuild stored UTXOs once, so a failed transaction's collateral return no longer leaves a phantom balance

- [#26197](https://github.com/LedgerHQ/ledger-live/pull/26197) [`3848e8b`](https://github.com/LedgerHQ/ledger-live/commit/3848e8b05f86219fe975f78b8391649597a15d6e) Thanks [@dilaouid](https://github.com/dilaouid)! - Accept device apps whose version satisfies appVersionRange in wallet-api device.transport and device.select

- [#26321](https://github.com/LedgerHQ/ledger-live/pull/26321) [`21b2e6a`](https://github.com/LedgerHQ/ledger-live/commit/21b2e6ac3cc5f9048d397ba5e9d9cbfaf807896a) Thanks [@dilaouid](https://github.com/dilaouid)! - Harden wallet-api local live apps, ref access, exchange token accounts, device handlers and UI promise settlement against missing values and throwing callbacks

- [#26097](https://github.com/LedgerHQ/ledger-live/pull/26097) [`0e28d3e`](https://github.com/LedgerHQ/ledger-live/commit/0e28d3e849e077a12d42f6ca7dcf1f8a944b2c1f) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Import derivation paths from @domain/entity-derivation-path and remove the deprecated @domain/entity-derivation

- [#26279](https://github.com/LedgerHQ/ledger-live/pull/26279) [`121d0ea`](https://github.com/LedgerHQ/ledger-live/commit/121d0ea6aac7b6d0a660afa956bf4e40a1cf4c62) Thanks [@Justkant](https://github.com/Justkant)! - Clean up SonarQube code smells in wallet-api dApp handlers and logic

- [#26288](https://github.com/LedgerHQ/ledger-live/pull/26288) [`2ea727d`](https://github.com/LedgerHQ/ledger-live/commit/2ea727df7036e2f4d80b5e9f9671fea089ff608b) Thanks [@Justkant](https://github.com/Justkant)! - Extract DeviceSessionHandlerDeps type alias in wallet-api device handlers

- [#26311](https://github.com/LedgerHQ/ledger-live/pull/26311) [`771ff95`](https://github.com/LedgerHQ/ledger-live/commit/771ff95b55ae6cca799e9981fa2ff556a948e910) Thanks [@francois-guerin-ledger](https://github.com/francois-guerin-ledger)! - Replace @ledgerhq/logs with the injected context logger in coin-solana

- [#26446](https://github.com/LedgerHQ/ledger-live/pull/26446) [`7bc8fa9`](https://github.com/LedgerHQ/ledger-live/commit/7bc8fa94d87c9e2b6e9cc5452ea85e390f0607d6) Thanks [@cted-ledger](https://github.com/cted-ledger)! - Add an error.group attribute to broadcast failure logs to group them

- [#19509](https://github.com/LedgerHQ/ledger-live/pull/19509) [`be02968`](https://github.com/LedgerHQ/ledger-live/commit/be029687243665357c681f066d08561a54f5cc8d) Thanks [@Justkant](https://github.com/Justkant)! - Split wallet-api `useDappLogic` into granular logic/handlers/react modules mirroring the react.ts/logic.ts split. Internal refactor with no behavior change: the dApp EIP-1193 business logic moves to `wallet-api/logic/dapp`, the JSON-RPC method handlers to `wallet-api/handlers/dapp`, and the hooks (`useDappLogic`, `useDappAccountLogic`, `useDappCurrentAccount`) to `wallet-api/react`. Consumers updated to the new direct module imports.

- [#26302](https://github.com/LedgerHQ/ledger-live/pull/26302) [`d4f44be`](https://github.com/LedgerHQ/ledger-live/commit/d4f44be7a4e85c807124fc94d58bf2636c89e0b2) Thanks [@Justkant](https://github.com/Justkant)! - Support `options.path` in Wallet API `message.sign` for Bitcoin family accounts

- [#15563](https://github.com/LedgerHQ/ledger-live/pull/15563) [`e6a7bc0`](https://github.com/LedgerHQ/ledger-live/commit/e6a7bc05c69f213cefda0b948635e87385f9e7d8) Thanks [@Justkant](https://github.com/Justkant)! - Split monolithic wallet-api `react.ts` and `logic.ts` into granular per-handler/per-hook modules with ref-based handler registration. Internal refactor with no behavior change; consumers updated to direct module imports.

- [#26392](https://github.com/LedgerHQ/ledger-live/pull/26392) [`5022ec0`](https://github.com/LedgerHQ/ledger-live/commit/5022ec080c21b9c27dab469c29de5c8cdd817931) Thanks [@semeano](https://github.com/semeano)! - Verify the Zcash private address on the device in the new receive flow

- [#26444](https://github.com/LedgerHQ/ledger-live/pull/26444) [`8603344`](https://github.com/LedgerHQ/ledger-live/commit/8603344a06c0c893be5da85aaeb9db4e4932c6d1) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Verify the Zcash shielded receive address at the transparent device path the signer derives it from

### Patch Changes

- Updated dependencies [[`990d6fb`](https://github.com/LedgerHQ/ledger-live/commit/990d6fb635eb0ee5ed64ad7ed834f2445d1e6159), [`6cc11cd`](https://github.com/LedgerHQ/ledger-live/commit/6cc11cdf1565d2befd1018e0e742a5f2cc9ccdfd), [`ce314f3`](https://github.com/LedgerHQ/ledger-live/commit/ce314f34500c24ec971468fd4c13e9627be5ce6e), [`28ee3c8`](https://github.com/LedgerHQ/ledger-live/commit/28ee3c82c11b5d0c73aef44314a2ef105b649459), [`559acdc`](https://github.com/LedgerHQ/ledger-live/commit/559acdc84f77d4c962c6053c52c17185c8ca0787), [`7dcd26f`](https://github.com/LedgerHQ/ledger-live/commit/7dcd26f7b654e0ad18ccf7df87b88c684912a665), [`3c61d1a`](https://github.com/LedgerHQ/ledger-live/commit/3c61d1adf2ede13e3436bd607097b7f1298513fc), [`7ff19e7`](https://github.com/LedgerHQ/ledger-live/commit/7ff19e76a0aca141144faeb3e729558dde2447a0), [`cc6ecf7`](https://github.com/LedgerHQ/ledger-live/commit/cc6ecf7b6c21e6fa52d7aee4d1cb3a1b0119ea75), [`7d64d04`](https://github.com/LedgerHQ/ledger-live/commit/7d64d041fad40863e3d80eb5f92319fb8b896b41), [`37bb225`](https://github.com/LedgerHQ/ledger-live/commit/37bb225dc47da8f07f2145556e4f5d232578f1a9), [`cab360c`](https://github.com/LedgerHQ/ledger-live/commit/cab360c41bb305d2ee8daa8e9c007a845d0a7caf), [`c57ecc4`](https://github.com/LedgerHQ/ledger-live/commit/c57ecc4f83064335a46dcf7d356802a12ac7b4af), [`4932eea`](https://github.com/LedgerHQ/ledger-live/commit/4932eea7b4023658f9fe5e800d75de83f3f36afd), [`773506c`](https://github.com/LedgerHQ/ledger-live/commit/773506c00c7bc4b5d44b48dbe261ccf0f14da9db), [`305c715`](https://github.com/LedgerHQ/ledger-live/commit/305c715785c7a3faa92ae22a8e9d62b0476d5d6a), [`8e52893`](https://github.com/LedgerHQ/ledger-live/commit/8e528939906e058d0746ca490af6dbd6448a01b1), [`79665d8`](https://github.com/LedgerHQ/ledger-live/commit/79665d84617ab0cd8969dc47c0c34028c0312f3a), [`afc5557`](https://github.com/LedgerHQ/ledger-live/commit/afc5557496888a3a4ef97196a020568f82e3574d), [`eaa1056`](https://github.com/LedgerHQ/ledger-live/commit/eaa105608cf06738e276107d8f9b426357603ee8), [`af4941e`](https://github.com/LedgerHQ/ledger-live/commit/af4941e7b7ccfcee7f026b893541562d8561fe74), [`9f76e5e`](https://github.com/LedgerHQ/ledger-live/commit/9f76e5e08348038ee26c1331b482b94b0b5eee52), [`cc6ea2e`](https://github.com/LedgerHQ/ledger-live/commit/cc6ea2e8d4224d4900b0b6809cd2ab12bd38c122), [`57a25c5`](https://github.com/LedgerHQ/ledger-live/commit/57a25c57ef6d1fb0f8667ee6cdb6565b051f4be8), [`692aabe`](https://github.com/LedgerHQ/ledger-live/commit/692aabe0577b11ee74be3b72e853956611c7d0d0), [`cf522e0`](https://github.com/LedgerHQ/ledger-live/commit/cf522e0dc5a2a4fd51bca6c9af11590d701bd2a4), [`17970c8`](https://github.com/LedgerHQ/ledger-live/commit/17970c89f5ee3b0a743c302d1ed29d7bf17dfe79), [`bb981c0`](https://github.com/LedgerHQ/ledger-live/commit/bb981c0108a7381a02e593ec6fccd531588a2798), [`a032af1`](https://github.com/LedgerHQ/ledger-live/commit/a032af1e7effcb2b47d4087f63bfcedca62362aa), [`7592550`](https://github.com/LedgerHQ/ledger-live/commit/7592550957f84866a57c51d5d0aead03a02e8832), [`7ff38b6`](https://github.com/LedgerHQ/ledger-live/commit/7ff38b65144977181042cedc536ff3d732ffdd47), [`434dd6e`](https://github.com/LedgerHQ/ledger-live/commit/434dd6e889a9fb79000bf6d3669bbf7a4856c871), [`64726a8`](https://github.com/LedgerHQ/ledger-live/commit/64726a80552d04cc32a5e3cf68c5dc1ee1fdcf11), [`37c48d0`](https://github.com/LedgerHQ/ledger-live/commit/37c48d0f2a7d08a87846f6c3f7b44ff00ae95238), [`f8d3cbd`](https://github.com/LedgerHQ/ledger-live/commit/f8d3cbdbddcd453f5f2e45403472e59db7a9c56f), [`63a262f`](https://github.com/LedgerHQ/ledger-live/commit/63a262f24c37436d9079a87683657242e46743c4), [`0a97c21`](https://github.com/LedgerHQ/ledger-live/commit/0a97c217a51e83f33be3a37fdb02a618e1faed61), [`ae5f881`](https://github.com/LedgerHQ/ledger-live/commit/ae5f8818e962abe892a779767fa9fc32ef7243f9), [`3fa387a`](https://github.com/LedgerHQ/ledger-live/commit/3fa387a04470777fd21375c25e0c452a21a55686), [`32c77ab`](https://github.com/LedgerHQ/ledger-live/commit/32c77abb0e57a4b6164e503d6910d6c54bfdd143), [`358397e`](https://github.com/LedgerHQ/ledger-live/commit/358397ee8ab9d78bfd0ee89f729f663329788a6c), [`6fe0fce`](https://github.com/LedgerHQ/ledger-live/commit/6fe0fce1eca6af2fbe3f540c610da00da0769e56), [`5cafbb0`](https://github.com/LedgerHQ/ledger-live/commit/5cafbb0bb1f898af60226ce1bc2d21900a248337), [`af56903`](https://github.com/LedgerHQ/ledger-live/commit/af569036e6e30cea13ba4df8833662573539b9fe), [`1f1706d`](https://github.com/LedgerHQ/ledger-live/commit/1f1706df4f7e45418578ef081de29ded1fc9f053), [`d0011f7`](https://github.com/LedgerHQ/ledger-live/commit/d0011f71ea1a610e04c4b9054919dc451fc21801), [`99a3f51`](https://github.com/LedgerHQ/ledger-live/commit/99a3f51373b7d08ce74909238ab8ad72bd48a8ec), [`4e8aaf4`](https://github.com/LedgerHQ/ledger-live/commit/4e8aaf4a9c4e2a5cf165a1dd594ee696a4a7242f), [`e8a6fee`](https://github.com/LedgerHQ/ledger-live/commit/e8a6fee8405bc100735ebfa7e6f537b8702ad0c0), [`0e28d3e`](https://github.com/LedgerHQ/ledger-live/commit/0e28d3e849e077a12d42f6ca7dcf1f8a944b2c1f), [`771ff95`](https://github.com/LedgerHQ/ledger-live/commit/771ff95b55ae6cca799e9981fa2ff556a948e910), [`99b117d`](https://github.com/LedgerHQ/ledger-live/commit/99b117d91515c38ae54e105ad59ee6c485f97a03), [`5022ec0`](https://github.com/LedgerHQ/ledger-live/commit/5022ec080c21b9c27dab469c29de5c8cdd817931)]:
  - @ledgerhq/coin-sui@3.1.0-next.0
  - @domain/api-aggregated-assets@0.10.0-next.0
  - @shared/feature-flags@0.35.0-next.0
  - @features/platform-aggregated-assets@0.9.0-next.0
  - @features/platform-account-discovery@0.4.0-next.0
  - @domain/entity-account@0.7.0-next.0
  - @ledgerhq/coin-cosmos@4.2.0-next.0
  - @ledgerhq/coin-polkadot@9.7.0-next.0
  - @ledgerhq/coin-solana@5.0.0-next.0
  - @ledgerhq/coin-tron@10.8.0-next.0
  - @ledgerhq/coin-aleo@2.14.0-next.0
  - @ledgerhq/live-dmk-shared@0.44.0-next.0
  - @ledgerhq/coin-bitcoin@1.6.0-next.0
  - @ledgerhq/wallet-btc@2.1.0-next.0
  - @features/platform-device-intent@5.7.0-next.0
  - @ledgerhq/coin-hedera@3.6.0-next.0
  - @ledgerhq/hw-app-eth@7.15.0-next.0
  - @ledgerhq/live-signer-solana@0.25.0-next.0
  - @ledgerhq/transaction-observability@0.10.0-next.0
  - @domain/entity-currency-crypto@0.23.0-next.0
  - @ledgerhq/coin-stacks@0.39.0-next.0
  - @ledgerhq/coin-multiversx@1.10.0-next.0
  - @ledgerhq/coin-icon@0.35.0-next.0
  - @ledgerhq/coin-internet_computer@5.1.0-next.0
  - @ledgerhq/coin-ton@1.1.0-next.0
  - @ledgerhq/coin-aptos@4.10.0-next.0
  - @ledgerhq/coin-filecoin@3.3.0-next.0
  - @ledgerhq/coin-kaspa@2.10.0-next.0
  - @ledgerhq/coin-near@1.11.0-next.0
  - @ledgerhq/coin-cardano@4.1.0-next.0
  - @ledgerhq/coin-concordium@3.1.0-next.0
  - @features/platform-coin-observability@0.5.0-next.0
  - @ledgerhq/live-signer-evm@0.26.0-next.0
  - @domain/entity-derivation-path@0.5.0-next.0
  - @domain/entity-account-name@0.7.0-next.0
  - @domain/entity-account-existence@0.2.0-next.0
  - @domain/entity-account-gate@0.3.0-next.0
  - @features/platform-account-source-coin-module@0.7.0-next.0
  - @domain/entity-account-descriptor@0.10.0-next.0
  - @domain/entity-account-receive@0.3.0-next.0
  - @domain/api-account-data@0.9.0-next.0
  - @ledgerhq/coin-zcash@1.5.0-next.0
  - @ledgerhq/live-signer-zcash@0.15.0-next.0
  - @ledgerhq/ledger-wallet-framework@4.1.0-next.0
  - @ledgerhq/asset-aggregation@0.20.3-next.0
  - @features/platform-feature-flags@0.13.4-next.0
  - @features/platform-feature-flags-firebase@0.1.9-next.0
  - @domain/api-market-countervalues@0.5.2-next.0
  - @domain/entity-account-balance@0.5.1-next.0
  - @domain/entity-account-balance-history@0.4.2-next.0
  - @domain/entity-account-context@0.2.2-next.0
  - @domain/entity-account-data@0.7.2-next.0
  - @domain/entity-account-operation@0.5.1-next.0
  - @domain/entity-account-staking@0.2.1-next.0
  - @ledgerhq/live-signer-cosmos@0.6.10-next.0
  - @ledgerhq/live-signer-polkadot@0.1.10-next.0
  - @ledgerhq/live-signer-aleo@0.20.2-next.0
  - @ledgerhq/live-signer-tron@0.2.10-next.0
  - @domain/entity-interest-rate@0.4.1-next.0
  - @ledgerhq/coin-celo@5.0.1-next.0
  - @ledgerhq/live-signer-celo@1.2.19-next.0
  - @domain/api-currency-token@0.9.3-next.0
  - @domain/api-market-chart@0.2.2-next.0
  - @domain/api-swap-quotes@0.4.3-next.0
  - @domain/entity-currency@0.5.4-next.0
  - @domain/entity-currency-token@0.6.3-next.0
  - @domain/entity-market-countervalues@0.6.3-next.0
  - @domain/entity-network@0.2.2-next.0
  - @features/platform-account-analytics@0.2.0
  - @features/platform-market-countervalues@0.6.3-next.0
  - @ledgerhq/live-signer-icp@0.1.18-next.0
  - @ledgerhq/live-signer-concordium@0.9.11-next.0
  - @ledgerhq/coin-algorand@2.7.2-next.0
  - @ledgerhq/coin-canton@4.1.1-next.0
  - @ledgerhq/coin-casper@3.9.3-next.0
  - @ledgerhq/coin-mina@1.27.3-next.0
  - @ledgerhq/coin-vechain@4.7.3-next.0
  - @ledgerhq/live-signer-canton@0.9.32-next.0

## 39.0.0

### Major Changes

- [#25759](https://github.com/LedgerHQ/ledger-live/pull/25759) [`2073c81`](https://github.com/LedgerHQ/ledger-live/commit/2073c81c5d18082d7b677a7ed13e115ace5784cb) Thanks [@lysyi3m](https://github.com/lysyi3m)! - Drive coin-celo by the coin config: the bridge, the address resolver and the api take a Context, the node and indexer URLs are required config fields, and the fee, token, cache and Ledger validator group values are optional ones; an invalid value throws `CeloInvalidConfigError`. `setCoinConfig`/`getCoinConfig`, `defaultValidatorGroupAddress` and the `API_CELO_NODE`, `API_CELO_INDEXER` and `ENABLE_CELO_TOKENS` env variables are removed: the validator group helpers take the Ledger group, read with `getCeloLedgerValidator` from live-common.

- [#25799](https://github.com/LedgerHQ/ledger-live/pull/25799) [`b908128`](https://github.com/LedgerHQ/ledger-live/commit/b90812875f7c5259669239955421bbe3b8dd5653) Thanks [@lysyi3m](https://github.com/lysyi3m)! - Drive coin-internet_computer by the coin config: `gateway.url` replaces `node.url` and is required, and the fee, minimum stake, page size and broadcast polling are optional fields; `ICP_FEES`, `MIN_NEURON_STAKE` and the other constants are removed, and the balance readers take a logger.

- [#25826](https://github.com/LedgerHQ/ledger-live/pull/25826) [`14846e5`](https://github.com/LedgerHQ/ledger-live/commit/14846e5fb90ccefefafcc5b8e289e69fdfa88518) Thanks [@lysyi3m](https://github.com/lysyi3m)! - Route the Celo module logs through the context logger and drop its `@ledgerhq/live-env` and `@ledgerhq/logs` dependencies

- [#25841](https://github.com/LedgerHQ/ledger-live/pull/25841) [`472ef37`](https://github.com/LedgerHQ/ledger-live/commit/472ef3774e950329b7c7b240ccb5406af5add0a9) Thanks [@lysyi3m](https://github.com/lysyi3m)! - Drive coin-sui by the coin config: the bridges take a Context, the logic functions and `getStakingExtraByDigest` take a resolved context (`{ config, logger }`), the address resolver takes a logger, the node URLs are required config fields, and the retry, timeout, history, cache, concurrency, preload and Ledger validator values are optional ones; an invalid value throws `SuiInvalidConfigError`. `setCoinConfig`/`getCoinConfig`, `FIGMENT_SUI_VALIDATOR_ADDRESS`, `STAKING_GAS_BASE`, the `SUI_ENABLE_TOKENS` env variable and the `@ledgerhq/live-env` and `@ledgerhq/logs` dependencies are removed; the Ledger validator is read with `getSuiLedgerValidator` from live-common, and `useLedgerFirstShuffledValidatorsSui` takes the currency. The GraphQL object fetch width is now `node.concurrency` (4, was 10), and the client version header is no longer forced to a fixed value when the app version is empty or a CI one. `getPreloadStrategy` may return a promise.

- [#25629](https://github.com/LedgerHQ/ledger-live/pull/25629) [`44bb422`](https://github.com/LedgerHQ/ledger-live/commit/44bb422a3c1bdb792f5e2e5004c4c9aa65aa6362) Thanks [@lysyi3m](https://github.com/lysyi3m)! - Drive coin-cardano by the coin config: the bridge takes a Context, the fee ratio and pool page size become required config fields, the Ledger pool ids an optional one, and an invalid value throws `CardanoInvalidConfigError`. The `pools` module, the default `coinConfig` export and `LEDGER_POOL_IDS` are removed: use `getLedgerPoolIds` from live-common or `getLedgerValidators` from `@ledgerhq/coin-cardano/tuning`.

### Minor Changes

- [#25698](https://github.com/LedgerHQ/ledger-live/pull/25698) [`f1b932e`](https://github.com/LedgerHQ/ledger-live/commit/f1b932e384ba25b89d38cffd0ce892f471cd9598) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Preserve device-derived seedIdentifier, generic-coin-framework xpub, explicit used: false from getAccountShape, and Canton/Concordium placeholder sync in account discovery

- [#25744](https://github.com/LedgerHQ/ledger-live/pull/25744) [`157e1e9`](https://github.com/LedgerHQ/ledger-live/commit/157e1e9970d46284f1e7cfe9a8d3a2e76666f0ac) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Replace AccountOperation.blockHeight with inline confirmed boolean

- [#25746](https://github.com/LedgerHQ/ledger-live/pull/25746) [`49fb6e1`](https://github.com/LedgerHQ/ledger-live/commit/49fb6e192d8d11340fa4a992c3d1c7b8021fa514) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Read staking kind directly from CoinModuleApi.getStakes in CoinModuleSource

- [#25745](https://github.com/LedgerHQ/ledger-live/pull/25745) [`b34078b`](https://github.com/LedgerHQ/ledger-live/commit/b34078b612dd1ee3798c1022131122d48a245dd3) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Add generic @domain/entity-account-staking entity and FullSync reader

- [#25997](https://github.com/LedgerHQ/ledger-live/pull/25997) [`9be6819`](https://github.com/LedgerHQ/ledger-live/commit/9be6819a8f3d8fa0ec12070715a933050a002665) Thanks [@mateuszpalosz-ext](https://github.com/mateuszpalosz-ext)! - Sync the Aleo private balance in a bottom sheet after the private balance pick in the new send flow, and warn when the records exceed what one transaction can use. The record limit check is shared between desktop and mobile

- [#25408](https://github.com/LedgerHQ/ledger-live/pull/25408) [`70848c8`](https://github.com/LedgerHQ/ledger-live/commit/70848c8490dd8499962c7ee78607242c16713e2c) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Brand the account descriptor key as AccountKey; wallet-cli rejects an empty or whitespace account key

- [#25474](https://github.com/LedgerHQ/ledger-live/pull/25474) [`6a89b50`](https://github.com/LedgerHQ/ledger-live/commit/6a89b5081acc114d22865bb6d750faa3957b9644) Thanks [@CremaFR](https://github.com/CremaFR)! - Support the Hyperliquid setReferrer action type

- [#25736](https://github.com/LedgerHQ/ledger-live/pull/25736) [`8de0801`](https://github.com/LedgerHQ/ledger-live/commit/8de08015228d951da2b946cc8220eb0fb7b69cc6) Thanks [@francois-guerin-ledger](https://github.com/francois-guerin-ledger)! - Add the conversion of A4 coin-framework operations events into Live operations, not wired yet

- [#25862](https://github.com/LedgerHQ/ledger-live/pull/25862) [`f864ead`](https://github.com/LedgerHQ/ledger-live/commit/f864ead9bc4b173305b1ee5145248959b223e6af) Thanks [@ishaba](https://github.com/ishaba)! - Add a Tronify eligibility check to the sponsored send API

- [#25779](https://github.com/LedgerHQ/ledger-live/pull/25779) [`fbe2cfa`](https://github.com/LedgerHQ/ledger-live/commit/fbe2cfa9c95768290b9b4b3ea9ff983628b65800) Thanks [@sarneijim](https://github.com/sarneijim)! - Stop auto-opening the post-onboarding widget after device setup

- [#25751](https://github.com/LedgerHQ/ledger-live/pull/25751) [`60571b4`](https://github.com/LedgerHQ/ledger-live/commit/60571b4d76df717df29f26679ece96e4d8ba6bfc) Thanks [@cted-ledger](https://github.com/cted-ledger)! - Categorize coin-module call failures that happen before the chain answers (no response, timeout, rate limit, server and client errors, unusable explorer response), and cap no-response failures with one budget per client

- [#25511](https://github.com/LedgerHQ/ledger-live/pull/25511) [`66bf5fa`](https://github.com/LedgerHQ/ledger-live/commit/66bf5fa52be674def24d3fb8cf27919e4098ce3d) Thanks [@dilaouid](https://github.com/dilaouid)! - feat(wallet-api): cancel pending sign requests when a dApp disconnects

- [#26045](https://github.com/LedgerHQ/ledger-live/pull/26045) [`1a83531`](https://github.com/LedgerHQ/ledger-live/commit/1a835316792bd5b68bed6fddd4ac2f933ff56bdb) Thanks [@live-github-bot](https://github.com/apps/live-github-bot)! - Count the deposit alone as delegated for EVM staking: coin-evm's `Stake.amount` now includes the pending rewards, shown apart as `pendingRewards`. Adds the optional `BridgeApi.getDelegatedAmount`.

- [#25805](https://github.com/LedgerHQ/ledger-live/pull/25805) [`963a929`](https://github.com/LedgerHQ/ledger-live/commit/963a92996ed65068324f06a21dfb3a055f703e2a) Thanks [@mateuszpalosz-ext](https://github.com/mateuszpalosz-ext)! - Show frozen XRP tokens on mobile and disable their Send and Receive actions

- [#26036](https://github.com/LedgerHQ/ledger-live/pull/26036) [`33b15e0`](https://github.com/LedgerHQ/ledger-live/commit/33b15e01af19278aaa695043abb0ee6a8eed426f) Thanks [@paoun-ledger](https://github.com/paoun-ledger)! - Remove reserved blocks from out of memory prediction to allow filling the device memory

- [#25609](https://github.com/LedgerHQ/ledger-live/pull/25609) [`b4487c6`](https://github.com/LedgerHQ/ledger-live/commit/b4487c640f0b08682804cff533487cd87a1ad89c) Thanks [@dilaouid](https://github.com/dilaouid)! - fix(send): wait for bridge pending for validating a memo in recipient step

- [#25682](https://github.com/LedgerHQ/ledger-live/pull/25682) [`2e4a6ce`](https://github.com/LedgerHQ/ledger-live/commit/2e4a6ce2608d71ad03970d9c40848686c28868d5) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Fix Hedera receive and send for accounts added through account discovery, by holding the device public key in the descriptor key beside the account id

- [#25982](https://github.com/LedgerHQ/ledger-live/pull/25982) [`6415acf`](https://github.com/LedgerHQ/ledger-live/commit/6415acf22e5a107d801592f77c160d7bec636295) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Remove unused device code: getBitcoinLikeInfo, openApp, uninstallLanguage, uninstallAllApps, the deviceSDK genuine check, useDeviceHasUpdatesAvailable, the reinstall configuration consent command and getActiveConnectedDevice

- [#25870](https://github.com/LedgerHQ/ledger-live/pull/25870) [`6de318c`](https://github.com/LedgerHQ/ledger-live/commit/6de318c4984fa8922d01bd6b161e03adf798f454) Thanks [@francois-guerin-ledger](https://github.com/francois-guerin-ledger)! - Read the A4 operations event per transaction when A4 reads are enabled, and fall back to the parts for transactions without it

- [#25848](https://github.com/LedgerHQ/ledger-live/pull/25848) [`cc7893d`](https://github.com/LedgerHQ/ledger-live/commit/cc7893d2155a5bbffa7b579310357990d2664ee4) Thanks [@francois-guerin-ledger](https://github.com/francois-guerin-ledger)! - Let the A4 operations read take a loader for the event context

- [#25838](https://github.com/LedgerHQ/ledger-live/pull/25838) [`eeeccd1`](https://github.com/LedgerHQ/ledger-live/commit/eeeccd1bf9905fda038fb4d6b288a795ef893b1a) Thanks [@francois-guerin-ledger](https://github.com/francois-guerin-ledger)! - Convert the A4 operations event of a failed transaction with its fee charged once per payer, and give token events without details their operation type

- [#25735](https://github.com/LedgerHQ/ledger-live/pull/25735) [`a1d64cf`](https://github.com/LedgerHQ/ledger-live/commit/a1d64cf215805cb723377bda48a29898f4176303) Thanks [@francois-guerin-ledger](https://github.com/francois-guerin-ledger)! - Add the A4 coin-framework operations event types and a validated parser, not wired yet

- [#25845](https://github.com/LedgerHQ/ledger-live/pull/25845) [`dfa344d`](https://github.com/LedgerHQ/ledger-live/commit/dfa344d8aaec0c33d0df10293f6975fdd1e0d5a7) Thanks [@francois-guerin-ledger](https://github.com/francois-guerin-ledger)! - Read the A4 operations event of a transaction first when given an event context, and fall back to its parts or assets

- [#26065](https://github.com/LedgerHQ/ledger-live/pull/26065) [`973aea1`](https://github.com/LedgerHQ/ledger-live/commit/973aea1aae63953a91d74d880fd4b071b8cf65f6) Thanks [@mdomanski-ext-ledger](https://github.com/mdomanski-ext-ledger)! - Explain the XRP issuer fee with an info tooltip on the send amount screen of desktop and mobile. Keep hidden XRP tokens out of the add token list on desktop and mobile, so adding one no longer overwrites its trust line.

- [#25777](https://github.com/LedgerHQ/ledger-live/pull/25777) [`6050d49`](https://github.com/LedgerHQ/ledger-live/commit/6050d496578a70d624baaa67cd0feab7b287bdbf) Thanks [@amaslakov](https://github.com/amaslakov)! - Stop showing the Tronify rental fee on the energy rental signature step

- [#25953](https://github.com/LedgerHQ/ledger-live/pull/25953) [`2716dee`](https://github.com/LedgerHQ/ledger-live/commit/2716deeacc968bfedd0bad72c422ec6eeb479aed) Thanks [@amaslakov](https://github.com/amaslakov)! - Show a Canton send or offer action rejected on the device as rejected on device, not as a raw 0x6985 error

- [#25869](https://github.com/LedgerHQ/ledger-live/pull/25869) [`61b0581`](https://github.com/LedgerHQ/ledger-live/commit/61b05814db6e9bfbe8d85a18a5a3b3df4753dcde) Thanks [@amaslakov](https://github.com/amaslakov)! - Register the cardano_testnet currency with the cardano family

- [#25478](https://github.com/LedgerHQ/ledger-live/pull/25478) [`1455846`](https://github.com/LedgerHQ/ledger-live/commit/1455846d5ab1c28e8d6c03cc2ee22717c25e957f) Thanks [@cted-ledger](https://github.com/cted-ledger)! - Remove the `getWalletApiSpendableBalance` bridge extension: live apps receive every account's own spendable balance and read the public funds of Zcash and Aleo from the balance rows

- [#25455](https://github.com/LedgerHQ/ledger-live/pull/25455) [`b611929`](https://github.com/LedgerHQ/ledger-live/commit/b6119298d6f61c6e5103829709b1433afa3a790b) Thanks [@henri-ly](https://github.com/henri-ly)! - Report the signed operation as the result of `signRawTransactionIntent` and attribute its bridge call to the live app given as `manifestId`

- [#26021](https://github.com/LedgerHQ/ledger-live/pull/26021) [`e525675`](https://github.com/LedgerHQ/ledger-live/commit/e525675789ac50d606271fbe04af30af754b2ccd) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Remove the unused legacy EVM signer and its `hw-app-eth` dependency: the EVM signers require a DMK transport and throw `DmkTransportRequired` otherwise, and `EvmSigner` no longer has `setLoadConfig`, `clearSignTransaction` or a resolution config argument

- [#26027](https://github.com/LedgerHQ/ledger-live/pull/26027) [`ce46fe6`](https://github.com/LedgerHQ/ledger-live/commit/ce46fe6a6e9bd34cc3a0640963c25cd2cd2dfc93) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Remove the legacy Solana signer and the ldmkSolanaSigner feature flag: the Solana signer requires a DMK transport and throws `DmkTransportRequired` otherwise

- [#25775](https://github.com/LedgerHQ/ledger-live/pull/25775) [`fb7fa7d`](https://github.com/LedgerHQ/ledger-live/commit/fb7fa7dfc1a280b0cfbdc83cd93ef94f1ab1f424) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Throw AccountDataNotServedError from FullSync staking reader when account has no staking data

- [#25895](https://github.com/LedgerHQ/ledger-live/pull/25895) [`c67eea5`](https://github.com/LedgerHQ/ledger-live/commit/c67eea5976ab695192e98558d89e64b01fb1d86d) Thanks [@KVNLS](https://github.com/KVNLS)! - Don't report an account's history as funds received on its first sync

- [#26044](https://github.com/LedgerHQ/ledger-live/pull/26044) [`ebd48d6`](https://github.com/LedgerHQ/ledger-live/commit/ebd48d6cf0a351d7d80c665942611f45f3caafbb) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Serve the receive address from the account descriptor, without a full sync, where its key is the receive address

- [#25714](https://github.com/LedgerHQ/ledger-live/pull/25714) [`ba8332d`](https://github.com/LedgerHQ/ledger-live/commit/ba8332df03fb9458b7f5fde7214cd3bacfef80ac) Thanks [@renovate-operator-ledger](https://github.com/apps/renovate-operator-ledger)! - chore(deps): update dependency @types/pako to v2.0.4

  - Updated `@types/pako` to `2.0.4`

- [#25762](https://github.com/LedgerHQ/ledger-live/pull/25762) [`d238b47`](https://github.com/LedgerHQ/ledger-live/commit/d238b4767e2520de49837d0020eee8bd8cfdb124) Thanks [@francois-guerin-ledger](https://github.com/francois-guerin-ledger)! - Keep the fee of failed transactions and self-sends in A4 operations when no transfer moves funds

- [#25812](https://github.com/LedgerHQ/ledger-live/pull/25812) [`ef39f9a`](https://github.com/LedgerHQ/ledger-live/commit/ef39f9a4d7b8ae49b1ed43d7e69e5451233df8fe) Thanks [@cted-ledger](https://github.com/cted-ledger)! - Omit coin-module call duration when the process is suspended mid-call

- [#25941](https://github.com/LedgerHQ/ledger-live/pull/25941) [`99b5826`](https://github.com/LedgerHQ/ledger-live/commit/99b5826662c4b7f1291c305014e36465b09e9fd6) Thanks [@lysyi3m](https://github.com/lysyi3m)! - Make coin-ton stateless: `createBridges` and the device transaction config take a `Context`, the indexer URL is the required https `node.url` of `config_currency_ton`, and the history page size, jetton transfer fee and minimum balance are optional config fields. `setCoinConfig`/`getCoinConfig`, the `infra` config and the `@ledgerhq/logs` dependency are removed; the TON fee errors show the configured amount.

- [#25455](https://github.com/LedgerHQ/ledger-live/pull/25455) [`b611929`](https://github.com/LedgerHQ/ledger-live/commit/b6119298d6f61c6e5103829709b1433afa3a790b) Thanks [@henri-ly](https://github.com/henri-ly)! - Let a live app cancel its pending `transaction.signRaw` and `bitcoin.signPsbt` requests through `custom.signature.cancel`, using the `requestGroupId` of the request `meta`

- [#25732](https://github.com/LedgerHQ/ledger-live/pull/25732) [`e29576c`](https://github.com/LedgerHQ/ledger-live/commit/e29576c18a397d08836c22dfc16c5b718b7815b4) Thanks [@semeano](https://github.com/semeano)! - Show the network fee of the new send flow in the account's fees currency, so VeChain fees read in VTHO instead of VET

- [#25725](https://github.com/LedgerHQ/ledger-live/pull/25725) [`3111fb9`](https://github.com/LedgerHQ/ledger-live/commit/3111fb916098ee600ede1a0989a0e985e4cbd8f5) Thanks [@mdomanski-ext-ledger](https://github.com/mdomanski-ext-ledger)! - Fix XRP token flows after dev review and update coin-xrp to 13.11.0

- [#25925](https://github.com/LedgerHQ/ledger-live/pull/25925) [`b74273c`](https://github.com/LedgerHQ/ledger-live/commit/b74273cb7fedc00d46d89e44f278fb604ec34592) Thanks [@cted-ledger](https://github.com/cted-ledger)! - Declare transfers to another account of the same seed to the Zcash app from the new send flow

### Patch Changes

- Updated dependencies [[`26e50a7`](https://github.com/LedgerHQ/ledger-live/commit/26e50a78e1403631ce407c8de26eed110f8dd323), [`aa325f1`](https://github.com/LedgerHQ/ledger-live/commit/aa325f17b78f1bf7d04f441853a2ecbda6474c74), [`6595a40`](https://github.com/LedgerHQ/ledger-live/commit/6595a407600e05dba0cc943ce9130898a5d9262b), [`b8e15c6`](https://github.com/LedgerHQ/ledger-live/commit/b8e15c664a3487e6e33d1b6a93242c47105c977a), [`1049f1e`](https://github.com/LedgerHQ/ledger-live/commit/1049f1efc77365cc07463ce1d72cba9e017f2d48), [`efc9f19`](https://github.com/LedgerHQ/ledger-live/commit/efc9f196110599cb42c98f798911de69157d9faa), [`f1b932e`](https://github.com/LedgerHQ/ledger-live/commit/f1b932e384ba25b89d38cffd0ce892f471cd9598), [`157e1e9`](https://github.com/LedgerHQ/ledger-live/commit/157e1e9970d46284f1e7cfe9a8d3a2e76666f0ac), [`49fb6e1`](https://github.com/LedgerHQ/ledger-live/commit/49fb6e192d8d11340fa4a992c3d1c7b8021fa514), [`b34078b`](https://github.com/LedgerHQ/ledger-live/commit/b34078b612dd1ee3798c1022131122d48a245dd3), [`9be6819`](https://github.com/LedgerHQ/ledger-live/commit/9be6819a8f3d8fa0ec12070715a933050a002665), [`70848c8`](https://github.com/LedgerHQ/ledger-live/commit/70848c8490dd8499962c7ee78607242c16713e2c), [`2073c81`](https://github.com/LedgerHQ/ledger-live/commit/2073c81c5d18082d7b677a7ed13e115ace5784cb), [`ce86058`](https://github.com/LedgerHQ/ledger-live/commit/ce860582a8d75b901a1957d54a3db0c6efde3e06), [`bdbf0de`](https://github.com/LedgerHQ/ledger-live/commit/bdbf0decf78d271088d4edcbe95d496357953c4a), [`faecc2b`](https://github.com/LedgerHQ/ledger-live/commit/faecc2b525ad688b5b812c776c53d6cc442b3b26), [`acf3c7e`](https://github.com/LedgerHQ/ledger-live/commit/acf3c7e2e5bfa2fd9474df8a0d68a3fb2bd5f8cd), [`b908128`](https://github.com/LedgerHQ/ledger-live/commit/b90812875f7c5259669239955421bbe3b8dd5653), [`5582f6c`](https://github.com/LedgerHQ/ledger-live/commit/5582f6c15e08b77b539eef0ac6ed065fadfa5f9c), [`d46cd80`](https://github.com/LedgerHQ/ledger-live/commit/d46cd80da82beec09a1cf5a6820a338a05903345), [`f864ead`](https://github.com/LedgerHQ/ledger-live/commit/f864ead9bc4b173305b1ee5145248959b223e6af), [`60571b4`](https://github.com/LedgerHQ/ledger-live/commit/60571b4d76df717df29f26679ece96e4d8ba6bfc), [`a78c559`](https://github.com/LedgerHQ/ledger-live/commit/a78c559bae126a05a97dcd4448c225af78f59c4b), [`66bf5fa`](https://github.com/LedgerHQ/ledger-live/commit/66bf5fa52be674def24d3fb8cf27919e4098ce3d), [`1a83531`](https://github.com/LedgerHQ/ledger-live/commit/1a835316792bd5b68bed6fddd4ac2f933ff56bdb), [`fc80ebd`](https://github.com/LedgerHQ/ledger-live/commit/fc80ebd7d4ca876f4016a45157ba80a49a1d5cc4), [`6bc039e`](https://github.com/LedgerHQ/ledger-live/commit/6bc039e550ce3c786d7b7dc0ca3a125d97317623), [`8cd5a32`](https://github.com/LedgerHQ/ledger-live/commit/8cd5a32041b9f222cdab14c93808d627108656b8), [`c2acaf1`](https://github.com/LedgerHQ/ledger-live/commit/c2acaf186c57a214ca91fecfa766c2144f9b22b2), [`31b12db`](https://github.com/LedgerHQ/ledger-live/commit/31b12dbf30422587700278413d050f16619bd6d4), [`8cd250d`](https://github.com/LedgerHQ/ledger-live/commit/8cd250d6a72300ec032e4cf24a65494f0bfe60f7), [`14846e5`](https://github.com/LedgerHQ/ledger-live/commit/14846e5fb90ccefefafcc5b8e289e69fdfa88518), [`6415acf`](https://github.com/LedgerHQ/ledger-live/commit/6415acf22e5a107d801592f77c160d7bec636295), [`2716dee`](https://github.com/LedgerHQ/ledger-live/commit/2716deeacc968bfedd0bad72c422ec6eeb479aed), [`0de8d5e`](https://github.com/LedgerHQ/ledger-live/commit/0de8d5e68f3a917a0a788a1186f8c9627c840268), [`472ef37`](https://github.com/LedgerHQ/ledger-live/commit/472ef3774e950329b7c7b240ccb5406af5add0a9), [`961f487`](https://github.com/LedgerHQ/ledger-live/commit/961f487e48d1f6b3b7bb5a64715fd823204cf791), [`44bb422`](https://github.com/LedgerHQ/ledger-live/commit/44bb422a3c1bdb792f5e2e5004c4c9aa65aa6362), [`58327e2`](https://github.com/LedgerHQ/ledger-live/commit/58327e26f0db58a51531a0eafc37a526308fe4b2), [`e525675`](https://github.com/LedgerHQ/ledger-live/commit/e525675789ac50d606271fbe04af30af754b2ccd), [`ce46fe6`](https://github.com/LedgerHQ/ledger-live/commit/ce46fe6a6e9bd34cc3a0640963c25cd2cd2dfc93), [`7ebee1c`](https://github.com/LedgerHQ/ledger-live/commit/7ebee1c455d0989eb6a221f8bb56f6ac53c55d73), [`d379aa4`](https://github.com/LedgerHQ/ledger-live/commit/d379aa4f5264d14f36e1b8e7d22ed0150e87c3b9), [`ebd48d6`](https://github.com/LedgerHQ/ledger-live/commit/ebd48d6cf0a351d7d80c665942611f45f3caafbb), [`ef39f9a`](https://github.com/LedgerHQ/ledger-live/commit/ef39f9a4d7b8ae49b1ed43d7e69e5451233df8fe), [`a326635`](https://github.com/LedgerHQ/ledger-live/commit/a32663550d29f28ef8b5cb2750ae74aa70e71aa9), [`99b5826`](https://github.com/LedgerHQ/ledger-live/commit/99b5826662c4b7f1291c305014e36465b09e9fd6), [`18fa6d8`](https://github.com/LedgerHQ/ledger-live/commit/18fa6d8c1847859a1131e0017f9b90936abdf5f6), [`4701325`](https://github.com/LedgerHQ/ledger-live/commit/4701325541002e78b2c5873f484b1a7bc9b71a56), [`688af58`](https://github.com/LedgerHQ/ledger-live/commit/688af589ee2bbef39b3e5bb1181480d2ceccbf48), [`5fb18d3`](https://github.com/LedgerHQ/ledger-live/commit/5fb18d3a3a86f56a7d6bab244c54334476c6782c), [`b74273c`](https://github.com/LedgerHQ/ledger-live/commit/b74273cb7fedc00d46d89e44f278fb604ec34592), [`fd71464`](https://github.com/LedgerHQ/ledger-live/commit/fd71464a4a0eb2340f42386f65c5209a97996cd7)]:
  - @ledgerhq/coin-cosmos@4.1.0
  - @ledgerhq/coin-polkadot@9.6.0
  - @domain/entity-interest-rate@0.4.0
  - @domain/api-aggregated-assets@0.9.0
  - @features/platform-aggregated-assets@0.8.0
  - @shared/feature-flags@0.34.0
  - @shared/env@0.15.0
  - @ledgerhq/ledger-wallet-framework@4.0.0
  - @domain/entity-account-operation@0.5.0
  - @features/platform-account-source-coin-module@0.6.0
  - @domain/entity-account-balance@0.5.0
  - @domain/entity-account-staking@0.2.0
  - @ledgerhq/coin-aleo@2.13.0
  - @domain/entity-account-descriptor@0.9.0
  - @domain/api-account-data@0.8.0
  - @ledgerhq/coin-celo@5.0.0
  - @domain/entity-currency-crypto@0.22.0
  - @domain/entity-account-name@0.6.0
  - @ledgerhq/live-dmk-shared@0.43.0
  - @ledgerhq/live-signer-evm@0.25.0
  - @ledgerhq/live-signer-zcash@0.14.0
  - @ledgerhq/coin-internet_computer@5.0.0
  - @domain/entity-derivation@0.4.0
  - @domain/entity-account@0.6.0
  - @ledgerhq/coin-tron@10.7.0
  - @features/platform-coin-observability@0.4.0
  - @ledgerhq/live-signer-solana@0.24.0
  - @features/platform-wallet-api-signature-cancel@0.2.0
  - @ledgerhq/coin-multiversx@1.9.0
  - @ledgerhq/coin-aptos@4.9.0
  - @ledgerhq/transaction-observability@0.9.0
  - @ledgerhq/coin-near@1.10.0
  - @ledgerhq/device-core@0.12.0
  - @ledgerhq/coin-canton@4.1.0
  - @ledgerhq/coin-solana@4.0.0
  - @ledgerhq/coin-sui@3.0.0
  - @ledgerhq/coin-cardano@4.0.0
  - @ledgerhq/coin-filecoin@3.2.0
  - @ledgerhq/coin-ton@1.0.0
  - @ledgerhq/coin-zcash@1.4.0
  - @ledgerhq/coin-concordium@3.0.0
  - @ledgerhq/live-signer-cosmos@0.6.9
  - @ledgerhq/live-signer-polkadot@0.1.9
  - @ledgerhq/asset-aggregation@0.20.2
  - @domain/api-currency-token@0.9.2
  - @domain/api-market-chart@0.2.1
  - @domain/api-market-countervalues@0.5.1
  - @domain/api-swap-quotes@0.4.2
  - @features/platform-feature-flags@0.13.3
  - @features/platform-feature-flags-firebase@0.1.8
  - @features/platform-env@0.4.7
  - @ledgerhq/ledger-cal-service@1.20.1
  - @ledgerhq/ledger-trust-service@0.8.25
  - @ledgerhq/coin-algorand@2.7.1
  - @ledgerhq/coin-bitcoin@1.5.1
  - @ledgerhq/coin-casper@3.9.2
  - @ledgerhq/coin-hedera@3.5.2
  - @ledgerhq/coin-icon@0.34.2
  - @ledgerhq/coin-kaspa@2.9.2
  - @ledgerhq/coin-mina@1.27.2
  - @ledgerhq/coin-stacks@0.38.2
  - @ledgerhq/coin-vechain@4.7.2
  - @ledgerhq/live-signer-icp@0.1.17
  - @domain/entity-account-balance-history@0.4.1
  - @ledgerhq/live-signer-aleo@0.20.1
  - @domain/entity-account-context@0.2.1
  - @domain/entity-account-receive@0.2.1
  - @domain/entity-account-status@0.2.1
  - @features/platform-account-discovery@0.3.1
  - @ledgerhq/live-signer-celo@1.2.18
  - @domain/entity-currency@0.5.3
  - @domain/entity-currency-token@0.6.2
  - @domain/entity-market-countervalues@0.6.2
  - @domain/entity-network@0.2.1
  - @features/platform-account-analytics@0.2.0
  - @features/platform-market-countervalues@0.6.2
  - @ledgerhq/live-signer-tron@0.2.9
  - @ledgerhq/hw-app-eth@7.14.2
  - @ledgerhq/live-signer-canton@0.9.31
  - @domain/entity-account-data@0.7.1
  - @ledgerhq/wallet-btc@2.0.0
  - @ledgerhq/live-signer-concordium@0.9.10
  - @ledgerhq/hw-app-sui@1.13.0

## 39.0.0-next.0

### Major Changes

- [#25759](https://github.com/LedgerHQ/ledger-live/pull/25759) [`2073c81`](https://github.com/LedgerHQ/ledger-live/commit/2073c81c5d18082d7b677a7ed13e115ace5784cb) Thanks [@lysyi3m](https://github.com/lysyi3m)! - Drive coin-celo by the coin config: the bridge, the address resolver and the api take a Context, the node and indexer URLs are required config fields, and the fee, token, cache and Ledger validator group values are optional ones; an invalid value throws `CeloInvalidConfigError`. `setCoinConfig`/`getCoinConfig`, `defaultValidatorGroupAddress` and the `API_CELO_NODE`, `API_CELO_INDEXER` and `ENABLE_CELO_TOKENS` env variables are removed: the validator group helpers take the Ledger group, read with `getCeloLedgerValidator` from live-common.

- [#25799](https://github.com/LedgerHQ/ledger-live/pull/25799) [`b908128`](https://github.com/LedgerHQ/ledger-live/commit/b90812875f7c5259669239955421bbe3b8dd5653) Thanks [@lysyi3m](https://github.com/lysyi3m)! - Drive coin-internet_computer by the coin config: `gateway.url` replaces `node.url` and is required, and the fee, minimum stake, page size and broadcast polling are optional fields; `ICP_FEES`, `MIN_NEURON_STAKE` and the other constants are removed, and the balance readers take a logger.

- [#25826](https://github.com/LedgerHQ/ledger-live/pull/25826) [`14846e5`](https://github.com/LedgerHQ/ledger-live/commit/14846e5fb90ccefefafcc5b8e289e69fdfa88518) Thanks [@lysyi3m](https://github.com/lysyi3m)! - Route the Celo module logs through the context logger and drop its `@ledgerhq/live-env` and `@ledgerhq/logs` dependencies

- [#25841](https://github.com/LedgerHQ/ledger-live/pull/25841) [`472ef37`](https://github.com/LedgerHQ/ledger-live/commit/472ef3774e950329b7c7b240ccb5406af5add0a9) Thanks [@lysyi3m](https://github.com/lysyi3m)! - Drive coin-sui by the coin config: the bridges take a Context, the logic functions and `getStakingExtraByDigest` take a resolved context (`{ config, logger }`), the address resolver takes a logger, the node URLs are required config fields, and the retry, timeout, history, cache, concurrency, preload and Ledger validator values are optional ones; an invalid value throws `SuiInvalidConfigError`. `setCoinConfig`/`getCoinConfig`, `FIGMENT_SUI_VALIDATOR_ADDRESS`, `STAKING_GAS_BASE`, the `SUI_ENABLE_TOKENS` env variable and the `@ledgerhq/live-env` and `@ledgerhq/logs` dependencies are removed; the Ledger validator is read with `getSuiLedgerValidator` from live-common, and `useLedgerFirstShuffledValidatorsSui` takes the currency. The GraphQL object fetch width is now `node.concurrency` (4, was 10), and the client version header is no longer forced to a fixed value when the app version is empty or a CI one. `getPreloadStrategy` may return a promise.

- [#25629](https://github.com/LedgerHQ/ledger-live/pull/25629) [`44bb422`](https://github.com/LedgerHQ/ledger-live/commit/44bb422a3c1bdb792f5e2e5004c4c9aa65aa6362) Thanks [@lysyi3m](https://github.com/lysyi3m)! - Drive coin-cardano by the coin config: the bridge takes a Context, the fee ratio and pool page size become required config fields, the Ledger pool ids an optional one, and an invalid value throws `CardanoInvalidConfigError`. The `pools` module, the default `coinConfig` export and `LEDGER_POOL_IDS` are removed: use `getLedgerPoolIds` from live-common or `getLedgerValidators` from `@ledgerhq/coin-cardano/tuning`.

### Minor Changes

- [#25698](https://github.com/LedgerHQ/ledger-live/pull/25698) [`f1b932e`](https://github.com/LedgerHQ/ledger-live/commit/f1b932e384ba25b89d38cffd0ce892f471cd9598) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Preserve device-derived seedIdentifier, generic-coin-framework xpub, explicit used: false from getAccountShape, and Canton/Concordium placeholder sync in account discovery

- [#25744](https://github.com/LedgerHQ/ledger-live/pull/25744) [`157e1e9`](https://github.com/LedgerHQ/ledger-live/commit/157e1e9970d46284f1e7cfe9a8d3a2e76666f0ac) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Replace AccountOperation.blockHeight with inline confirmed boolean

- [#25746](https://github.com/LedgerHQ/ledger-live/pull/25746) [`49fb6e1`](https://github.com/LedgerHQ/ledger-live/commit/49fb6e192d8d11340fa4a992c3d1c7b8021fa514) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Read staking kind directly from CoinModuleApi.getStakes in CoinModuleSource

- [#25745](https://github.com/LedgerHQ/ledger-live/pull/25745) [`b34078b`](https://github.com/LedgerHQ/ledger-live/commit/b34078b612dd1ee3798c1022131122d48a245dd3) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Add generic @domain/entity-account-staking entity and FullSync reader

- [#25997](https://github.com/LedgerHQ/ledger-live/pull/25997) [`9be6819`](https://github.com/LedgerHQ/ledger-live/commit/9be6819a8f3d8fa0ec12070715a933050a002665) Thanks [@mateuszpalosz-ext](https://github.com/mateuszpalosz-ext)! - Sync the Aleo private balance in a bottom sheet after the private balance pick in the new send flow, and warn when the records exceed what one transaction can use. The record limit check is shared between desktop and mobile

- [#25408](https://github.com/LedgerHQ/ledger-live/pull/25408) [`70848c8`](https://github.com/LedgerHQ/ledger-live/commit/70848c8490dd8499962c7ee78607242c16713e2c) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Brand the account descriptor key as AccountKey; wallet-cli rejects an empty or whitespace account key

- [#25474](https://github.com/LedgerHQ/ledger-live/pull/25474) [`6a89b50`](https://github.com/LedgerHQ/ledger-live/commit/6a89b5081acc114d22865bb6d750faa3957b9644) Thanks [@CremaFR](https://github.com/CremaFR)! - Support the Hyperliquid setReferrer action type

- [#25736](https://github.com/LedgerHQ/ledger-live/pull/25736) [`8de0801`](https://github.com/LedgerHQ/ledger-live/commit/8de08015228d951da2b946cc8220eb0fb7b69cc6) Thanks [@francois-guerin-ledger](https://github.com/francois-guerin-ledger)! - Add the conversion of A4 coin-framework operations events into Live operations, not wired yet

- [#25862](https://github.com/LedgerHQ/ledger-live/pull/25862) [`f864ead`](https://github.com/LedgerHQ/ledger-live/commit/f864ead9bc4b173305b1ee5145248959b223e6af) Thanks [@ishaba](https://github.com/ishaba)! - Add a Tronify eligibility check to the sponsored send API

- [#25779](https://github.com/LedgerHQ/ledger-live/pull/25779) [`fbe2cfa`](https://github.com/LedgerHQ/ledger-live/commit/fbe2cfa9c95768290b9b4b3ea9ff983628b65800) Thanks [@sarneijim](https://github.com/sarneijim)! - Stop auto-opening the post-onboarding widget after device setup

- [#25751](https://github.com/LedgerHQ/ledger-live/pull/25751) [`60571b4`](https://github.com/LedgerHQ/ledger-live/commit/60571b4d76df717df29f26679ece96e4d8ba6bfc) Thanks [@cted-ledger](https://github.com/cted-ledger)! - Categorize coin-module call failures that happen before the chain answers (no response, timeout, rate limit, server and client errors, unusable explorer response), and cap no-response failures with one budget per client

- [#25511](https://github.com/LedgerHQ/ledger-live/pull/25511) [`66bf5fa`](https://github.com/LedgerHQ/ledger-live/commit/66bf5fa52be674def24d3fb8cf27919e4098ce3d) Thanks [@dilaouid](https://github.com/dilaouid)! - feat(wallet-api): cancel pending sign requests when a dApp disconnects

- [#26045](https://github.com/LedgerHQ/ledger-live/pull/26045) [`1a83531`](https://github.com/LedgerHQ/ledger-live/commit/1a835316792bd5b68bed6fddd4ac2f933ff56bdb) Thanks [@live-github-bot](https://github.com/apps/live-github-bot)! - Count the deposit alone as delegated for EVM staking: coin-evm's `Stake.amount` now includes the pending rewards, shown apart as `pendingRewards`. Adds the optional `BridgeApi.getDelegatedAmount`.

- [#25805](https://github.com/LedgerHQ/ledger-live/pull/25805) [`963a929`](https://github.com/LedgerHQ/ledger-live/commit/963a92996ed65068324f06a21dfb3a055f703e2a) Thanks [@mateuszpalosz-ext](https://github.com/mateuszpalosz-ext)! - Show frozen XRP tokens on mobile and disable their Send and Receive actions

- [#26036](https://github.com/LedgerHQ/ledger-live/pull/26036) [`33b15e0`](https://github.com/LedgerHQ/ledger-live/commit/33b15e01af19278aaa695043abb0ee6a8eed426f) Thanks [@paoun-ledger](https://github.com/paoun-ledger)! - Remove reserved blocks from out of memory prediction to allow filling the device memory

- [#25609](https://github.com/LedgerHQ/ledger-live/pull/25609) [`b4487c6`](https://github.com/LedgerHQ/ledger-live/commit/b4487c640f0b08682804cff533487cd87a1ad89c) Thanks [@dilaouid](https://github.com/dilaouid)! - fix(send): wait for bridge pending for validating a memo in recipient step

- [#25682](https://github.com/LedgerHQ/ledger-live/pull/25682) [`2e4a6ce`](https://github.com/LedgerHQ/ledger-live/commit/2e4a6ce2608d71ad03970d9c40848686c28868d5) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Fix Hedera receive and send for accounts added through account discovery, by holding the device public key in the descriptor key beside the account id

- [#25982](https://github.com/LedgerHQ/ledger-live/pull/25982) [`6415acf`](https://github.com/LedgerHQ/ledger-live/commit/6415acf22e5a107d801592f77c160d7bec636295) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Remove unused device code: getBitcoinLikeInfo, openApp, uninstallLanguage, uninstallAllApps, the deviceSDK genuine check, useDeviceHasUpdatesAvailable, the reinstall configuration consent command and getActiveConnectedDevice

- [#25870](https://github.com/LedgerHQ/ledger-live/pull/25870) [`6de318c`](https://github.com/LedgerHQ/ledger-live/commit/6de318c4984fa8922d01bd6b161e03adf798f454) Thanks [@francois-guerin-ledger](https://github.com/francois-guerin-ledger)! - Read the A4 operations event per transaction when A4 reads are enabled, and fall back to the parts for transactions without it

- [#25848](https://github.com/LedgerHQ/ledger-live/pull/25848) [`cc7893d`](https://github.com/LedgerHQ/ledger-live/commit/cc7893d2155a5bbffa7b579310357990d2664ee4) Thanks [@francois-guerin-ledger](https://github.com/francois-guerin-ledger)! - Let the A4 operations read take a loader for the event context

- [#25838](https://github.com/LedgerHQ/ledger-live/pull/25838) [`eeeccd1`](https://github.com/LedgerHQ/ledger-live/commit/eeeccd1bf9905fda038fb4d6b288a795ef893b1a) Thanks [@francois-guerin-ledger](https://github.com/francois-guerin-ledger)! - Convert the A4 operations event of a failed transaction with its fee charged once per payer, and give token events without details their operation type

- [#25735](https://github.com/LedgerHQ/ledger-live/pull/25735) [`a1d64cf`](https://github.com/LedgerHQ/ledger-live/commit/a1d64cf215805cb723377bda48a29898f4176303) Thanks [@francois-guerin-ledger](https://github.com/francois-guerin-ledger)! - Add the A4 coin-framework operations event types and a validated parser, not wired yet

- [#25845](https://github.com/LedgerHQ/ledger-live/pull/25845) [`dfa344d`](https://github.com/LedgerHQ/ledger-live/commit/dfa344d8aaec0c33d0df10293f6975fdd1e0d5a7) Thanks [@francois-guerin-ledger](https://github.com/francois-guerin-ledger)! - Read the A4 operations event of a transaction first when given an event context, and fall back to its parts or assets

- [#26065](https://github.com/LedgerHQ/ledger-live/pull/26065) [`973aea1`](https://github.com/LedgerHQ/ledger-live/commit/973aea1aae63953a91d74d880fd4b071b8cf65f6) Thanks [@mdomanski-ext-ledger](https://github.com/mdomanski-ext-ledger)! - Explain the XRP issuer fee with an info tooltip on the send amount screen of desktop and mobile. Keep hidden XRP tokens out of the add token list on desktop and mobile, so adding one no longer overwrites its trust line.

- [#25777](https://github.com/LedgerHQ/ledger-live/pull/25777) [`6050d49`](https://github.com/LedgerHQ/ledger-live/commit/6050d496578a70d624baaa67cd0feab7b287bdbf) Thanks [@amaslakov](https://github.com/amaslakov)! - Stop showing the Tronify rental fee on the energy rental signature step

- [#25953](https://github.com/LedgerHQ/ledger-live/pull/25953) [`2716dee`](https://github.com/LedgerHQ/ledger-live/commit/2716deeacc968bfedd0bad72c422ec6eeb479aed) Thanks [@amaslakov](https://github.com/amaslakov)! - Show a Canton send or offer action rejected on the device as rejected on device, not as a raw 0x6985 error

- [#25869](https://github.com/LedgerHQ/ledger-live/pull/25869) [`61b0581`](https://github.com/LedgerHQ/ledger-live/commit/61b05814db6e9bfbe8d85a18a5a3b3df4753dcde) Thanks [@amaslakov](https://github.com/amaslakov)! - Register the cardano_testnet currency with the cardano family

- [#25478](https://github.com/LedgerHQ/ledger-live/pull/25478) [`1455846`](https://github.com/LedgerHQ/ledger-live/commit/1455846d5ab1c28e8d6c03cc2ee22717c25e957f) Thanks [@cted-ledger](https://github.com/cted-ledger)! - Remove the `getWalletApiSpendableBalance` bridge extension: live apps receive every account's own spendable balance and read the public funds of Zcash and Aleo from the balance rows

- [#25455](https://github.com/LedgerHQ/ledger-live/pull/25455) [`b611929`](https://github.com/LedgerHQ/ledger-live/commit/b6119298d6f61c6e5103829709b1433afa3a790b) Thanks [@henri-ly](https://github.com/henri-ly)! - Report the signed operation as the result of `signRawTransactionIntent` and attribute its bridge call to the live app given as `manifestId`

- [#26021](https://github.com/LedgerHQ/ledger-live/pull/26021) [`e525675`](https://github.com/LedgerHQ/ledger-live/commit/e525675789ac50d606271fbe04af30af754b2ccd) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Remove the unused legacy EVM signer and its `hw-app-eth` dependency: the EVM signers require a DMK transport and throw `DmkTransportRequired` otherwise, and `EvmSigner` no longer has `setLoadConfig`, `clearSignTransaction` or a resolution config argument

- [#26027](https://github.com/LedgerHQ/ledger-live/pull/26027) [`ce46fe6`](https://github.com/LedgerHQ/ledger-live/commit/ce46fe6a6e9bd34cc3a0640963c25cd2cd2dfc93) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Remove the legacy Solana signer and the ldmkSolanaSigner feature flag: the Solana signer requires a DMK transport and throws `DmkTransportRequired` otherwise

- [#25775](https://github.com/LedgerHQ/ledger-live/pull/25775) [`fb7fa7d`](https://github.com/LedgerHQ/ledger-live/commit/fb7fa7dfc1a280b0cfbdc83cd93ef94f1ab1f424) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Throw AccountDataNotServedError from FullSync staking reader when account has no staking data

- [#25895](https://github.com/LedgerHQ/ledger-live/pull/25895) [`c67eea5`](https://github.com/LedgerHQ/ledger-live/commit/c67eea5976ab695192e98558d89e64b01fb1d86d) Thanks [@KVNLS](https://github.com/KVNLS)! - Don't report an account's history as funds received on its first sync

- [#26044](https://github.com/LedgerHQ/ledger-live/pull/26044) [`ebd48d6`](https://github.com/LedgerHQ/ledger-live/commit/ebd48d6cf0a351d7d80c665942611f45f3caafbb) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Serve the receive address from the account descriptor, without a full sync, where its key is the receive address

- [#25714](https://github.com/LedgerHQ/ledger-live/pull/25714) [`ba8332d`](https://github.com/LedgerHQ/ledger-live/commit/ba8332df03fb9458b7f5fde7214cd3bacfef80ac) Thanks [@renovate-operator-ledger](https://github.com/apps/renovate-operator-ledger)! - chore(deps): update dependency @types/pako to v2.0.4

  - Updated `@types/pako` to `2.0.4`

- [#25762](https://github.com/LedgerHQ/ledger-live/pull/25762) [`d238b47`](https://github.com/LedgerHQ/ledger-live/commit/d238b4767e2520de49837d0020eee8bd8cfdb124) Thanks [@francois-guerin-ledger](https://github.com/francois-guerin-ledger)! - Keep the fee of failed transactions and self-sends in A4 operations when no transfer moves funds

- [#25812](https://github.com/LedgerHQ/ledger-live/pull/25812) [`ef39f9a`](https://github.com/LedgerHQ/ledger-live/commit/ef39f9a4d7b8ae49b1ed43d7e69e5451233df8fe) Thanks [@cted-ledger](https://github.com/cted-ledger)! - Omit coin-module call duration when the process is suspended mid-call

- [#25941](https://github.com/LedgerHQ/ledger-live/pull/25941) [`99b5826`](https://github.com/LedgerHQ/ledger-live/commit/99b5826662c4b7f1291c305014e36465b09e9fd6) Thanks [@lysyi3m](https://github.com/lysyi3m)! - Make coin-ton stateless: `createBridges` and the device transaction config take a `Context`, the indexer URL is the required https `node.url` of `config_currency_ton`, and the history page size, jetton transfer fee and minimum balance are optional config fields. `setCoinConfig`/`getCoinConfig`, the `infra` config and the `@ledgerhq/logs` dependency are removed; the TON fee errors show the configured amount.

- [#25455](https://github.com/LedgerHQ/ledger-live/pull/25455) [`b611929`](https://github.com/LedgerHQ/ledger-live/commit/b6119298d6f61c6e5103829709b1433afa3a790b) Thanks [@henri-ly](https://github.com/henri-ly)! - Let a live app cancel its pending `transaction.signRaw` and `bitcoin.signPsbt` requests through `custom.signature.cancel`, using the `requestGroupId` of the request `meta`

- [#25732](https://github.com/LedgerHQ/ledger-live/pull/25732) [`e29576c`](https://github.com/LedgerHQ/ledger-live/commit/e29576c18a397d08836c22dfc16c5b718b7815b4) Thanks [@semeano](https://github.com/semeano)! - Show the network fee of the new send flow in the account's fees currency, so VeChain fees read in VTHO instead of VET

- [#25725](https://github.com/LedgerHQ/ledger-live/pull/25725) [`3111fb9`](https://github.com/LedgerHQ/ledger-live/commit/3111fb916098ee600ede1a0989a0e985e4cbd8f5) Thanks [@mdomanski-ext-ledger](https://github.com/mdomanski-ext-ledger)! - Fix XRP token flows after dev review and update coin-xrp to 13.11.0

- [#25925](https://github.com/LedgerHQ/ledger-live/pull/25925) [`b74273c`](https://github.com/LedgerHQ/ledger-live/commit/b74273cb7fedc00d46d89e44f278fb604ec34592) Thanks [@cted-ledger](https://github.com/cted-ledger)! - Declare transfers to another account of the same seed to the Zcash app from the new send flow

### Patch Changes

- Updated dependencies [[`26e50a7`](https://github.com/LedgerHQ/ledger-live/commit/26e50a78e1403631ce407c8de26eed110f8dd323), [`aa325f1`](https://github.com/LedgerHQ/ledger-live/commit/aa325f17b78f1bf7d04f441853a2ecbda6474c74), [`6595a40`](https://github.com/LedgerHQ/ledger-live/commit/6595a407600e05dba0cc943ce9130898a5d9262b), [`b8e15c6`](https://github.com/LedgerHQ/ledger-live/commit/b8e15c664a3487e6e33d1b6a93242c47105c977a), [`1049f1e`](https://github.com/LedgerHQ/ledger-live/commit/1049f1efc77365cc07463ce1d72cba9e017f2d48), [`efc9f19`](https://github.com/LedgerHQ/ledger-live/commit/efc9f196110599cb42c98f798911de69157d9faa), [`f1b932e`](https://github.com/LedgerHQ/ledger-live/commit/f1b932e384ba25b89d38cffd0ce892f471cd9598), [`157e1e9`](https://github.com/LedgerHQ/ledger-live/commit/157e1e9970d46284f1e7cfe9a8d3a2e76666f0ac), [`49fb6e1`](https://github.com/LedgerHQ/ledger-live/commit/49fb6e192d8d11340fa4a992c3d1c7b8021fa514), [`b34078b`](https://github.com/LedgerHQ/ledger-live/commit/b34078b612dd1ee3798c1022131122d48a245dd3), [`9be6819`](https://github.com/LedgerHQ/ledger-live/commit/9be6819a8f3d8fa0ec12070715a933050a002665), [`70848c8`](https://github.com/LedgerHQ/ledger-live/commit/70848c8490dd8499962c7ee78607242c16713e2c), [`2073c81`](https://github.com/LedgerHQ/ledger-live/commit/2073c81c5d18082d7b677a7ed13e115ace5784cb), [`ce86058`](https://github.com/LedgerHQ/ledger-live/commit/ce860582a8d75b901a1957d54a3db0c6efde3e06), [`bdbf0de`](https://github.com/LedgerHQ/ledger-live/commit/bdbf0decf78d271088d4edcbe95d496357953c4a), [`faecc2b`](https://github.com/LedgerHQ/ledger-live/commit/faecc2b525ad688b5b812c776c53d6cc442b3b26), [`acf3c7e`](https://github.com/LedgerHQ/ledger-live/commit/acf3c7e2e5bfa2fd9474df8a0d68a3fb2bd5f8cd), [`b908128`](https://github.com/LedgerHQ/ledger-live/commit/b90812875f7c5259669239955421bbe3b8dd5653), [`5582f6c`](https://github.com/LedgerHQ/ledger-live/commit/5582f6c15e08b77b539eef0ac6ed065fadfa5f9c), [`d46cd80`](https://github.com/LedgerHQ/ledger-live/commit/d46cd80da82beec09a1cf5a6820a338a05903345), [`f864ead`](https://github.com/LedgerHQ/ledger-live/commit/f864ead9bc4b173305b1ee5145248959b223e6af), [`60571b4`](https://github.com/LedgerHQ/ledger-live/commit/60571b4d76df717df29f26679ece96e4d8ba6bfc), [`a78c559`](https://github.com/LedgerHQ/ledger-live/commit/a78c559bae126a05a97dcd4448c225af78f59c4b), [`66bf5fa`](https://github.com/LedgerHQ/ledger-live/commit/66bf5fa52be674def24d3fb8cf27919e4098ce3d), [`1a83531`](https://github.com/LedgerHQ/ledger-live/commit/1a835316792bd5b68bed6fddd4ac2f933ff56bdb), [`fc80ebd`](https://github.com/LedgerHQ/ledger-live/commit/fc80ebd7d4ca876f4016a45157ba80a49a1d5cc4), [`6bc039e`](https://github.com/LedgerHQ/ledger-live/commit/6bc039e550ce3c786d7b7dc0ca3a125d97317623), [`8cd5a32`](https://github.com/LedgerHQ/ledger-live/commit/8cd5a32041b9f222cdab14c93808d627108656b8), [`c2acaf1`](https://github.com/LedgerHQ/ledger-live/commit/c2acaf186c57a214ca91fecfa766c2144f9b22b2), [`31b12db`](https://github.com/LedgerHQ/ledger-live/commit/31b12dbf30422587700278413d050f16619bd6d4), [`8cd250d`](https://github.com/LedgerHQ/ledger-live/commit/8cd250d6a72300ec032e4cf24a65494f0bfe60f7), [`14846e5`](https://github.com/LedgerHQ/ledger-live/commit/14846e5fb90ccefefafcc5b8e289e69fdfa88518), [`6415acf`](https://github.com/LedgerHQ/ledger-live/commit/6415acf22e5a107d801592f77c160d7bec636295), [`2716dee`](https://github.com/LedgerHQ/ledger-live/commit/2716deeacc968bfedd0bad72c422ec6eeb479aed), [`0de8d5e`](https://github.com/LedgerHQ/ledger-live/commit/0de8d5e68f3a917a0a788a1186f8c9627c840268), [`472ef37`](https://github.com/LedgerHQ/ledger-live/commit/472ef3774e950329b7c7b240ccb5406af5add0a9), [`961f487`](https://github.com/LedgerHQ/ledger-live/commit/961f487e48d1f6b3b7bb5a64715fd823204cf791), [`44bb422`](https://github.com/LedgerHQ/ledger-live/commit/44bb422a3c1bdb792f5e2e5004c4c9aa65aa6362), [`58327e2`](https://github.com/LedgerHQ/ledger-live/commit/58327e26f0db58a51531a0eafc37a526308fe4b2), [`e525675`](https://github.com/LedgerHQ/ledger-live/commit/e525675789ac50d606271fbe04af30af754b2ccd), [`ce46fe6`](https://github.com/LedgerHQ/ledger-live/commit/ce46fe6a6e9bd34cc3a0640963c25cd2cd2dfc93), [`7ebee1c`](https://github.com/LedgerHQ/ledger-live/commit/7ebee1c455d0989eb6a221f8bb56f6ac53c55d73), [`d379aa4`](https://github.com/LedgerHQ/ledger-live/commit/d379aa4f5264d14f36e1b8e7d22ed0150e87c3b9), [`ebd48d6`](https://github.com/LedgerHQ/ledger-live/commit/ebd48d6cf0a351d7d80c665942611f45f3caafbb), [`ef39f9a`](https://github.com/LedgerHQ/ledger-live/commit/ef39f9a4d7b8ae49b1ed43d7e69e5451233df8fe), [`a326635`](https://github.com/LedgerHQ/ledger-live/commit/a32663550d29f28ef8b5cb2750ae74aa70e71aa9), [`99b5826`](https://github.com/LedgerHQ/ledger-live/commit/99b5826662c4b7f1291c305014e36465b09e9fd6), [`18fa6d8`](https://github.com/LedgerHQ/ledger-live/commit/18fa6d8c1847859a1131e0017f9b90936abdf5f6), [`4701325`](https://github.com/LedgerHQ/ledger-live/commit/4701325541002e78b2c5873f484b1a7bc9b71a56), [`688af58`](https://github.com/LedgerHQ/ledger-live/commit/688af589ee2bbef39b3e5bb1181480d2ceccbf48), [`5fb18d3`](https://github.com/LedgerHQ/ledger-live/commit/5fb18d3a3a86f56a7d6bab244c54334476c6782c), [`b74273c`](https://github.com/LedgerHQ/ledger-live/commit/b74273cb7fedc00d46d89e44f278fb604ec34592), [`fd71464`](https://github.com/LedgerHQ/ledger-live/commit/fd71464a4a0eb2340f42386f65c5209a97996cd7)]:
  - @ledgerhq/coin-cosmos@4.1.0-next.0
  - @ledgerhq/coin-polkadot@9.6.0-next.0
  - @domain/entity-interest-rate@0.4.0-next.0
  - @domain/api-aggregated-assets@0.9.0-next.0
  - @features/platform-aggregated-assets@0.8.0-next.0
  - @shared/feature-flags@0.34.0-next.0
  - @shared/env@0.15.0-next.0
  - @ledgerhq/ledger-wallet-framework@4.0.0-next.0
  - @domain/entity-account-operation@0.5.0-next.0
  - @features/platform-account-source-coin-module@0.6.0-next.0
  - @domain/entity-account-balance@0.5.0-next.0
  - @domain/entity-account-staking@0.2.0-next.0
  - @ledgerhq/coin-aleo@2.13.0-next.0
  - @domain/entity-account-descriptor@0.9.0-next.0
  - @domain/api-account-data@0.8.0-next.0
  - @ledgerhq/coin-celo@5.0.0-next.0
  - @domain/entity-currency-crypto@0.22.0-next.0
  - @domain/entity-account-name@0.6.0-next.0
  - @ledgerhq/live-dmk-shared@0.43.0-next.0
  - @ledgerhq/live-signer-evm@0.25.0-next.0
  - @ledgerhq/live-signer-zcash@0.14.0-next.0
  - @ledgerhq/coin-internet_computer@5.0.0-next.0
  - @domain/entity-derivation@0.4.0-next.0
  - @domain/entity-account@0.6.0-next.0
  - @ledgerhq/coin-tron@10.7.0-next.0
  - @features/platform-coin-observability@0.4.0-next.0
  - @ledgerhq/live-signer-solana@0.24.0-next.0
  - @features/platform-wallet-api-signature-cancel@0.2.0-next.0
  - @ledgerhq/coin-multiversx@1.9.0-next.0
  - @ledgerhq/coin-aptos@4.9.0-next.0
  - @ledgerhq/transaction-observability@0.9.0-next.0
  - @ledgerhq/coin-near@1.10.0-next.0
  - @ledgerhq/device-core@0.12.0-next.0
  - @ledgerhq/coin-canton@4.1.0-next.0
  - @ledgerhq/coin-solana@4.0.0-next.0
  - @ledgerhq/coin-sui@3.0.0-next.0
  - @ledgerhq/coin-cardano@4.0.0-next.0
  - @ledgerhq/coin-filecoin@3.2.0-next.0
  - @ledgerhq/coin-ton@1.0.0-next.0
  - @ledgerhq/coin-zcash@1.4.0-next.0
  - @ledgerhq/coin-concordium@3.0.0-next.0
  - @ledgerhq/live-signer-cosmos@0.6.9-next.0
  - @ledgerhq/live-signer-polkadot@0.1.9-next.0
  - @ledgerhq/asset-aggregation@0.20.2-next.0
  - @domain/api-currency-token@0.9.2-next.0
  - @domain/api-market-chart@0.2.1-next.0
  - @domain/api-market-countervalues@0.5.1-next.0
  - @domain/api-swap-quotes@0.4.2-next.0
  - @features/platform-feature-flags@0.13.3-next.0
  - @features/platform-feature-flags-firebase@0.1.8-next.0
  - @features/platform-env@0.4.7-next.0
  - @ledgerhq/ledger-cal-service@1.20.1-next.0
  - @ledgerhq/ledger-trust-service@0.8.25-next.0
  - @ledgerhq/coin-algorand@2.7.1-next.0
  - @ledgerhq/coin-bitcoin@1.5.1-next.0
  - @ledgerhq/coin-casper@3.9.2-next.0
  - @ledgerhq/coin-hedera@3.5.2-next.0
  - @ledgerhq/coin-icon@0.34.2-next.0
  - @ledgerhq/coin-kaspa@2.9.2-next.0
  - @ledgerhq/coin-mina@1.27.2-next.0
  - @ledgerhq/coin-stacks@0.38.2-next.0
  - @ledgerhq/coin-vechain@4.7.2-next.0
  - @ledgerhq/live-signer-icp@0.1.17-next.0
  - @domain/entity-account-balance-history@0.4.1-next.0
  - @ledgerhq/live-signer-aleo@0.20.1-next.0
  - @domain/entity-account-context@0.2.1-next.0
  - @domain/entity-account-receive@0.2.1-next.0
  - @domain/entity-account-status@0.2.1-next.0
  - @features/platform-account-discovery@0.3.1-next.0
  - @ledgerhq/live-signer-celo@1.2.18-next.0
  - @domain/entity-currency@0.5.3-next.0
  - @domain/entity-currency-token@0.6.2-next.0
  - @domain/entity-market-countervalues@0.6.2-next.0
  - @domain/entity-network@0.2.1-next.0
  - @features/platform-account-analytics@0.2.0
  - @features/platform-market-countervalues@0.6.2-next.0
  - @ledgerhq/live-signer-tron@0.2.9-next.0
  - @ledgerhq/hw-app-eth@7.14.2-next.0
  - @ledgerhq/live-signer-canton@0.9.31-next.0
  - @domain/entity-account-data@0.7.1-next.0
  - @ledgerhq/wallet-btc@2.0.0
  - @ledgerhq/live-signer-concordium@0.9.10-next.0
  - @ledgerhq/hw-app-sui@1.13.0

## 38.10.0

### Minor Changes

- [#25419](https://github.com/LedgerHQ/ledger-live/pull/25419) [`afe8aea`](https://github.com/LedgerHQ/ledger-live/commit/afe8aea94052e7475b17e203028ca7e02e2848e1) Thanks [@qperrot](https://github.com/qperrot)! - Remove the discontinued Horizen (zencash) currency and its bitcoin-family support

- [#25269](https://github.com/LedgerHQ/ledger-live/pull/25269) [`46908ef`](https://github.com/LedgerHQ/ledger-live/commit/46908efa878b3454dc87b48d0491b80d8e09a1ad) Thanks [@ooke-ledger](https://github.com/ooke-ledger)! - Default the Perps deposit funding account to the largest USDC or USDT balance on any supported network, else to the account with the highest fiat balance, instead of native Arbitrum USDC only

- [#25623](https://github.com/LedgerHQ/ledger-live/pull/25623) [`aca6818`](https://github.com/LedgerHQ/ledger-live/commit/aca68184987bd9251ea8cb814ad317a583888174) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Add the account discovery completion step, the device step after selection: Aleo asks the view key of each selected account

- [#25620](https://github.com/LedgerHQ/ledger-live/pull/25620) [`24053ae`](https://github.com/LedgerHQ/ledger-live/commit/24053aee3e42f3c38bd6adc969b6b88a8f94df40) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Read the Aleo account status from its coin module, on its public state

- [#24754](https://github.com/LedgerHQ/ledger-live/pull/24754) [`282a032`](https://github.com/LedgerHQ/ledger-live/commit/282a032d2a85ad89cbe2bb782f45d4dd31c398eb) Thanks [@qperrot](https://github.com/qperrot)! - Pass the Bitcoin coin control and OP_RETURN data to the generic bridge

- [#25403](https://github.com/LedgerHQ/ledger-live/pull/25403) [`ad89974`](https://github.com/LedgerHQ/ledger-live/commit/ad89974f3c2f6096daa70d429b330d6c06d935c6) Thanks [@vpenskyi-ledger](https://github.com/vpenskyi-ledger)! - Keep the swap status dialog polling when asking a 1inch swap again as 1inch Fusion fails

- [#25485](https://github.com/LedgerHQ/ledger-live/pull/25485) [`edb82f3`](https://github.com/LedgerHQ/ledger-live/commit/edb82f30db924af09901e630d9a8ee58ceefc200) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Migrate the Market categories hooks to @domain/api-market-trending-categories and remove the live-common trending categories endpoint

- [#25483](https://github.com/LedgerHQ/ledger-live/pull/25483) [`79d9979`](https://github.com/LedgerHQ/ledger-live/commit/79d99790d42b7a22d5d711f8029c3ecfced12fe0) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Migrate useGlobalMarketData to @domain/api-market-index-global and remove the live-common hook and its useMarketDataProvider re-export. Use `useGetGlobalMarketDataQuery` from `@domain/api-market-index-global` instead.

- [#25428](https://github.com/LedgerHQ/ledger-live/pull/25428) [`452b4ed`](https://github.com/LedgerHQ/ledger-live/commit/452b4ed3cc44a6c9dc9726dfe0aa840b0cd3babd) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Follow coin-modules ADR-079: the coin module account status answers `activated` instead of `isOnboarded`, each field optional, and the asset activation gate no longer names its method

- [#25502](https://github.com/LedgerHQ/ledger-live/pull/25502) [`fcd1d97`](https://github.com/LedgerHQ/ledger-live/commit/fcd1d979dcce6f25d9e4dfcf7dd6b68d79b8b03c) Thanks [@cted-ledger](https://github.com/cted-ledger)! - Stop listing a NEAR account's staking pools at each sync while its own operation is pending

- [#25452](https://github.com/LedgerHQ/ledger-live/pull/25452) [`df87327`](https://github.com/LedgerHQ/ledger-live/commit/df87327cc5a200a198fac23ee926ffff764f89de) Thanks [@amaslakov](https://github.com/amaslakov)! - Read the Internet Computer node URL from the coin config. Breaking: `createBridges` takes a `Context` instead of an optional config getter.

- [#25436](https://github.com/LedgerHQ/ledger-live/pull/25436) [`8030207`](https://github.com/LedgerHQ/ledger-live/commit/803020759f7f1b66ddeede81a2cd88c4fc36708a) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Keep `@domain/entity-account-descriptor` for the edges: AccountUUID moves to `@domain/entity-account`, NetworkId and Address to the new `@domain/entity-network`, DerivationPath and the legacy path bridges to `@domain/entity-derivation`

- [#25366](https://github.com/LedgerHQ/ledger-live/pull/25366) [`b094d66`](https://github.com/LedgerHQ/ledger-live/commit/b094d66bd09698710255e7a1f754b9bfcaa0a974) Thanks [@mdomanski-ext-ledger](https://github.com/mdomanski-ext-ledger)! - Fetch the XRP owner reserve for the Manage assets locked amount instead of a hardcoded 0.2 XRP, and show a skeleton while it and the transfer fee load, or "Couldn't load" if they fail

- [#25502](https://github.com/LedgerHQ/ledger-live/pull/25502) [`fcd1d97`](https://github.com/LedgerHQ/ledger-live/commit/fcd1d979dcce6f25d9e4dfcf7dd6b68d79b8b03c) Thanks [@cted-ledger](https://github.com/cted-ledger)! - Replace the provisional row of a NEAR transaction read again once its outcome is indexed, instead of keeping both

- [#25362](https://github.com/LedgerHQ/ledger-live/pull/25362) [`c1f5e3f`](https://github.com/LedgerHQ/ledger-live/commit/c1f5e3f808ab22c42bd0cbc1125106ff84a6e4c7) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Remove the legacy starred accounts feature: drop `starredIds` from `AccountUserData` and `starred` from `AccountRaw` and `TokenAccountRaw`

- [#25256](https://github.com/LedgerHQ/ledger-live/pull/25256) [`69913ea`](https://github.com/LedgerHQ/ledger-live/commit/69913ea3e54831b7f6ddf731cd43d2857048e365) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Expose getAccountStatus on the Canton coin module for account discovery

- [#25255](https://github.com/LedgerHQ/ledger-live/pull/25255) [`6bb12b6`](https://github.com/LedgerHQ/ledger-live/commit/6bb12b62cf964b8bb137701c5f7d1b5cdc43e6e6) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Answer the Concordium account status from its coin module: onboarded and used once the public key has an account on chain

- [#25580](https://github.com/LedgerHQ/ledger-live/pull/25580) [`d35cf10`](https://github.com/LedgerHQ/ledger-live/commit/d35cf10970da952fb6a760b6c839f28f0ec85758) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Read the data of accounts discovery found before they are added, through a discoveredAccounts register; move discovery behind the edge-only `@features/platform-account-discovery/descriptor` entry

- [#25329](https://github.com/LedgerHQ/ledger-live/pull/25329) [`94ab4d4`](https://github.com/LedgerHQ/ledger-live/commit/94ab4d4a03d8e1da355787559ef8e85062071841) Thanks [@dilaouid](https://github.com/dilaouid)! - feat(solana): show the network fee, recipient token account deposit and locked reserve apart in the insufficient SOL message of token sends

- [#25549](https://github.com/LedgerHQ/ledger-live/pull/25549) [`fefcb96`](https://github.com/LedgerHQ/ledger-live/commit/fefcb969e1beebb913e87214923f936d4b63ce54) Thanks [@live-github-bot](https://github.com/apps/live-github-bot)! - EVM: let `validateIntent` report a refused fee estimation (`validatesRefusedEstimation`), needed for coin-evm versions whose `estimateFees` rejects a failed gas estimation instead of returning a 0 gas limit

- [#25582](https://github.com/LedgerHQ/ledger-live/pull/25582) [`44c63d1`](https://github.com/LedgerHQ/ledger-live/commit/44c63d1ed48ea109d1d7328553f29cef9cd52653) Thanks [@qperrot](https://github.com/qperrot)! - Show a failed token transfer as a failed send of its attempted amount, without moving the token balance history

- [#25381](https://github.com/LedgerHQ/ledger-live/pull/25381) [`26bc734`](https://github.com/LedgerHQ/ledger-live/commit/26bc7347d5d2c4bfa09bc09ccbaf3c617e33cf8f) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Hide the custom data of account ids (Aleo: the view key) in DevTools

- [#25315](https://github.com/LedgerHQ/ledger-live/pull/25315) [`1663731`](https://github.com/LedgerHQ/ledger-live/commit/1663731fef8a41ea69ed82867f8a28d9da326a50) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Remove unused rlp and prop-types dependencies

- [#25622](https://github.com/LedgerHQ/ledger-live/pull/25622) [`2c7d456`](https://github.com/LedgerHQ/ledger-live/commit/2c7d456c2496901a4e4f33f2f01d4df60570f73c) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Keep the account context in the legacy account id: `toLegacyAccount`, `placeholderAccount` and `syncDetached` take it, `accountContextOf` reads it back (Aleo: the view key)

- [#25321](https://github.com/LedgerHQ/ledger-live/pull/25321) [`71d36df`](https://github.com/LedgerHQ/ledger-live/commit/71d36dffa7755351d345333b50530392b194dd7b) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Replace isomorphic-ws with the native global WebSocket

- [#25376](https://github.com/LedgerHQ/ledger-live/pull/25376) [`ae89855`](https://github.com/LedgerHQ/ledger-live/commit/ae898555a9637ca2db1853fe34eadfade620b03c) Thanks [@amaslakov](https://github.com/amaslakov)! - Reduce repeated Canton history scans and record received offers that sync held back once they settle

- [#25699](https://github.com/LedgerHQ/ledger-live/pull/25699) [`089284b`](https://github.com/LedgerHQ/ledger-live/commit/089284b16bfee3dd5f6255799c58f5c8dbe108c8) Thanks [@shazzzam](https://github.com/shazzzam)! - Add the LI.FI Intents swap provider terms of use, name and scan.li.fi explorer link

- [#25272](https://github.com/LedgerHQ/ledger-live/pull/25272) [`4c21466`](https://github.com/LedgerHQ/ledger-live/commit/4c214663e4cd3080f6c7bde278fb4229a19fff30) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Account discovery names a Polkadot account on Asset Hub once Polkadot migrated there, as the legacy scan does

- [#25021](https://github.com/LedgerHQ/ledger-live/pull/25021) [`4779bbd`](https://github.com/LedgerHQ/ledger-live/commit/4779bbd567b2f36cf01751c022a978b2d93cf288) Thanks [@CremaFR](https://github.com/CremaFR)! - Sign Perps trading actions with the Device Intent Executor behind the ptxPerpsDeviceIntentSign and ptxPerpsDeviceIntentSignMobile flags

- [#25137](https://github.com/LedgerHQ/ledger-live/pull/25137) [`43f6c2c`](https://github.com/LedgerHQ/ledger-live/commit/43f6c2c591f57a76117deeedea81830c7f3e3e2f) Thanks [@vpenskyi-ledger](https://github.com/vpenskyi-ledger)! - Fix 1inch Fusion swaps stuck as processing in the swap history and transaction status, and show expired swaps as finished instead of pending

- [#25488](https://github.com/LedgerHQ/ledger-live/pull/25488) [`866ed62`](https://github.com/LedgerHQ/ledger-live/commit/866ed62f04647abce7efeff0ebefe79c8e5bafde) Thanks [@semeano](https://github.com/semeano)! - fix(coin-near): partition the native balance between the liquid funds and the staking positions, summed by the generic adapter through `partitionsNativeBalance`, so staked NEAR is counted once

- [#25583](https://github.com/LedgerHQ/ledger-live/pull/25583) [`52ba745`](https://github.com/LedgerHQ/ledger-live/commit/52ba7459509dbdaeb551bb24b8bd7965e2f0f252) Thanks [@lysyi3m](https://github.com/lysyi3m)! - Make coin-concordium stateless: `createBridges` takes a `Context`, and the proxy tuning, fee fallbacks, cache TTLs and WalletConnect relay come from `config_currency_concordium*`. `assignFromAccountRaw` may return a promise, which deserialization awaits.

- [#25370](https://github.com/LedgerHQ/ledger-live/pull/25370) [`a2c94d1`](https://github.com/LedgerHQ/ledger-live/commit/a2c94d127158e06504d0e50f5f583d3fba7eb2e6) Thanks [@henri-ly](https://github.com/henri-ly)! - Pass `broadcast` from the raw-signing device intent to `signRawOperation`, so a PSBT to broadcast is finalized

- [#25502](https://github.com/LedgerHQ/ledger-live/pull/25502) [`fcd1d97`](https://github.com/LedgerHQ/ledger-live/commit/fcd1d979dcce6f25d9e4dfcf7dd6b68d79b8b03c) Thanks [@cted-ledger](https://github.com/cted-ledger)! - Take a NEAR gas refund landing after the account's own transaction as explained, instead of reading the history again for an hour

- [#25430](https://github.com/LedgerHQ/ledger-live/pull/25430) [`59a49df`](https://github.com/LedgerHQ/ledger-live/commit/59a49dfd0974de3bd3ff379ce843a54910ba5a97) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Remove the unused sparkline data from market items: drop `sparklineIn7d`, `SparklineSvgData` and the raw `sparkline` field

- [#25499](https://github.com/LedgerHQ/ledger-live/pull/25499) [`2f67cdd`](https://github.com/LedgerHQ/ledger-live/commit/2f67cdd132e7566adaedd6e84bcce81c7da19c61) Thanks [@francois-guerin-ledger](https://github.com/francois-guerin-ledger)! - Move the Tezos delegate deeplink, the VTHO graph rule, the stake banner params and the Solana raw transaction summary out of the generic Desktop code

- [#25316](https://github.com/LedgerHQ/ledger-live/pull/25316) [`b5dfc59`](https://github.com/LedgerHQ/ledger-live/commit/b5dfc59ec046e0daca132e41002413a9fc0415d4) Thanks [@ishaba](https://github.com/ishaba)! - Resync Tron accounts once to recover operations a truncated history walk or collapsed TRC20 transfers dropped

- [#25323](https://github.com/LedgerHQ/ledger-live/pull/25323) [`514ccdb`](https://github.com/LedgerHQ/ledger-live/commit/514ccdb44d56aaba35f51dac57debf98b6a37533) Thanks [@LucasWerey](https://github.com/LucasWerey)! - Verify shows the receive address on the device, then Got it: the device check runs before the address is shown, the Verified screen is removed, and a mismatch returned by the device still shows its warning

- [#25303](https://github.com/LedgerHQ/ledger-live/pull/25303) [`cbb8d46`](https://github.com/LedgerHQ/ledger-live/commit/cbb8d46fd07ce2e34e0f22d2fe14e8807e2c44ef) Thanks [@renovate-operator-ledger](https://github.com/apps/renovate-operator-ledger)! - chore(deps): update dependency @types/pako to v2.0.4

  - Updated `@types/pako` to `2.0.4`

- [#25510](https://github.com/LedgerHQ/ledger-live/pull/25510) [`e7e5de6`](https://github.com/LedgerHQ/ledger-live/commit/e7e5de62a17c7febdca11d444296379a150ef8c8) Thanks [@mdomanski-ext-ledger](https://github.com/mdomanski-ext-ledger)! - Share the XRP token list, search, trust line transactions and formatting between desktop and mobile, and leave delisted, self-issued and held tokens out of both apps' add token lists

- [#25610](https://github.com/LedgerHQ/ledger-live/pull/25610) [`cf74268`](https://github.com/LedgerHQ/ledger-live/commit/cf74268e58c112da0f00b5640e7b761bb97b4914) Thanks [@lysyi3m](https://github.com/lysyi3m)! - Read the coin-canton gateway page size, cache TTLs, reserve and gateway switch from `config_currency_canton_network*`, where they are required with their values in `cantonDefaults`; an invalid or missing value throws `CantonInvalidConfigError`. `gatewayUrl` and `nodeId` are required, `nodeUrl` is dropped, and the network functions and caches take the `CantonContext` first.

- [#25507](https://github.com/LedgerHQ/ledger-live/pull/25507) [`2692428`](https://github.com/LedgerHQ/ledger-live/commit/2692428bc0c9830797db7475b5d5f8f6b5d819aa) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Read market chart data and supported chart counter currencies from `@domain/api-market-chart` and remove the legacy chart endpoints

- [#25330](https://github.com/LedgerHQ/ledger-live/pull/25330) [`ef25edc`](https://github.com/LedgerHQ/ledger-live/commit/ef25edc7e5a2845fdc1cb9d2c4490f0096038004) Thanks [@dilaouid](https://github.com/dilaouid)! - feat(hypercore): Hide Swap on HyperCore account pages and tighten the spacing above the Perps banner on desktop

- [#25358](https://github.com/LedgerHQ/ledger-live/pull/25358) [`d0066fc`](https://github.com/LedgerHQ/ledger-live/commit/d0066fc405cc950a6b46afa8597969e5bdb40421) Thanks [@mcayuelas-ledger](https://github.com/mcayuelas-ledger)! - Remove the unused market `fetchCurrency` helper and its `api` barrel, which duplicated the RTK Query endpoint in `marketApi.ts`

- [#25236](https://github.com/LedgerHQ/ledger-live/pull/25236) [`560ce2e`](https://github.com/LedgerHQ/ledger-live/commit/560ce2e0d9199b844a8a5961ca9563b684a8e071) Thanks [@lysyi3m](https://github.com/lysyi3m)! - Show a fee paid in a token in that token in the operation details

### Patch Changes

- Updated dependencies [[`faeace9`](https://github.com/LedgerHQ/ledger-live/commit/faeace97ae3de8c6e403e66732bdc16d57d78296), [`afe8aea`](https://github.com/LedgerHQ/ledger-live/commit/afe8aea94052e7475b17e203028ca7e02e2848e1), [`67e32e5`](https://github.com/LedgerHQ/ledger-live/commit/67e32e57f1d22d5097200032dc2e7b9c49cf1e7e), [`aca6818`](https://github.com/LedgerHQ/ledger-live/commit/aca68184987bd9251ea8cb814ad317a583888174), [`fa1161f`](https://github.com/LedgerHQ/ledger-live/commit/fa1161f005a5409dc3d53f9bc2ec475465190a16), [`5feaf06`](https://github.com/LedgerHQ/ledger-live/commit/5feaf06e713cfd096eeede46a624fd8991be6070), [`b4e886d`](https://github.com/LedgerHQ/ledger-live/commit/b4e886db64a3c223fd67850e51dcfd685d5ef1cf), [`c1d2f34`](https://github.com/LedgerHQ/ledger-live/commit/c1d2f347303382fd6394a9ae8b3746a962bd207c), [`452b4ed`](https://github.com/LedgerHQ/ledger-live/commit/452b4ed3cc44a6c9dc9726dfe0aa840b0cd3babd), [`d970833`](https://github.com/LedgerHQ/ledger-live/commit/d9708335f502891ce4c678d629fbd313819c4eff), [`f4241b1`](https://github.com/LedgerHQ/ledger-live/commit/f4241b1899d0e298e7198f235857fff01f7ffd2f), [`df87327`](https://github.com/LedgerHQ/ledger-live/commit/df87327cc5a200a198fac23ee926ffff764f89de), [`9e67809`](https://github.com/LedgerHQ/ledger-live/commit/9e678098ea38d509fc4f19ffe05a2f06003a41c5), [`8030207`](https://github.com/LedgerHQ/ledger-live/commit/803020759f7f1b66ddeede81a2cd88c4fc36708a), [`ea642dd`](https://github.com/LedgerHQ/ledger-live/commit/ea642ddb50ee3418f5d80cb3ec0d682ac7bf8d3b), [`b1cf70d`](https://github.com/LedgerHQ/ledger-live/commit/b1cf70de872f311f1cc4af884c0cf3875f6e57bf), [`0568a9d`](https://github.com/LedgerHQ/ledger-live/commit/0568a9d51bcc7244bad8ae415c7775697fc93811), [`69913ea`](https://github.com/LedgerHQ/ledger-live/commit/69913ea3e54831b7f6ddf731cd43d2857048e365), [`282a032`](https://github.com/LedgerHQ/ledger-live/commit/282a032d2a85ad89cbe2bb782f45d4dd31c398eb), [`62afcbf`](https://github.com/LedgerHQ/ledger-live/commit/62afcbf91ddf5c622d670140ce21cd1f34b2992f), [`25ecb6d`](https://github.com/LedgerHQ/ledger-live/commit/25ecb6db88a4a6566cdc4e6259d42369a5335e2f), [`6bb12b6`](https://github.com/LedgerHQ/ledger-live/commit/6bb12b62cf964b8bb137701c5f7d1b5cdc43e6e6), [`d35cf10`](https://github.com/LedgerHQ/ledger-live/commit/d35cf10970da952fb6a760b6c839f28f0ec85758), [`94ab4d4`](https://github.com/LedgerHQ/ledger-live/commit/94ab4d4a03d8e1da355787559ef8e85062071841), [`44c63d1`](https://github.com/LedgerHQ/ledger-live/commit/44c63d1ed48ea109d1d7328553f29cef9cd52653), [`7627a66`](https://github.com/LedgerHQ/ledger-live/commit/7627a66e667eb4b00ca417603c39d0adf5e2a094), [`32dd38a`](https://github.com/LedgerHQ/ledger-live/commit/32dd38a82237a062e102d5cdc466db4682bf100c), [`b5dfc59`](https://github.com/LedgerHQ/ledger-live/commit/b5dfc59ec046e0daca132e41002413a9fc0415d4), [`5ea4203`](https://github.com/LedgerHQ/ledger-live/commit/5ea4203bdc7b89f7ef0ffe12ae9036b679320a97), [`ae89855`](https://github.com/LedgerHQ/ledger-live/commit/ae898555a9637ca2db1853fe34eadfade620b03c), [`d735125`](https://github.com/LedgerHQ/ledger-live/commit/d73512533b0b2e31337953877db54b735e725de5), [`ed00958`](https://github.com/LedgerHQ/ledger-live/commit/ed00958b914fefe16416405ab3e109f0b2b1d67e), [`089284b`](https://github.com/LedgerHQ/ledger-live/commit/089284b16bfee3dd5f6255799c58f5c8dbe108c8), [`1049173`](https://github.com/LedgerHQ/ledger-live/commit/1049173dd551ad24deb427d55f2aa5dfc8f28f09), [`5f05425`](https://github.com/LedgerHQ/ledger-live/commit/5f0542591bcc57c068913f6123a61bc6977db35b), [`42d1fd6`](https://github.com/LedgerHQ/ledger-live/commit/42d1fd68d14197b3d490118403cd001305f5860d), [`fcf1dd0`](https://github.com/LedgerHQ/ledger-live/commit/fcf1dd043df3b0ae2089f09af5f27a9865daf765), [`5992665`](https://github.com/LedgerHQ/ledger-live/commit/599266587ecabbe12307d9eac9a85b88e0ab99e2), [`9159aba`](https://github.com/LedgerHQ/ledger-live/commit/9159aba9b313cf37b74488b1917f95c0ea064ade), [`aec8cf1`](https://github.com/LedgerHQ/ledger-live/commit/aec8cf112d8ab931bc7db1556f200188973d680c), [`35e9ca8`](https://github.com/LedgerHQ/ledger-live/commit/35e9ca85552282ddc37c47bc4212c81b06a2ee2c), [`3854f2a`](https://github.com/LedgerHQ/ledger-live/commit/3854f2a5178b26b00ec34a347e9f2375892a300d), [`da0570f`](https://github.com/LedgerHQ/ledger-live/commit/da0570ffe3f734d6d1e5432a501699f01f043e71), [`4779bbd`](https://github.com/LedgerHQ/ledger-live/commit/4779bbd567b2f36cf01751c022a978b2d93cf288), [`31cc80c`](https://github.com/LedgerHQ/ledger-live/commit/31cc80c18f3eeed000ce3ee3d97e8e1bdcd1bb37), [`513bdba`](https://github.com/LedgerHQ/ledger-live/commit/513bdba4eee8332446903bb853ec5bc608cb46b9), [`c0f52e3`](https://github.com/LedgerHQ/ledger-live/commit/c0f52e3fca89dd0c2d2fb4ecbb2553e69b7e5c9d), [`1b1d171`](https://github.com/LedgerHQ/ledger-live/commit/1b1d171a6e5fa3be798eeee2ba90d462d3f23dad), [`2a041cf`](https://github.com/LedgerHQ/ledger-live/commit/2a041cf78ce49fe84830537093040cc733a33f84), [`866ed62`](https://github.com/LedgerHQ/ledger-live/commit/866ed62f04647abce7efeff0ebefe79c8e5bafde), [`52ba745`](https://github.com/LedgerHQ/ledger-live/commit/52ba7459509dbdaeb551bb24b8bd7965e2f0f252), [`6294007`](https://github.com/LedgerHQ/ledger-live/commit/6294007fb64934e6923c4d85dd0ff113ec35e50b), [`ed3d726`](https://github.com/LedgerHQ/ledger-live/commit/ed3d726cb936e75f9a54bc782bd97103dafbe51f), [`fcd1d97`](https://github.com/LedgerHQ/ledger-live/commit/fcd1d979dcce6f25d9e4dfcf7dd6b68d79b8b03c), [`59a49df`](https://github.com/LedgerHQ/ledger-live/commit/59a49dfd0974de3bd3ff379ce843a54910ba5a97), [`a376ffb`](https://github.com/LedgerHQ/ledger-live/commit/a376ffb073b8cebd8d59da988e21361f17d73a70), [`fad072f`](https://github.com/LedgerHQ/ledger-live/commit/fad072fe09bf0f17548890472f1f123749d71351), [`62493e1`](https://github.com/LedgerHQ/ledger-live/commit/62493e1d65a96ef1998f1ff8fd0e1880ae6190b9), [`24ce1e8`](https://github.com/LedgerHQ/ledger-live/commit/24ce1e804772ca1f3bbdf74143effce4e021821d), [`78d27e7`](https://github.com/LedgerHQ/ledger-live/commit/78d27e7045c452d503ad88e1ffb4e2621ef00074), [`cf74268`](https://github.com/LedgerHQ/ledger-live/commit/cf74268e58c112da0f00b5640e7b761bb97b4914), [`2bf8c04`](https://github.com/LedgerHQ/ledger-live/commit/2bf8c041f54e6400150a49e78515e7f14680606c), [`5f2a864`](https://github.com/LedgerHQ/ledger-live/commit/5f2a8649a328cc929e823586b124d5a96d0cae42), [`2692428`](https://github.com/LedgerHQ/ledger-live/commit/2692428bc0c9830797db7475b5d5f8f6b5d819aa), [`e6192a1`](https://github.com/LedgerHQ/ledger-live/commit/e6192a1f22ba6226a1ec6aeee31c02412ed4c911), [`440f25f`](https://github.com/LedgerHQ/ledger-live/commit/440f25f86cc2974d80e2c29f823db526dcc5e178)]:
  - @ledgerhq/transaction-observability@0.8.0
  - @shared/feature-flags@0.33.0
  - @domain/entity-currency-crypto@0.21.0
  - @ledgerhq/coin-bitcoin@1.5.0
  - @ledgerhq/wallet-btc@2.0.0
  - @ledgerhq/hw-app-btc@13.0.0
  - @ledgerhq/ledger-wallet-framework@3.14.0
  - @domain/entity-account-context@0.2.0
  - @features/platform-account-discovery@0.3.0
  - @ledgerhq/coin-aleo@2.12.0
  - @ledgerhq/live-dmk-shared@0.42.0
  - @ledgerhq/coin-canton@4.0.0
  - @ledgerhq/coin-concordium@2.0.0
  - @features/platform-account-source-coin-module@0.5.0
  - @domain/entity-account-status@0.2.0
  - @ledgerhq/live-signer-xrp@0.3.0
  - @ledgerhq/coin-algorand@2.7.0
  - @ledgerhq/coin-internet_computer@4.0.0
  - @domain/entity-account-descriptor@0.8.0
  - @domain/entity-account@0.5.0
  - @domain/entity-network@0.2.0
  - @domain/entity-derivation@0.3.0
  - @domain/entity-account-balance@0.4.0
  - @domain/entity-account-balance-history@0.4.0
  - @domain/entity-account-data@0.7.0
  - @domain/entity-account-operation@0.4.0
  - @domain/entity-account-receive@0.2.0
  - @domain/api-account-data@0.7.0
  - @domain/api-market-countervalues@0.5.0
  - @ledgerhq/coin-filecoin@3.1.0
  - @ledgerhq/coin-solana@3.2.0
  - @ledgerhq/coin-tron@10.6.0
  - @ledgerhq/ledger-cal-service@1.20.0
  - @ledgerhq/coin-polkadot@9.5.0
  - @ledgerhq/live-signer-aleo@0.20.0
  - @domain/api-market-chart@0.2.0
  - @ledgerhq/live-signer-hyperliquid@1.4.0
  - @domain/entity-client-identity@0.7.0
  - @ledgerhq/coin-near@1.9.0
  - @ledgerhq/coin-cardano@3.2.0
  - @domain/api-aggregated-assets@0.8.0
  - @ledgerhq/coin-ton@0.45.0
  - @ledgerhq/coin-multiversx@1.8.0
  - @ledgerhq/hw-app-exchange@0.33.0
  - @ledgerhq/hw-app-multiversx@6.35.0
  - @ledgerhq/coin-celo@4.3.0
  - @features/platform-feature-flags@0.13.2
  - @features/platform-feature-flags-firebase@0.1.7
  - @domain/api-currency-token@0.9.1
  - @domain/entity-currency@0.5.2
  - @domain/entity-currency-token@0.6.1
  - @domain/entity-market-countervalues@0.6.1
  - @features/platform-account-analytics@0.2.0
  - @features/platform-market-countervalues@0.6.1
  - @ledgerhq/asset-aggregation@0.20.1
  - @ledgerhq/coin-zcash@1.3.1
  - @ledgerhq/coin-aptos@4.8.1
  - @ledgerhq/coin-casper@3.9.1
  - @ledgerhq/coin-cosmos@4.0.1
  - @ledgerhq/coin-hedera@3.5.1
  - @ledgerhq/coin-icon@0.34.1
  - @ledgerhq/coin-kaspa@2.9.1
  - @ledgerhq/coin-mina@1.27.1
  - @ledgerhq/coin-stacks@0.38.1
  - @ledgerhq/coin-sui@2.4.1
  - @ledgerhq/coin-vechain@4.7.1
  - @ledgerhq/live-signer-evm@0.24.8
  - @ledgerhq/live-signer-icp@0.1.16
  - @ledgerhq/live-signer-solana@0.23.3
  - @ledgerhq/live-signer-tron@0.2.8
  - @ledgerhq/live-signer-canton@0.9.30
  - @ledgerhq/live-signer-concordium@0.9.9
  - @domain/entity-account-name@0.5.1
  - @ledgerhq/device-core@0.11.26
  - @ledgerhq/hw-app-eth@7.14.1
  - @ledgerhq/live-signer-celo@1.2.17
  - @ledgerhq/live-signer-cosmos@0.6.8
  - @ledgerhq/live-signer-polkadot@0.1.8
  - @ledgerhq/live-signer-zcash@0.13.0
  - @ledgerhq/hw-app-sui@1.13.0
  - @domain/api-swap-quotes@0.4.1
  - @features/platform-aggregated-assets@0.7.3
  - @ledgerhq/speculos-transport@0.13.2

<!-- changelog-pruned: older entries were removed to keep this file small. Full history is in `git log -p CHANGELOG.md` and in the GitHub release for each version. -->
