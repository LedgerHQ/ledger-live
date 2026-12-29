# @domain/entity-my-ledger

> [!CAUTION]
> **Status: UNSTABLE** — In active development; API may change.

The device context My Ledger shows on its Home: device metadata and storage, firmware, language
packs, installed, updatable and catalog apps, and the custom lock screen.

It holds the Zod schemas of that context and the `myLedger` slice that stores it in memory. The
context is not persisted. It is filled by the My Ledger flow from the DMK result and read by the
Home, Storage and Catalog screens.
