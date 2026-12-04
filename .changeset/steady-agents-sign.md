---
"@features/platform-agent-intent": minor
"@shared/feature-flags": minor
"ledger-live-desktop": minor
"live-mobile": minor
---

Add the App-18 identity step to Ledger Wallet Desktop and Mobile (`useApp18IdentityStep`, on Ledger Sync 1.3.0 or later) and a second auth provider, keyed `agent-intent`, that signs that identity in to the `agent-intent-customers` Keycloak realm behind the `lwdAgentIntentAuth` and `lwmAgentIntentAuth` flags
