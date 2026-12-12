---
"@shared/auth": minor
"ledger-live-desktop": minor
"live-mobile": minor
---

Bound each step of the Ledger Sync sign-in (the Keycloak challenge request, then the Ledger Sync sign-in) and the token renewal to 10 seconds, so a stalled one no longer holds authenticated requests
