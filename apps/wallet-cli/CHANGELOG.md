# @ledgerhq/wallet-cli

## 3.11.0

### Minor Changes

- [#26607](https://github.com/LedgerHQ/ledger-live/pull/26607) [`554a00f`](https://github.com/LedgerHQ/ledger-live/commit/554a00fe57c93921a7a4651d4512e42175d5e4ac) Thanks [@mateuszmarcinkowski-ext-afk](https://github.com/mateuszmarcinkowski-ext-afk)! - Complete the agent plugin's legal links: list both the Ledger Agent Intent and Ledger Wallet terms of use and the DevPortal disclaimer in the Legal Notice, and state the Agent Intent SDK and Ledger Wallet licenses in the License section

## 3.10.0

### Minor Changes

- [#26265](https://github.com/LedgerHQ/ledger-live/pull/26265) [`c4e3d66`](https://github.com/LedgerHQ/ledger-live/commit/c4e3d66b6f5a11fd939bf5f23a0d40def842c2d3) Thanks [@michalmisiejuk-ext-collab](https://github.com/michalmisiejuk-ext-collab)! - Bump `@ledgerhq/auth` to 0.4.0, `@ledgerhq/ledger-key-ring-protocol` to 1.3.1 and `ws` to 8.23.1; Ledger Wallet desktop gets its Keycloak token with `lwdAuth` on.

- [#26224](https://github.com/LedgerHQ/ledger-live/pull/26224) [`844bacf`](https://github.com/LedgerHQ/ledger-live/commit/844bacf9cda6ddd6ee504d214c173162dc6e4d16) Thanks [@ysitbon](https://github.com/ysitbon)! - Cloud Sync takes a CloudSyncKey and a CloudSyncAuth instead of the v1 trustchain SDK; each v1 caller maps its trustchain and SDK to them

- [#26156](https://github.com/LedgerHQ/ledger-live/pull/26156) [`5b8afa9`](https://github.com/LedgerHQ/ledger-live/commit/5b8afa9c5a47c6a475746942036bb954babe09d0) Thanks [@michalmisiejuk-ext-collab](https://github.com/michalmisiejuk-ext-collab)! - Bump ts-libs packages (`@ledgerhq/auth` 0.3.0, `@ledgerhq/devices` 8.19.1, `@ledgerhq/hw-ledger-key-ring-protocol` 1.2.0, `@ledgerhq/hw-transport` 6.37.1, `@ledgerhq/hw-transport-mocker` 6.36.1, `@ledgerhq/ledger-key-ring-protocol` 1.3.0); wallet-cli renews an expiring API token instead of logging in again.

- [#26091](https://github.com/LedgerHQ/ledger-live/pull/26091) [`26fc4af`](https://github.com/LedgerHQ/ledger-live/commit/26fc4af469776c98c300984073cb4b04ec4df2c6) Thanks [@mateuszmarcinkowski-ext-afk](https://github.com/mateuszmarcinkowski-ext-afk)! - Exit 130 on Ctrl-C at the `agent-intent cancel` confirmation and at the Key Ring password prompt, instead of 0 and 1

- [#25696](https://github.com/LedgerHQ/ledger-live/pull/25696) [`4e8aaf4`](https://github.com/LedgerHQ/ledger-live/commit/4e8aaf4a9c4e2a5cf165a1dd594ee696a4a7242f) Thanks [@alexstapenka-ledger](https://github.com/alexstapenka-ledger)! - Serve native SOL deposit estimates to the Earn live app behind ptxEarnSolStaking

- [#26097](https://github.com/LedgerHQ/ledger-live/pull/26097) [`0e28d3e`](https://github.com/LedgerHQ/ledger-live/commit/0e28d3e849e077a12d42f6ca7dcf1f8a944b2c1f) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Import derivation paths from @domain/entity-derivation-path and remove the deprecated @domain/entity-derivation

- [#25228](https://github.com/LedgerHQ/ledger-live/pull/25228) [`3c4094d`](https://github.com/LedgerHQ/ledger-live/commit/3c4094da9761ebdab9cca8a388adb0ae4e6b1765) Thanks [@mateuszmarcinkowski-ext-afk](https://github.com/mateuszmarcinkowski-ext-afk)! - Prepare the agent plugin for the Anthropic and OpenAI plugin directories: the Apache-2.0 license of wallet-cli, an icon named in both manifests, listing metadata for both directories (documentation, support, privacy and terms links, an OpenAI long description and starter prompts), and skill wording that puts the human's explicit instructions first, recommends no validator, asks before installing wallet-cli or leaving the host sandbox, and no longer hands over to the skill embedded in a newer wallet-cli or loads references through the binary. `DO_NOT_TRACK=1` turns off wallet-cli's usage analytics, which no longer send a staking product, swap currency or malformed staking amount before wallet-cli has checked it, and report a rejected earn amount only as `invalid_amount`

- [#25536](https://github.com/LedgerHQ/ledger-live/pull/25536) [`abe90f5`](https://github.com/LedgerHQ/ledger-live/commit/abe90f54380bb72740bdc5bfcafae1d8d2fd3161) Thanks [@mateuszmarcinkowski-ext-afk](https://github.com/mateuszmarcinkowski-ext-afk)! - Update `@ledgerhq/agent-intent-sdk` to 0.4.0: enrollment survives a reopened approval page, `--expires-in` above 24 days works, and agents enrolled without Ledger Sync account access are supported.

## 3.10.0-next.0

### Minor Changes

- [#26265](https://github.com/LedgerHQ/ledger-live/pull/26265) [`c4e3d66`](https://github.com/LedgerHQ/ledger-live/commit/c4e3d66b6f5a11fd939bf5f23a0d40def842c2d3) Thanks [@michalmisiejuk-ext-collab](https://github.com/michalmisiejuk-ext-collab)! - Bump `@ledgerhq/auth` to 0.4.0, `@ledgerhq/ledger-key-ring-protocol` to 1.3.1 and `ws` to 8.23.1; Ledger Wallet desktop gets its Keycloak token with `lwdAuth` on.

- [#26224](https://github.com/LedgerHQ/ledger-live/pull/26224) [`844bacf`](https://github.com/LedgerHQ/ledger-live/commit/844bacf9cda6ddd6ee504d214c173162dc6e4d16) Thanks [@ysitbon](https://github.com/ysitbon)! - Cloud Sync takes a CloudSyncKey and a CloudSyncAuth instead of the v1 trustchain SDK; each v1 caller maps its trustchain and SDK to them

- [#26156](https://github.com/LedgerHQ/ledger-live/pull/26156) [`5b8afa9`](https://github.com/LedgerHQ/ledger-live/commit/5b8afa9c5a47c6a475746942036bb954babe09d0) Thanks [@michalmisiejuk-ext-collab](https://github.com/michalmisiejuk-ext-collab)! - Bump ts-libs packages (`@ledgerhq/auth` 0.3.0, `@ledgerhq/devices` 8.19.1, `@ledgerhq/hw-ledger-key-ring-protocol` 1.2.0, `@ledgerhq/hw-transport` 6.37.1, `@ledgerhq/hw-transport-mocker` 6.36.1, `@ledgerhq/ledger-key-ring-protocol` 1.3.0); wallet-cli renews an expiring API token instead of logging in again.

- [#26091](https://github.com/LedgerHQ/ledger-live/pull/26091) [`26fc4af`](https://github.com/LedgerHQ/ledger-live/commit/26fc4af469776c98c300984073cb4b04ec4df2c6) Thanks [@mateuszmarcinkowski-ext-afk](https://github.com/mateuszmarcinkowski-ext-afk)! - Exit 130 on Ctrl-C at the `agent-intent cancel` confirmation and at the Key Ring password prompt, instead of 0 and 1

- [#25696](https://github.com/LedgerHQ/ledger-live/pull/25696) [`4e8aaf4`](https://github.com/LedgerHQ/ledger-live/commit/4e8aaf4a9c4e2a5cf165a1dd594ee696a4a7242f) Thanks [@alexstapenka-ledger](https://github.com/alexstapenka-ledger)! - Serve native SOL deposit estimates to the Earn live app behind ptxEarnSolStaking

- [#26097](https://github.com/LedgerHQ/ledger-live/pull/26097) [`0e28d3e`](https://github.com/LedgerHQ/ledger-live/commit/0e28d3e849e077a12d42f6ca7dcf1f8a944b2c1f) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Import derivation paths from @domain/entity-derivation-path and remove the deprecated @domain/entity-derivation

- [#25228](https://github.com/LedgerHQ/ledger-live/pull/25228) [`3c4094d`](https://github.com/LedgerHQ/ledger-live/commit/3c4094da9761ebdab9cca8a388adb0ae4e6b1765) Thanks [@mateuszmarcinkowski-ext-afk](https://github.com/mateuszmarcinkowski-ext-afk)! - Prepare the agent plugin for the Anthropic and OpenAI plugin directories: the Apache-2.0 license of wallet-cli, an icon named in both manifests, listing metadata for both directories (documentation, support, privacy and terms links, an OpenAI long description and starter prompts), and skill wording that puts the human's explicit instructions first, recommends no validator, asks before installing wallet-cli or leaving the host sandbox, and no longer hands over to the skill embedded in a newer wallet-cli or loads references through the binary. `DO_NOT_TRACK=1` turns off wallet-cli's usage analytics, which no longer send a staking product, swap currency or malformed staking amount before wallet-cli has checked it, and report a rejected earn amount only as `invalid_amount`

- [#25536](https://github.com/LedgerHQ/ledger-live/pull/25536) [`abe90f5`](https://github.com/LedgerHQ/ledger-live/commit/abe90f54380bb72740bdc5bfcafae1d8d2fd3161) Thanks [@mateuszmarcinkowski-ext-afk](https://github.com/mateuszmarcinkowski-ext-afk)! - Update `@ledgerhq/agent-intent-sdk` to 0.4.0: enrollment survives a reopened approval page, `--expires-in` above 24 days works, and agents enrolled without Ledger Sync account access are supported.

## 3.9.0

### Minor Changes

- [#26009](https://github.com/LedgerHQ/ledger-live/pull/26009) [`efc9f19`](https://github.com/LedgerHQ/ledger-live/commit/efc9f196110599cb42c98f798911de69157d9faa) Thanks [@thesan](https://github.com/thesan)! - Point Ledger Sync staging at the public trustchain and cloud-sync hosts, which answer outside the Ledger network

- [#25408](https://github.com/LedgerHQ/ledger-live/pull/25408) [`70848c8`](https://github.com/LedgerHQ/ledger-live/commit/70848c8490dd8499962c7ee78607242c16713e2c) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Brand the account descriptor key as AccountKey; wallet-cli rejects an empty or whitespace account key

- [#26027](https://github.com/LedgerHQ/ledger-live/pull/26027) [`ce46fe6`](https://github.com/LedgerHQ/ledger-live/commit/ce46fe6a6e9bd34cc3a0640963c25cd2cd2dfc93) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Remove the legacy Solana signer and the ldmkSolanaSigner feature flag: the Solana signer requires a DMK transport and throws `DmkTransportRequired` otherwise

## 3.9.0-next.0

### Minor Changes

- [#26009](https://github.com/LedgerHQ/ledger-live/pull/26009) [`efc9f19`](https://github.com/LedgerHQ/ledger-live/commit/efc9f196110599cb42c98f798911de69157d9faa) Thanks [@thesan](https://github.com/thesan)! - Point Ledger Sync staging at the public trustchain and cloud-sync hosts, which answer outside the Ledger network

- [#25408](https://github.com/LedgerHQ/ledger-live/pull/25408) [`70848c8`](https://github.com/LedgerHQ/ledger-live/commit/70848c8490dd8499962c7ee78607242c16713e2c) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Brand the account descriptor key as AccountKey; wallet-cli rejects an empty or whitespace account key

- [#26027](https://github.com/LedgerHQ/ledger-live/pull/26027) [`ce46fe6`](https://github.com/LedgerHQ/ledger-live/commit/ce46fe6a6e9bd34cc3a0640963c25cd2cd2dfc93) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Remove the legacy Solana signer and the ldmkSolanaSigner feature flag: the Solana signer requires a DMK transport and throws `DmkTransportRequired` otherwise

<!-- changelog-pruned: older entries were removed to keep this file small. Full history is in `git log -p CHANGELOG.md` and in the GitHub release for each version. -->
