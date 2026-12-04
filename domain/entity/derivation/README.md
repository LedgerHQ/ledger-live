# @domain/entity-derivation

> [!CAUTION]
> **Status: DEPRECATED.** Being split: paths into [`@domain/entity-derivation-path`](../derivation-path), what a mode means for a currency into [`@domain/entity-derivation-mode`](../derivation-mode), and the scan policy into [`@features/platform-account-discovery`](../../../features/platform/account-discovery). Import from those instead.

Until its imports are gone, it re-exports `@domain/entity-derivation-path` and keeps the scan API (`derivationModesOf(currency, rules)`, `scanOf`, `offersNewAccount`, `candidateOf`, `AccountCandidate`) on top of `@domain/entity-derivation-mode`.
