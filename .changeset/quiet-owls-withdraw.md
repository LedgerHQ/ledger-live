---
"@ledgerhq/coin-cardano": minor
---

Fix CoinModule API staking transactions with rewards: withdraw them only with an effective vote delegation (or on undelegate when its status is unknown), never add an Abstain vote, and throw `CardanoVoteDelegationRequired` on an undelegation that needs a vote first
