# @features/flow-stake-position

## 0.4.0-next.0

### Minor Changes

- [#26543](https://github.com/LedgerHQ/ledger-live/pull/26543) [`782a969`](https://github.com/LedgerHQ/ledger-live/commit/782a96943d32df129bc69059a7fc9509bd771a4e) Thanks [@alexstapenka-ledger](https://github.com/alexstapenka-ledger)! - Match the stake position dialog to the design (header height, spacing) and open the confirmation of a deactivation or a withdrawal from the row menu of a Solana delegation, instead of the legacy modals; the exit button of the details no longer waits for the account sync, it shows a loader while an exit is pending

## 0.3.0

### Minor Changes

- [#26257](https://github.com/LedgerHQ/ledger-live/pull/26257) [`f5cdd28`](https://github.com/LedgerHQ/ledger-live/commit/f5cdd282911445f57c22f5df37dbf05e47608c88) Thanks [@alexstapenka-ledger](https://github.com/alexstapenka-ledger)! - Open a SOL stake position straight on the confirmation of its withdrawal when Earn asks for it from the withdraw icon of a deactivated row

- [#26256](https://github.com/LedgerHQ/ledger-live/pull/26256) [`86babe9`](https://github.com/LedgerHQ/ledger-live/commit/86babe90a661bfe4bdeb0856ec2424ce8011ef76) Thanks [@alexstapenka-ledger](https://github.com/alexstapenka-ledger)! - Open a SOL stake position straight on the confirmation of its withdrawal when Earn asks for it from the withdraw icon of a deactivated row

### Patch Changes

- Updated dependencies [[`20679c3`](https://github.com/LedgerHQ/ledger-live/commit/20679c39a7ac89d9d37d73071bee701638d7ec74)]:
  - @shared/ui-queued-bottom-sheet@0.10.0
  - @shared/ui-info-state@0.10.1
  - @domain/entity-earn-position@0.2.1
  - @domain/api-earn-positions@0.2.1

## 0.3.0-next.0

### Minor Changes

- [#26257](https://github.com/LedgerHQ/ledger-live/pull/26257) [`f5cdd28`](https://github.com/LedgerHQ/ledger-live/commit/f5cdd282911445f57c22f5df37dbf05e47608c88) Thanks [@alexstapenka-ledger](https://github.com/alexstapenka-ledger)! - Open a SOL stake position straight on the confirmation of its withdrawal when Earn asks for it from the withdraw icon of a deactivated row

- [#26256](https://github.com/LedgerHQ/ledger-live/pull/26256) [`86babe9`](https://github.com/LedgerHQ/ledger-live/commit/86babe90a661bfe4bdeb0856ec2424ce8011ef76) Thanks [@alexstapenka-ledger](https://github.com/alexstapenka-ledger)! - Open a SOL stake position straight on the confirmation of its withdrawal when Earn asks for it from the withdraw icon of a deactivated row

### Patch Changes

- Updated dependencies [[`20679c3`](https://github.com/LedgerHQ/ledger-live/commit/20679c39a7ac89d9d37d73071bee701638d7ec74)]:
  - @shared/ui-queued-bottom-sheet@0.10.0-next.0
  - @shared/ui-info-state@0.10.1-next.0
  - @domain/entity-earn-position@0.2.1-next.0
  - @domain/api-earn-positions@0.2.1-next.0

## 0.2.0

### Minor Changes

- [#24999](https://github.com/LedgerHQ/ledger-live/pull/24999) [`acf3c7e`](https://github.com/LedgerHQ/ledger-live/commit/acf3c7e2e5bfa2fd9474df8a0d68a3fb2bd5f8cd) Thanks [@alexstapenka-ledger](https://github.com/alexstapenka-ledger)! - Add the stake position flow, the ptxEarnSolStaking feature flag and the useAreBottomSheetsLocked hook

- [#26029](https://github.com/LedgerHQ/ledger-live/pull/26029) [`bd5af8f`](https://github.com/LedgerHQ/ledger-live/commit/bd5af8f35efeeece13fca0699ae29c7839910ae4) Thanks [@ysitbon](https://github.com/ysitbon)! - Export the public API of the stake position package straight from each entry, without the sibling `exports.ts` barrel

### Patch Changes

- Updated dependencies [[`25df6b6`](https://github.com/LedgerHQ/ledger-live/commit/25df6b66fd9c90f3c517f1f8189065987592aa45), [`9a56695`](https://github.com/LedgerHQ/ledger-live/commit/9a56695a39b505b710ac081dbe33b14807e33f72), [`acf3c7e`](https://github.com/LedgerHQ/ledger-live/commit/acf3c7e2e5bfa2fd9474df8a0d68a3fb2bd5f8cd), [`cf65630`](https://github.com/LedgerHQ/ledger-live/commit/cf65630b99b102028ac216cc29e49587e32bc967)]:
  - @domain/entity-earn-position@0.2.0
  - @domain/api-earn-positions@0.2.0
  - @shared/ui-info-state@0.10.0
  - @shared/ui-queued-bottom-sheet@0.9.0

## 0.2.0-next.0

### Minor Changes

- [#24999](https://github.com/LedgerHQ/ledger-live/pull/24999) [`acf3c7e`](https://github.com/LedgerHQ/ledger-live/commit/acf3c7e2e5bfa2fd9474df8a0d68a3fb2bd5f8cd) Thanks [@alexstapenka-ledger](https://github.com/alexstapenka-ledger)! - Add the stake position flow, the ptxEarnSolStaking feature flag and the useAreBottomSheetsLocked hook

- [#26029](https://github.com/LedgerHQ/ledger-live/pull/26029) [`bd5af8f`](https://github.com/LedgerHQ/ledger-live/commit/bd5af8f35efeeece13fca0699ae29c7839910ae4) Thanks [@ysitbon](https://github.com/ysitbon)! - Export the public API of the stake position package straight from each entry, without the sibling `exports.ts` barrel

### Patch Changes

- Updated dependencies [[`25df6b6`](https://github.com/LedgerHQ/ledger-live/commit/25df6b66fd9c90f3c517f1f8189065987592aa45), [`9a56695`](https://github.com/LedgerHQ/ledger-live/commit/9a56695a39b505b710ac081dbe33b14807e33f72), [`acf3c7e`](https://github.com/LedgerHQ/ledger-live/commit/acf3c7e2e5bfa2fd9474df8a0d68a3fb2bd5f8cd), [`cf65630`](https://github.com/LedgerHQ/ledger-live/commit/cf65630b99b102028ac216cc29e49587e32bc967)]:
  - @domain/entity-earn-position@0.2.0-next.0
  - @domain/api-earn-positions@0.2.0-next.0
  - @shared/ui-info-state@0.10.0-next.0
  - @shared/ui-queued-bottom-sheet@0.9.0-next.0
