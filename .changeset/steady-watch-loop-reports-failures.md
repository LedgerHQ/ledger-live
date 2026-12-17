---
"@features/platform-wallet-sync": minor
"ledger-live-desktop": minor
"live-mobile": minor
---

Make the Ledger Sync watch loop recover from a notification stream error as from a polling error, report a failed key tree refresh through its error callback, and keep a stopped loop from starting a refresh, showing its pending indicator or saving a response that arrives after a reset
