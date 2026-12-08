# @ledgerhq/coin-tester

## 0.22.0

### Minor Changes

- [#25293](https://github.com/LedgerHQ/ledger-live/pull/25293) [`a8fa5ed`](https://github.com/LedgerHQ/ledger-live/commit/a8fa5ed0c6cc91f08c0b2f3cb7638de82ed66c3e) Thanks [@koda-apps](https://github.com/apps/koda-apps)! - Accept the preparing status of a coin-sandbox instance (images being pulled or built) and keep waiting for it.

- [#25305](https://github.com/LedgerHQ/ledger-live/pull/25305) [`6f99261`](https://github.com/LedgerHQ/ledger-live/commit/6f992617634a052d86bb1ff059779009cc5c4da6) Thanks [@koda-apps](https://github.com/apps/koda-apps)! - accept the `stopping` status of a coin-sandbox instance and fail startSandbox with "is being stopped" instead of an unexpected answer

- [#25302](https://github.com/LedgerHQ/ledger-live/pull/25302) [`fad072f`](https://github.com/LedgerHQ/ledger-live/commit/fad072fe09bf0f17548890472f1f123749d71351) Thanks [@renovate-operator-ledger](https://github.com/apps/renovate-operator-ledger)! - chore(deps): update dependency @types/node to v24.12.4

  - Updated `@types/node` to `24.12.4`

## 0.22.0-next.0

### Minor Changes

- [#25293](https://github.com/LedgerHQ/ledger-live/pull/25293) [`a8fa5ed`](https://github.com/LedgerHQ/ledger-live/commit/a8fa5ed0c6cc91f08c0b2f3cb7638de82ed66c3e) Thanks [@koda-apps](https://github.com/apps/koda-apps)! - Accept the preparing status of a coin-sandbox instance (images being pulled or built) and keep waiting for it.

- [#25305](https://github.com/LedgerHQ/ledger-live/pull/25305) [`6f99261`](https://github.com/LedgerHQ/ledger-live/commit/6f992617634a052d86bb1ff059779009cc5c4da6) Thanks [@koda-apps](https://github.com/apps/koda-apps)! - accept the `stopping` status of a coin-sandbox instance and fail startSandbox with "is being stopped" instead of an unexpected answer

- [#25302](https://github.com/LedgerHQ/ledger-live/pull/25302) [`fad072f`](https://github.com/LedgerHQ/ledger-live/commit/fad072fe09bf0f17548890472f1f123749d71351) Thanks [@renovate-operator-ledger](https://github.com/apps/renovate-operator-ledger)! - chore(deps): update dependency @types/node to v24.12.4

  - Updated `@types/node` to `24.12.4`

## 0.21.0

### Minor Changes

- [#23659](https://github.com/LedgerHQ/ledger-live/pull/23659) [`2a56df0`](https://github.com/LedgerHQ/ledger-live/commit/2a56df0d21a515958dbf18e652fe1ed0e594736e) Thanks [@qperrot](https://github.com/qperrot)! - Run the Bitcoin deterministic tester on coin-sandbox: the regtest node and Atlas are started through its `up` and funded by its airdrop, instead of the tester's own docker-compose, which is removed with the `docker-compose` dependency

  The coin-tester awaits a transaction's `expect` when it returns a promise, so the next transaction and the last sync wait for it, and its failed assertions fail the scenario

## 0.21.0-next.0

### Minor Changes

- [#23659](https://github.com/LedgerHQ/ledger-live/pull/23659) [`2a56df0`](https://github.com/LedgerHQ/ledger-live/commit/2a56df0d21a515958dbf18e652fe1ed0e594736e) Thanks [@qperrot](https://github.com/qperrot)! - Run the Bitcoin deterministic tester on coin-sandbox: the regtest node and Atlas are started through its `up` and funded by its airdrop, instead of the tester's own docker-compose, which is removed with the `docker-compose` dependency

  The coin-tester awaits a transaction's `expect` when it returns a promise, so the next transaction and the last sync wait for it, and its failed assertions fail the scenario

## 0.20.0

### Minor Changes

- [#16215](https://github.com/LedgerHQ/ledger-live/pull/16215) [`253bdcf`](https://github.com/LedgerHQ/ledger-live/commit/253bdcf3cc90cfd00a6d75da773cd5e53c96def9) Thanks [@iqbalibrahim-ledger](https://github.com/iqbalibrahim-ledger)! - chore: migrate to oxlint/oxfmt on coin-tester modules

## 0.20.0-next.0

### Minor Changes

- [#16215](https://github.com/LedgerHQ/ledger-live/pull/16215) [`253bdcf`](https://github.com/LedgerHQ/ledger-live/commit/253bdcf3cc90cfd00a6d75da773cd5e53c96def9) Thanks [@iqbalibrahim-ledger](https://github.com/iqbalibrahim-ledger)! - chore: migrate to oxlint/oxfmt on coin-tester modules

## 0.19.0

### Minor Changes

- [#14154](https://github.com/LedgerHQ/ledger-live/pull/14154) [`0431655`](https://github.com/LedgerHQ/ledger-live/commit/043165591a3bd650b43a220b23bd952ff82d56a0) Thanks [@jnicoulaud-ledger](https://github.com/jnicoulaud-ledger)! - fix(BACK-10510): fix wrong amounts on ERC-20 transfer operations

- [#15610](https://github.com/LedgerHQ/ledger-live/pull/15610) [`d1b1f81`](https://github.com/LedgerHQ/ledger-live/commit/d1b1f816452e2195af8ad9032689ea500cad87ba) Thanks [@francois-guerin-ledger](https://github.com/francois-guerin-ledger)! - chore(coin-tester-bitcoin): ensure no remote HTTP calls are possible

## 0.19.0-next.0

### Minor Changes

- [#14154](https://github.com/LedgerHQ/ledger-live/pull/14154) [`0431655`](https://github.com/LedgerHQ/ledger-live/commit/043165591a3bd650b43a220b23bd952ff82d56a0) Thanks [@jnicoulaud-ledger](https://github.com/jnicoulaud-ledger)! - fix(BACK-10510): fix wrong amounts on ERC-20 transfer operations

- [#15610](https://github.com/LedgerHQ/ledger-live/pull/15610) [`d1b1f81`](https://github.com/LedgerHQ/ledger-live/commit/d1b1f816452e2195af8ad9032689ea500cad87ba) Thanks [@francois-guerin-ledger](https://github.com/francois-guerin-ledger)! - chore(coin-tester-bitcoin): ensure no remote HTTP calls are possible

## 0.18.0

### Minor Changes

- [#14913](https://github.com/LedgerHQ/ledger-live/pull/14913) [`dceb492`](https://github.com/LedgerHQ/ledger-live/commit/dceb4921a811ffc3cba96ff532ffcb5d1205431f) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Update TypeScript to latest 5.8.x

## 0.18.0-next.0

### Minor Changes

- [#14913](https://github.com/LedgerHQ/ledger-live/pull/14913) [`dceb492`](https://github.com/LedgerHQ/ledger-live/commit/dceb4921a811ffc3cba96ff532ffcb5d1205431f) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Update TypeScript to latest 5.8.x

## 0.17.0

### Minor Changes

- [#13874](https://github.com/LedgerHQ/ledger-live/pull/13874) [`f1e28ae`](https://github.com/LedgerHQ/ledger-live/commit/f1e28ae77c9d8b065b941240c884db1ba2b5ac3b) Thanks [@francois-guerin-ledger](https://github.com/francois-guerin-ledger)! - test(coin-tester-bitcoin): add local signer

## 0.17.0-next.0

### Minor Changes

- [#13874](https://github.com/LedgerHQ/ledger-live/pull/13874) [`f1e28ae`](https://github.com/LedgerHQ/ledger-live/commit/f1e28ae77c9d8b065b941240c884db1ba2b5ac3b) Thanks [@francois-guerin-ledger](https://github.com/francois-guerin-ledger)! - test(coin-tester-bitcoin): add local signer

## 0.16.1

### Patch Changes

- Updated dependencies []:
  - @ledgerhq/live-dmk-speculos@0.5.1

## 0.16.1-next.0

### Patch Changes

- Updated dependencies []:
  - @ledgerhq/live-dmk-speculos@0.5.1-next.0

## 0.16.0

### Minor Changes

- [#13396](https://github.com/LedgerHQ/ledger-live/pull/13396) [`b9a3e43`](https://github.com/LedgerHQ/ledger-live/commit/b9a3e431be33943ab4feb4294d6a7f27b966e61b) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Update Jest to v30

### Patch Changes

- Updated dependencies [[`b9a3e43`](https://github.com/LedgerHQ/ledger-live/commit/b9a3e431be33943ab4feb4294d6a7f27b966e61b)]:
  - @ledgerhq/types-devices@6.28.0
  - @ledgerhq/live-dmk-speculos@0.5.0

## 0.16.0-next.0

### Minor Changes

- [#13396](https://github.com/LedgerHQ/ledger-live/pull/13396) [`b9a3e43`](https://github.com/LedgerHQ/ledger-live/commit/b9a3e431be33943ab4feb4294d6a7f27b966e61b) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Update Jest to v30

### Patch Changes

- Updated dependencies [[`b9a3e43`](https://github.com/LedgerHQ/ledger-live/commit/b9a3e431be33943ab4feb4294d6a7f27b966e61b)]:
  - @ledgerhq/types-devices@6.28.0-next.0
  - @ledgerhq/live-dmk-speculos@0.5.0-next.0

## 0.15.0

### Minor Changes

- [#13381](https://github.com/LedgerHQ/ledger-live/pull/13381) [`b394f1d`](https://github.com/LedgerHQ/ledger-live/commit/b394f1ddca998a384d5e8032899d7f9a356cc4cc) Thanks [@jiyuzhuang](https://github.com/jiyuzhuang)! - Bump speculos version to remove duplications

### Patch Changes

- Updated dependencies [[`b394f1d`](https://github.com/LedgerHQ/ledger-live/commit/b394f1ddca998a384d5e8032899d7f9a356cc4cc)]:
  - @ledgerhq/live-dmk-speculos@0.4.0

## 0.15.0-next.0

### Minor Changes

- [#13381](https://github.com/LedgerHQ/ledger-live/pull/13381) [`b394f1d`](https://github.com/LedgerHQ/ledger-live/commit/b394f1ddca998a384d5e8032899d7f9a356cc4cc) Thanks [@jiyuzhuang](https://github.com/jiyuzhuang)! - Bump speculos version to remove duplications

### Patch Changes

- Updated dependencies [[`b394f1d`](https://github.com/LedgerHQ/ledger-live/commit/b394f1ddca998a384d5e8032899d7f9a356cc4cc)]:
  - @ledgerhq/live-dmk-speculos@0.4.0-next.0

## 0.14.0

### Minor Changes

- [#13155](https://github.com/LedgerHQ/ledger-live/pull/13155) [`aadb3d5`](https://github.com/LedgerHQ/ledger-live/commit/aadb3d57f5719cc2cc397975eafec8094b160afe) Thanks [@gre-ledger](https://github.com/gre-ledger)! - rxjs@7.8.2 everywhere

- [#13126](https://github.com/LedgerHQ/ledger-live/pull/13126) [`ac82441`](https://github.com/LedgerHQ/ledger-live/commit/ac824414e167adc3b7fedaa397832e5b41d5f5c7) Thanks [@aussedatlo](https://github.com/aussedatlo)! - update speculos controller version

### Patch Changes

- Updated dependencies [[`adbabc7`](https://github.com/LedgerHQ/ledger-live/commit/adbabc7d3b7ed8915503120a027d19304adc1fc8), [`aadb3d5`](https://github.com/LedgerHQ/ledger-live/commit/aadb3d57f5719cc2cc397975eafec8094b160afe)]:
  - @ledgerhq/live-dmk-speculos@0.3.0

## 0.14.0-next.0

### Minor Changes

- [#13155](https://github.com/LedgerHQ/ledger-live/pull/13155) [`aadb3d5`](https://github.com/LedgerHQ/ledger-live/commit/aadb3d57f5719cc2cc397975eafec8094b160afe) Thanks [@gre-ledger](https://github.com/gre-ledger)! - rxjs@7.8.2 everywhere

- [#13126](https://github.com/LedgerHQ/ledger-live/pull/13126) [`ac82441`](https://github.com/LedgerHQ/ledger-live/commit/ac824414e167adc3b7fedaa397832e5b41d5f5c7) Thanks [@aussedatlo](https://github.com/aussedatlo)! - update speculos controller version

### Patch Changes

- Updated dependencies [[`adbabc7`](https://github.com/LedgerHQ/ledger-live/commit/adbabc7d3b7ed8915503120a027d19304adc1fc8), [`aadb3d5`](https://github.com/LedgerHQ/ledger-live/commit/aadb3d57f5719cc2cc397975eafec8094b160afe)]:
  - @ledgerhq/live-dmk-speculos@0.3.0-next.0

## 0.13.1

### Patch Changes

- Updated dependencies []:
  - @ledgerhq/live-dmk-speculos@0.2.1

## 0.13.1-hotfix.0

### Patch Changes

- Updated dependencies []:
  - @ledgerhq/live-dmk-speculos@0.2.1-hotfix.0

<!-- changelog-pruned: older entries were removed to keep this file small. Full history is in `git log -p CHANGELOG.md` and in the GitHub release for each version. -->
