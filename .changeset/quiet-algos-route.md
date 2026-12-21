---
"@ledgerhq/live-common": minor
"@ledgerhq/coin-algorand": minor
---

Route Algorand through the generic coin framework, with `config_algorand_generic_bridge` as the kill switch back to the legacy bridge, which resyncs from scratch an account the generic bridge synced. Algorand fee estimates now count the whole transaction, note included
