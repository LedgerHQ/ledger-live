---
"@features/platform-agent-intent": minor
"@shared/feature-flags": minor
"@shared/auth": minor
"@domain/entity-agent-intent-identity": minor
"ledger-live-desktop": minor
"live-mobile": minor
---

Add the App-18 identity step and the agent-intent auth provider to Ledger Wallet Desktop and Mobile, behind feature flags; `createAuthMiddleware` takes an optional `identityOf` and creates the provider again when it changes
