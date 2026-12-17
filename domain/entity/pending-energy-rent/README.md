# @domain/entity-pending-energy-rent

> [!CAUTION]
> **Status: UNSTABLE**. New package, in active development.

Schema of the energy rents a TRON account paid for and that aren't settled on chain yet. While one exists, the account can't rent again: it could pay twice for the same energy.

- `schema.ts` holds `PendingEnergyRentSchema` and the list the apps save, `PendingEnergyRentsSchema`. Amounts are strings, since JSON has no bigint.
- `schema.mock.ts` builds a valid rent for tests.

There is no slice. `@ledgerhq/live-common` (`bridge/generic-coin-framework/sponsoredRents`) keeps the rents in memory, because the Swap handlers and the signing check read them outside React. Ledger Wallet Desktop and Mobile save the list under the `pendingEnergyRents` key.
