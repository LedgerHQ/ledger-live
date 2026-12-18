---
"@ledgerhq/coin-algorand": minor
"@ledgerhq/live-common": minor
"@shared/env": minor
"ledger-live-desktop": minor
"live-mobile": minor
---

Remove the Algorand legacy bridge: the coin-algorand modules only it used, the account resources and `transaction.assetId`; the live-common legacy setup, the `config_algorand_generic_bridge` kill switch and the legacy `memo` key of the Algorand memo patch; `API_ALGORAND_BLOCKCHAIN_EXPLORER_API_ENDPOINT`, replaced by the Algorand coin config; the per-operation rewards display and the legacy asset id of the opt-in flow in both apps
