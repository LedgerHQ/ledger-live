# @features/flow-account-add

## 0.2.0

### Minor Changes

- [#26415](https://github.com/LedgerHQ/ledger-live/pull/26415) [`ed26faf`](https://github.com/LedgerHQ/ledger-live/commit/ed26faf1b510a9299341aa056bc34c9ab5331ae3) Thanks [@claudiiafg](https://github.com/claudiiafg)! - Add account: explain server, network, unsupported derivation and unsupported asset scan errors, and hide the empty found count before the first account

- [#26448](https://github.com/LedgerHQ/ledger-live/pull/26448) [`3f854c3`](https://github.com/LedgerHQ/ledger-live/commit/3f854c33fa16d4b83ecef0b791681cd78f19c3a5) Thanks [@claudiiafg](https://github.com/claudiiafg)! - Track the new Add Account scan and send addAccountFlow on the new and legacy Add Account events

- [#26507](https://github.com/LedgerHQ/ledger-live/pull/26507) [`3853891`](https://github.com/LedgerHQ/ledger-live/commit/385389148aec86852d57508f90d033576e28ba91) Thanks [@claudiiafg](https://github.com/claudiiafg)! - Let the app take over the already empty dead end of the Add Account flow with onAlreadyEmpty

- [#26038](https://github.com/LedgerHQ/ledger-live/pull/26038) [`f639452`](https://github.com/LedgerHQ/ledger-live/commit/f6394520ee9ad5dee8f6b4ef96df92c9212488c0) Thanks [@claudiiafg](https://github.com/claudiiafg)! - Add the shared Add Account flow

### Patch Changes

- Updated dependencies [[`7dcd26f`](https://github.com/LedgerHQ/ledger-live/commit/7dcd26f7b654e0ad18ccf7df87b88c684912a665), [`3c61d1a`](https://github.com/LedgerHQ/ledger-live/commit/3c61d1adf2ede13e3436bd607097b7f1298513fc), [`4932eea`](https://github.com/LedgerHQ/ledger-live/commit/4932eea7b4023658f9fe5e800d75de83f3f36afd), [`9f76e5e`](https://github.com/LedgerHQ/ledger-live/commit/9f76e5e08348038ee26c1331b482b94b0b5eee52), [`17970c8`](https://github.com/LedgerHQ/ledger-live/commit/17970c89f5ee3b0a743c302d1ed29d7bf17dfe79), [`d0011f7`](https://github.com/LedgerHQ/ledger-live/commit/d0011f71ea1a610e04c4b9054919dc451fc21801), [`99a3f51`](https://github.com/LedgerHQ/ledger-live/commit/99a3f51373b7d08ce74909238ab8ad72bd48a8ec), [`0e28d3e`](https://github.com/LedgerHQ/ledger-live/commit/0e28d3e849e077a12d42f6ca7dcf1f8a944b2c1f)]:
  - @features/platform-account-discovery@0.4.0
  - @domain/entity-account@0.7.0
  - @features/platform-device-intent@5.7.0
  - @domain/entity-currency-crypto@0.23.0
  - @domain/entity-derivation-mode@0.1.0
  - @domain/entity-account-existence@0.2.0
  - @domain/entity-account-descriptor@0.10.0
  - @domain/api-account-data@0.9.0
  - @domain/entity-account-context@0.2.2
  - @features/platform-device-intent-session@0.2.1
  - @features/platform-intent-scan-accounts@0.3.1
  - @features/platform-intent-complete-accounts@0.2.1

## 0.2.0-next.0

### Minor Changes

- [#26415](https://github.com/LedgerHQ/ledger-live/pull/26415) [`ed26faf`](https://github.com/LedgerHQ/ledger-live/commit/ed26faf1b510a9299341aa056bc34c9ab5331ae3) Thanks [@claudiiafg](https://github.com/claudiiafg)! - Add account: explain server, network, unsupported derivation and unsupported asset scan errors, and hide the empty found count before the first account

- [#26448](https://github.com/LedgerHQ/ledger-live/pull/26448) [`3f854c3`](https://github.com/LedgerHQ/ledger-live/commit/3f854c33fa16d4b83ecef0b791681cd78f19c3a5) Thanks [@claudiiafg](https://github.com/claudiiafg)! - Track the new Add Account scan and send addAccountFlow on the new and legacy Add Account events

- [#26507](https://github.com/LedgerHQ/ledger-live/pull/26507) [`3853891`](https://github.com/LedgerHQ/ledger-live/commit/385389148aec86852d57508f90d033576e28ba91) Thanks [@claudiiafg](https://github.com/claudiiafg)! - Let the app take over the already empty dead end of the Add Account flow with onAlreadyEmpty

- [#26038](https://github.com/LedgerHQ/ledger-live/pull/26038) [`f639452`](https://github.com/LedgerHQ/ledger-live/commit/f6394520ee9ad5dee8f6b4ef96df92c9212488c0) Thanks [@claudiiafg](https://github.com/claudiiafg)! - Add the shared Add Account flow

### Patch Changes

- Updated dependencies [[`7dcd26f`](https://github.com/LedgerHQ/ledger-live/commit/7dcd26f7b654e0ad18ccf7df87b88c684912a665), [`3c61d1a`](https://github.com/LedgerHQ/ledger-live/commit/3c61d1adf2ede13e3436bd607097b7f1298513fc), [`4932eea`](https://github.com/LedgerHQ/ledger-live/commit/4932eea7b4023658f9fe5e800d75de83f3f36afd), [`9f76e5e`](https://github.com/LedgerHQ/ledger-live/commit/9f76e5e08348038ee26c1331b482b94b0b5eee52), [`17970c8`](https://github.com/LedgerHQ/ledger-live/commit/17970c89f5ee3b0a743c302d1ed29d7bf17dfe79), [`d0011f7`](https://github.com/LedgerHQ/ledger-live/commit/d0011f71ea1a610e04c4b9054919dc451fc21801), [`99a3f51`](https://github.com/LedgerHQ/ledger-live/commit/99a3f51373b7d08ce74909238ab8ad72bd48a8ec), [`0e28d3e`](https://github.com/LedgerHQ/ledger-live/commit/0e28d3e849e077a12d42f6ca7dcf1f8a944b2c1f)]:
  - @features/platform-account-discovery@0.4.0-next.0
  - @domain/entity-account@0.7.0-next.0
  - @features/platform-device-intent@5.7.0-next.0
  - @domain/entity-currency-crypto@0.23.0-next.0
  - @domain/entity-derivation-mode@0.1.0-next.0
  - @domain/entity-account-existence@0.2.0-next.0
  - @domain/entity-account-descriptor@0.10.0-next.0
  - @domain/api-account-data@0.9.0-next.0
  - @domain/entity-account-context@0.2.2-next.0
  - @features/platform-device-intent-session@0.2.1-next.0
  - @features/platform-intent-scan-accounts@0.3.1-next.0
  - @features/platform-intent-complete-accounts@0.2.1-next.0
