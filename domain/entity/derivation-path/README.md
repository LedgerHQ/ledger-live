# @domain/entity-derivation-path

> [!WARNING]
> **Status: UNSTABLE** — first implementation, its API may change.

What a derivation path is: the path types and the only bridges from and to the legacy path spelling. It depends on `zod` alone; what a path means for a currency is in [`@domain/entity-derivation-mode`](../derivation-mode).

- `DerivationPathSchema`: branded `DerivationPath`, a full BIP32 path read with `h` hardened markers (`'` and `H` are read as `h`, the `canonicalPath` spelling the descriptor key uses too).
- `AccountPathSchema` / `AddressPathSchema`: the path of an account (`m/84h/0h/2h`) and the path of its first address (`m/44h/60h/0h/0/0`), two brands of `DerivationPath` that do not mix.
- `toDescriptorPath` / `fromDescriptorPath` / `LegacyDerivationPathSchema`: the only bridges from and to the legacy path spelling (`44'/60'/0'/0/0`) that ledgerjs signers and derivation schemes read.
