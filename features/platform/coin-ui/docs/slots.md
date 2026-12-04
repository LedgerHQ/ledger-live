# Coin UI slots inventory

Every coin-specific slot of the two apps, and where it goes in the [coin UI contract](../README.md). Counts are the families filling the slot today.

Statuses: **typed** (a `CoinUI` slot exists), **legacy-only** (keeps the legacy contract and the glue, outside the contract), **waits on send** (needs a legacy `Transaction`), **waits on operation** (needs a legacy `Operation`), **not producible** (typed, but the Desktop adapter cannot build the legacy shape).

## Account-only slots

| Desktop slot | Mobile map | CoinUI slot | Status |
| --- | --- | --- | --- |
| `AccountDetailBalanceSummary` (3) | `AccountDetailBalanceSummary` (3) | `accountDetail.BalanceSummary` | typed |
| `AccountDetailDelegations` (3) | `AccountDetailDelegations` (3) | `accountDetail.Delegations` | typed |
| `AccountSubHeader` (4) | `AccountSubHeader` (4) | `accountDetail.SubHeader` | typed |
| `StakeBanner` (5) | `AccountHeader` (tezos) | `accountDetail.EarnBanner` | typed |
| `PendingTransferProposals` | `PendingTransferProposals` | `accountDetail.PendingTransferProposals` | typed |
| none | `AccountBalanceHeader` (aleo) | `accountDetail.BalanceHeader` | typed, not producible on Desktop (no slot) |
| `tokenList` (4) | `SubAccountList` | `accountDetail.tokenList` | typed |
| `accountHeaderManageActions` (20) | `accountActions` (17) | `accountActions.useAccountActions` | typed |
| `receiveAddressConfig` (7) | `ReceiveAddressConfig` (6) | `receive.addressConfig` | typed |
| `accountActions.SendAction` / `ReceiveAction`, `isTransferDisabled`, `getAssetTagI18nKey` | | | not typed yet |
| `AccountDialog`, `getAccountRecipientAddresses` | | | not typed yet |
| `AccountBodyHeader` (17), `AccountBalanceSummaryFooter` (21) | `AccountBodyHeader` (16), `AccountBalanceSummaryFooter` (15) | | legacy-only: legacy account page |
| `receiveWarning`, `StepReceiveAccountCustomAlert`, `StepReceiveFunds`, `useCustomConfirmAddress`, `StepReceiveFundsPostAlert`, `StepReceiveFundsDeviceAnimation` | `ReceiveConfirmationPostAlert`, `ReceiveConfirmationTokenAlert`, `Confirmation`, `ConnectDevice`, `VerifyAddress`, `shouldCreateEmptyTokenAccount` | | legacy-only: legacy receive modal and mobile confirmation |
| | `NoAssociatedAccounts`, `customAddAccountFlow` | | legacy-only: add account flow |

## Slots that wait

| Need | Desktop | Mobile | Status |
| --- | --- | --- | --- |
| a `Transaction` (26 desktop slots) | send steps and fields, summary rows, `transactionConfirmFields`, `sendRecipientFields`, `getMemoValue`... | `ExpiryDurationInput`, `MemoTagInput` (13), `MemoTagSummary`, `SendRowsFee` (13), `SendRowsCustom` (12), `SendSelectRecipient`, `customSendFlow`, `SendBalanceTypeSync`, `TransactionConfirmFields` (9) | waits on send |
| an `Operation` (15 desktop slots) | `operationDetails.*`, `getTransactionExplorer` | `operationDetails` (23), `EditOperationPanel` | waits on operation |
| a `Transaction`: token opt-in, trustline or activation (a transaction) | `addAssetAction` (4), `manageAssetsAction`, `receiveGateAction` (4) | `AddAssetAction`, `manageAssetsAction`, `ReceiveGateAction` (4) | waits on send |
| a `Transaction` and an `Operation` | `PostBroadcastEffect`, `handlesEditTransaction` | | waits on send and operation |
| no account concept (10) | slots about the app and not an account | | out of scope |
