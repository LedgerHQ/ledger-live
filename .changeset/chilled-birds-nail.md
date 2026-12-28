---
"@ledgerhq/coin-algorand": minor
---

Align Algorand intent validation and crafting with the legacy bridge: reject when an account lookup fails, keep insufficient funds ahead of later errors, reserve the opt-in minimum balance from the assets held on chain, require an opt-in to target the sender, refuse a send-max that leaves nothing, warn on a fee above a tenth of a native amount, reject fees below the protocol minimum and token sends without an asset id, and sign with the custom fee
