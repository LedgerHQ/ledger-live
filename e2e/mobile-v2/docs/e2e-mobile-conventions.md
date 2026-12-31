# Mobile E2E conventions

WebdriverIO rules for `e2e/mobile-v2`. Shared rules: [E2E conventions](../../docs/e2e-conventions.md).

MUST and MUST NOT are required. SHOULD is the default, and the same section states any exception.

## Element handles MUST use the WDIO native API

[`ElementHandle`](../components/ElementHandle.ts) MUST build every behaviour on the WDIO native API (`driver`, `element`, `expect`). It MUST deviate only where the native API stalls, crashes, hides the real error, or overruns the caller's timeout. Each deviation MUST be documented in [`components/README.md`](../components/README.md) under its own heading, stating the native behaviour and the **Workaround**. An undocumented deviation MUST be removed or documented.

## Tests that broadcast or change shared state MUST declare it while the spec loads

The test function calls `declareBroadcastAccounts`, `declareCliBroadcastAccounts` or `declareSharedResources` ([`utils/ExclusiveLock.ts`](../utils/ExclusiveLock.ts)) before its `describe`, as in Detox. The spec's worker locks them before the app starts and releases them when the spec ends. A spec that broadcasts without declaring can reuse another run's nonce or UTXOs. A spec that must never broadcast calls `disableAppBroadcast()` instead of Detox's `setEnv("DISABLE_TRANSACTION_BROADCAST", true)`, which WDIO does not read. How the lock and its deferral work: [Exclusive lock](../../docs/exclusive-lock.md).
