# @features/flow-my-ledger

> [!CAUTION]
> **Status: UNSTABLE** — In active development; API may change.

The My Ledger flow of the Ledger Wallet apps for classic signers: it prepares the device context and
drives the Home, Storage, Catalog, Language and OS screens.

It reads and writes the `myLedger` slice of `@domain/entity-my-ledger`, and gets the device context
from the DMK through its use case. The apps mount it behind the `ldmkMyLedgerRevamp` feature flag.
