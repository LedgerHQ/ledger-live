# @domain/entity-derivation-path

> [!WARNING]
> **Status: UNSTABLE** — first implementation, its API may change.

Derivation paths as branded values.

- `DerivationPathSchema`: branded `DerivationPath`, a full BIP32 path read with `h` hardened markers (`'` and `H` are read as `h`, the `canonicalPath` spelling the descriptor key uses too). `AccountPath` and `AddressPath` are its two kinds.
- `toDescriptorPath` / `fromDescriptorPath` / `LegacyDerivationPathSchema`: the only bridges from and to the legacy path spelling (`44'/60'/0'/0/0`) that ledgerjs signers and derivation schemes read.

The scan policy (modes, gap limit, candidates) lives in [`@features/platform-account-discovery`](../../../features/platform/account-discovery).
