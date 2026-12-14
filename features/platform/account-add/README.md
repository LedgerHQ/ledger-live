# @features/platform-account-add

> [!CAUTION]
> **Status: UNSTABLE** — New package, in active development.

`addDiscoveredAccounts` turns the accounts a scan selected into stored accounts. It syncs each descriptor, skips the ones the wallet already holds, adds the rest, and throws if any sync failed.

It does not decide how an account is synced or how the wallet tells that it already holds one. Each app passes that from `src/config/account-data-setup.ts`, which is where the UI reaches this step.
