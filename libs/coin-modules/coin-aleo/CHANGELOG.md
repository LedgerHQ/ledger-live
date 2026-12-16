# @ledgerhq/coin-aleo

## 2.14.0

### Minor Changes

- [#26332](https://github.com/LedgerHQ/ledger-live/pull/26332) [`cc6ecf7`](https://github.com/LedgerHQ/ledger-live/commit/cc6ecf7b6c21e6fa52d7aee4d1cb3a1b0119ea75) Thanks [@mateuszpalosz-ext](https://github.com/mateuszpalosz-ext)! - Compute the max spendable of an Aleo token account from the token balance, not the native one

- [#26324](https://github.com/LedgerHQ/ledger-live/pull/26324) [`8e52893`](https://github.com/LedgerHQ/ledger-live/commit/8e528939906e058d0746ca490af6dbd6448a01b1) Thanks [@mdomanski-ext-ledger](https://github.com/mdomanski-ext-ledger)! - Make Aleo operation history sum to the balance: list staking operations whatever `enableStaking` says, book a split's burn as FEES, list both legs of a self-send

- [#25188](https://github.com/LedgerHQ/ledger-live/pull/25188) [`a032af1`](https://github.com/LedgerHQ/ledger-live/commit/a032af1e7effcb2b47d4087f63bfcedca62362aa) Thanks [@koda-apps](https://github.com/apps/koda-apps)! - Report the native fee asset on operations and block transactions

- [#26248](https://github.com/LedgerHQ/ledger-live/pull/26248) [`0a97c21`](https://github.com/LedgerHQ/ledger-live/commit/0a97c217a51e83f33be3a37fdb02a618e1faed61) Thanks [@mdomanski-ext-ledger](https://github.com/mdomanski-ext-ledger)! - Derive Aleo fee sponsorship on the device review from estimated fees instead of coin config

- [#26401](https://github.com/LedgerHQ/ledger-live/pull/26401) [`af56903`](https://github.com/LedgerHQ/ledger-live/commit/af569036e6e30cea13ba4df8833662573539b9fe) Thanks [@mateuszpalosz-ext](https://github.com/mateuszpalosz-ext)! - Clear the pending operation of a rejected Aleo transaction once it is listed under its confirmed id

### Patch Changes

- Updated dependencies [[`5022ec0`](https://github.com/LedgerHQ/ledger-live/commit/5022ec080c21b9c27dab469c29de5c8cdd817931)]:
  - @ledgerhq/ledger-wallet-framework@4.1.0

## 2.14.0-next.0

### Minor Changes

- [#26332](https://github.com/LedgerHQ/ledger-live/pull/26332) [`cc6ecf7`](https://github.com/LedgerHQ/ledger-live/commit/cc6ecf7b6c21e6fa52d7aee4d1cb3a1b0119ea75) Thanks [@mateuszpalosz-ext](https://github.com/mateuszpalosz-ext)! - Compute the max spendable of an Aleo token account from the token balance, not the native one

- [#26324](https://github.com/LedgerHQ/ledger-live/pull/26324) [`8e52893`](https://github.com/LedgerHQ/ledger-live/commit/8e528939906e058d0746ca490af6dbd6448a01b1) Thanks [@mdomanski-ext-ledger](https://github.com/mdomanski-ext-ledger)! - Make Aleo operation history sum to the balance: list staking operations whatever `enableStaking` says, book a split's burn as FEES, list both legs of a self-send

- [#25188](https://github.com/LedgerHQ/ledger-live/pull/25188) [`a032af1`](https://github.com/LedgerHQ/ledger-live/commit/a032af1e7effcb2b47d4087f63bfcedca62362aa) Thanks [@koda-apps](https://github.com/apps/koda-apps)! - Report the native fee asset on operations and block transactions

- [#26248](https://github.com/LedgerHQ/ledger-live/pull/26248) [`0a97c21`](https://github.com/LedgerHQ/ledger-live/commit/0a97c217a51e83f33be3a37fdb02a618e1faed61) Thanks [@mdomanski-ext-ledger](https://github.com/mdomanski-ext-ledger)! - Derive Aleo fee sponsorship on the device review from estimated fees instead of coin config

- [#26401](https://github.com/LedgerHQ/ledger-live/pull/26401) [`af56903`](https://github.com/LedgerHQ/ledger-live/commit/af569036e6e30cea13ba4df8833662573539b9fe) Thanks [@mateuszpalosz-ext](https://github.com/mateuszpalosz-ext)! - Clear the pending operation of a rejected Aleo transaction once it is listed under its confirmed id

### Patch Changes

- Updated dependencies [[`5022ec0`](https://github.com/LedgerHQ/ledger-live/commit/5022ec080c21b9c27dab469c29de5c8cdd817931)]:
  - @ledgerhq/ledger-wallet-framework@4.1.0-next.0

## 2.13.0

### Minor Changes

- [#25997](https://github.com/LedgerHQ/ledger-live/pull/25997) [`9be6819`](https://github.com/LedgerHQ/ledger-live/commit/9be6819a8f3d8fa0ec12070715a933050a002665) Thanks [@mateuszpalosz-ext](https://github.com/mateuszpalosz-ext)! - Sync the Aleo private balance in a bottom sheet after the private balance pick in the new send flow, and warn when the records exceed what one transaction can use. The record limit check is shared between desktop and mobile

### Patch Changes

- Updated dependencies [[`f1b932e`](https://github.com/LedgerHQ/ledger-live/commit/f1b932e384ba25b89d38cffd0ce892f471cd9598), [`c7e2a80`](https://github.com/LedgerHQ/ledger-live/commit/c7e2a802baa52ec9c1690feb93e5509cb558d5bd), [`5582f6c`](https://github.com/LedgerHQ/ledger-live/commit/5582f6c15e08b77b539eef0ac6ed065fadfa5f9c), [`1a83531`](https://github.com/LedgerHQ/ledger-live/commit/1a835316792bd5b68bed6fddd4ac2f933ff56bdb), [`472ef37`](https://github.com/LedgerHQ/ledger-live/commit/472ef3774e950329b7c7b240ccb5406af5add0a9), [`1455846`](https://github.com/LedgerHQ/ledger-live/commit/1455846d5ab1c28e8d6c03cc2ee22717c25e957f), [`ce46fe6`](https://github.com/LedgerHQ/ledger-live/commit/ce46fe6a6e9bd34cc3a0640963c25cd2cd2dfc93), [`688af58`](https://github.com/LedgerHQ/ledger-live/commit/688af589ee2bbef39b3e5bb1181480d2ceccbf48)]:
  - @ledgerhq/ledger-wallet-framework@4.0.0
  - @ledgerhq/types-live@7.0.0

## 2.13.0-next.0

### Minor Changes

- [#25997](https://github.com/LedgerHQ/ledger-live/pull/25997) [`9be6819`](https://github.com/LedgerHQ/ledger-live/commit/9be6819a8f3d8fa0ec12070715a933050a002665) Thanks [@mateuszpalosz-ext](https://github.com/mateuszpalosz-ext)! - Sync the Aleo private balance in a bottom sheet after the private balance pick in the new send flow, and warn when the records exceed what one transaction can use. The record limit check is shared between desktop and mobile

### Patch Changes

- Updated dependencies [[`f1b932e`](https://github.com/LedgerHQ/ledger-live/commit/f1b932e384ba25b89d38cffd0ce892f471cd9598), [`c7e2a80`](https://github.com/LedgerHQ/ledger-live/commit/c7e2a802baa52ec9c1690feb93e5509cb558d5bd), [`5582f6c`](https://github.com/LedgerHQ/ledger-live/commit/5582f6c15e08b77b539eef0ac6ed065fadfa5f9c), [`1a83531`](https://github.com/LedgerHQ/ledger-live/commit/1a835316792bd5b68bed6fddd4ac2f933ff56bdb), [`472ef37`](https://github.com/LedgerHQ/ledger-live/commit/472ef3774e950329b7c7b240ccb5406af5add0a9), [`1455846`](https://github.com/LedgerHQ/ledger-live/commit/1455846d5ab1c28e8d6c03cc2ee22717c25e957f), [`ce46fe6`](https://github.com/LedgerHQ/ledger-live/commit/ce46fe6a6e9bd34cc3a0640963c25cd2cd2dfc93), [`688af58`](https://github.com/LedgerHQ/ledger-live/commit/688af589ee2bbef39b3e5bb1181480d2ceccbf48)]:
  - @ledgerhq/ledger-wallet-framework@4.0.0-next.0
  - @ledgerhq/types-live@7.0.0-next.0

## 2.12.0

### Minor Changes

- [#25377](https://github.com/LedgerHQ/ledger-live/pull/25377) [`fa1161f`](https://github.com/LedgerHQ/ledger-live/commit/fa1161f005a5409dc3d53f9bc2ec475465190a16) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Add `getAccountStatus` on the Aleo public state and the account key codec (`<address>.<viewKey>`)

- [#25471](https://github.com/LedgerHQ/ledger-live/pull/25471) [`b4e886d`](https://github.com/LedgerHQ/ledger-live/commit/b4e886db64a3c223fd67850e51dcfd685d5ef1cf) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Drop the `<address>.<viewKey>` account key: `getAccountStatus` reads the account address

### Patch Changes

- Updated dependencies [[`afe8aea`](https://github.com/LedgerHQ/ledger-live/commit/afe8aea94052e7475b17e203028ca7e02e2848e1), [`c1f5e3f`](https://github.com/LedgerHQ/ledger-live/commit/c1f5e3f808ab22c42bd0cbc1125106ff84a6e4c7), [`44c63d1`](https://github.com/LedgerHQ/ledger-live/commit/44c63d1ed48ea109d1d7328553f29cef9cd52653), [`35e9ca8`](https://github.com/LedgerHQ/ledger-live/commit/35e9ca85552282ddc37c47bc4212c81b06a2ee2c), [`866ed62`](https://github.com/LedgerHQ/ledger-live/commit/866ed62f04647abce7efeff0ebefe79c8e5bafde), [`52ba745`](https://github.com/LedgerHQ/ledger-live/commit/52ba7459509dbdaeb551bb24b8bd7965e2f0f252), [`fcd1d97`](https://github.com/LedgerHQ/ledger-live/commit/fcd1d979dcce6f25d9e4dfcf7dd6b68d79b8b03c)]:
  - @ledgerhq/ledger-wallet-framework@3.14.0
  - @ledgerhq/types-live@6.134.0

<!-- changelog-pruned: older entries were removed to keep this file small. Full history is in `git log -p CHANGELOG.md` and in the GitHub release for each version. -->
