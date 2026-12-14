# @domain/entity-derivation-mode

> [!WARNING]
> **Status: UNSTABLE** — first implementation, its API may change.

What a derivation path means for a currency, as data. Two concepts live here, and only one of them reaches a UI:

| Concept | What it is | Who reads it |
| --- | --- | --- |
| Derivation tag (`DerivationTag`) | The label that tells an account from another of the same currency: segwit, native segwit, taproot, legacy, metamask... The value `getTagDerivationMode` of the framework gives. | The UI, through `@domain/entity-account`. |
| Legacy derivation mode (`LegacyDerivationMode`) | The key of the table of [`derivation.ts`](../../../libs/ledger-wallet-framework/src/derivation.ts): `""`, `ethM`, `galleonL`... It picks the scheme and the scan rules. "Legacy" because the key belongs to the legacy account model. | `@features/platform-account-discovery` and the legacy boundary of `@ledgerhq/live-common`. Never a UI. |

For the UI:

- `derivationFromPath(currency, path)`: `{ tag, index }` of the mode matching a descriptor path, `null` when none does. `tag` is `null` when the mode has none, `index` when the scheme has no `<account>` segment.

For the scan and the legacy boundary:

- `derivationModesOf(currency, { includeInvalid })`: the modes of a currency in scan order, the standard one last.
- `modeSpecOf(currency, mode)`: `{ startsAt, isIterable, gapLimit, supportsIndex }`. The env rules and the stop of a scan are `@features/platform-account-discovery`'s.
- `pathsOf(currency, mode, index)`: the `AccountPath` and `AddressPath` of an account.
- `LegacyDerivationModeSchema`: checks a mode key.
- No string in the tables: a scheme goes through `derivationScheme("44'/<coin_type>'/…")`, checked when typed; currency ids through `byCurrency({…})` or `currencies(…)`, branded `CryptoCurrencyId`.

## A mirror of `derivation.ts`

[`modes.internals.ts`](src/modes.internals.ts) mirrors what a scan and a tag read of [`libs/ledger-wallet-framework/src/derivation.ts`](../../../libs/ledger-wallet-framework/src/derivation.ts). Neither copy can import the other: the framework is published and this package is private ([crossing the frontier](../../../docs/monorepo-architecture.md#crossing-the-frontier)). The legacy copy is not deprecated: published coin modules import it and have no replacement they may use.

Change both in the same PR:

| `derivation.ts` | `modes.internals.ts` |
| --- | --- |
| `modes` (scan fields and `tag`) | `DERIVATION_MODES` |
| `legacyDerivations` | `LEGACY_MODES` |
| `disableBIP44` | `WITHOUT_BIP44` |
| `mandatoryEmptyAccountSkipByCurrency` | `MANDATORY_EMPTY_ACCOUNT_SKIP_BY_CURRENCY` |
| taproot ids in `getDerivationModesForCurrency` | `WITH_TAPROOT` |

A new mode also goes in the `DerivationMode` union of `@ledgerhq/types-live`. The bitcoin branch of `shouldShowNewAccount` is mirrored in `@features/platform-account-discovery`, outside the lint.

Two guards fail on drift: the [`derivation-mirror/in-step`](../../../support/lint/README.md#derivation-mirrorin-step) lint rule compares the first four tables on whichever file you edit, and [`derivation.parity.test.ts`](../../../libs/ledger-live-common/src/account-data/discovery/derivation.parity.test.ts) runs both copies for every supported currency, tags included.
