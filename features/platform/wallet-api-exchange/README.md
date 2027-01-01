# Wallet API exchange sessions

> [!CAUTION]
> **Status: UNSTABLE** — Desktop and mobile are adopting the shared session contract.

`@features/platform-wallet-api-exchange` coordinates the device steps of Swap, Sell and Fund for Wallet API live apps. App adapters supply device initialization, exchange jobs, account updates, broadcast and the desktop dialog or mobile drawer.

## Session contract

- A continuous Swap keeps one executor open between the nonce and confirmation. A standalone start returns the nonce and releases the device. A standalone completion opens its own session.
- Capture the job result and advance only once the job completes. A signature-verification retry needs a new nonce, even when it reuses the executor.
- On desktop, bind each attempt to the originating webview and bridge before asynchronous preparation. A manifest or executor ID alone cannot distinguish successive attempts. Close, replacement, bridge teardown or a disconnect after the nonce invalidates the attempt. Late callbacks must not reopen UI, advance a newer attempt or submit a transaction.
- Before submission, cancellation prevents broadcast. After submission, the original operation still settles once and updates accounts, even if its UI has closed. Never deliver its result to another bridge.
