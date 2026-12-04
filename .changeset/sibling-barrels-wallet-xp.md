---
"@domain/entity-contact": minor
"@features/flow-account-detail-hero": minor
"@features/flow-contacts-delete-address": minor
"@features/flow-contacts-delete-contact": minor
"@features/flow-contacts-detail": minor
"@features/flow-contacts-edit-address": minor
"@features/flow-contacts-edit-contact": minor
"@features/flow-contacts-list": minor
"@features/flow-pay-balance": minor
"@features/flow-pay-bank-transfer": minor
"@features/flow-pay-card-transactions": minor
"@features/flow-pay-card-wallets": minor
"@features/flow-pay-card-widget": minor
"@features/flow-pay-deposit": minor
"@features/flow-settings": minor
"@features/flow-settings-asset-management": minor
"@features/flow-settings-debug": minor
"@features/flow-settings-general": minor
"@features/flow-settings-notifications": minor
"@features/flow-settings-privacy": minor
"@features/flow-settings-security": minor
---

Remove the sibling `exports.ts` barrels: each entry now lists its exports directly, and the contact cloud sync module sits next to its test
