# Discovery (transitional)

Derives discovery candidates on the session of the Device Intent that runs the scan (`deriveOnSession`): each family's resolver, or its `deriveAccountDescriptor`, on a `DmkCompatTransport`, which the family setups route to the DMK signer kits where they have one. It serves [`@features/platform-account-discovery`](../../../../../features/platform/account-discovery); the candidates' `accountExistence` is answered by the [full sync](../full-sync) source.

Shipping code here is legitimate until each family derives its descriptor with a DMK signer kit, outside live-common. This folder is on the allowlist of the Danger architecture score in [`tools/danger/legacy-allowlist.json`](../../../../../tools/danger/legacy-allowlist.json).

A family not known by the address its resolver gives (UTXO families, Cardano, Kaspa, Hedera) needs a `deriveAccountDescriptor` in its setup; until it has one, its candidates fail with `LegacyDeriveUnsupportedError`.

Polkadot also has one: once Polkadot migrated to Asset Hub, the account is named on `assethub_polkadot`, where the scan and the sync put it.

## Completion

After the user selected accounts, `completeOnSession` runs the device step of a family that needs one (`FamilySetup.completeAccountDescriptors`, announced by the loader's `accountCompletion`). It shares the session queue of `deriveOnSession` (`session.ts`), so it never overlaps a derivation still running. `needsCompletion` reads the loader only. A completed account keeps its descriptor; the device's answer is its account context, which the host hands to `syncDetached` to rebuild the full account.

## Two sunsets

The folder as a whole is transitional until each family derives its descriptor with a DMK signer kit outside live-common. Inside it, `legacyAccountHints.ts` has its own, earlier sunset: it exists only to fill `Account.seedIdentifier` for `placeholderAccount`, and goes when the `Account` type is retired. A family that deviates from the generic seed read sets `legacySeed` in its setup (Casper reads it from the address).

Imports are locked by this package's `oxlint.config.mts`: the folder is for the apps' `account-data-setup` and the Polkadot derivation, and `legacyAccountHints` is for `deriveOnSession` and `placeholderAccount` (and their tests) only.
