# @features/platform-intent-connect-device

> [!CAUTION]
> **Status: UNSTABLE** — part of the Device Intent Executor (DIE) rollout; API may change.

Cross-platform [Device Intent](../device-intent/README.md) that connects a Ledger device, ensures
the requested app is open during DIE Phase 2, reports the connected device and app metadata via
`onResult`, and completes immediately.

It backs Wallet API `device.transport` and `device.select` flows across Ledger Wallet Mobile and
Ledger Wallet Desktop.
