# @features/platform-wallet-api-operation-details

> [!CAUTION]
> **Status: UNSTABLE**. New package; the `custom.openOperationDetails` contract may still change.

Wallet API custom handler (`custom.openOperationDetails`) that lets a live app open Ledger Wallet's native details of one of the user's operations, for example right after a deposit it broadcast.

## How it works

The live app calls `custom.openOperationDetails` with `{ accountId, transactionHash }`, where `accountId` is the Wallet API id of the account. The live app's manifest must grant the `custom.openOperationDetails` permission. Invalid params reject with `INVALID_PARAMS` and open nothing.

`handlers({ uiHooks })` returns the handler to merge into a live app player's custom handlers. Each app implements `OperationDetailsUiHooks`:

- `operationDetails.open({ walletAccountId, transactionHash })` opens the details of the operation that `findOperationDetailsTarget` returns: the drawer on desktop, the screen on mobile. The live app gets `OperationDetailsAccountNotFound` or `OperationDetailsOperationNotFound` with its name when there is no account or no operation.

`findOperationDetailsTarget(request, { accounts, getAccountIdFromWalletAccountId })` finds the operation:

1. It maps the Wallet API id to the Ledger Wallet account id with the injected converter, and finds the account in `accounts`.
2. It compares the hash exactly (case-sensitive), and confirmed operations come before pending ones.
3. When several operations of the account have the hash, the user's own action comes first (`OUT`, `DELEGATE`, `STAKE`, `WITHDRAW`...). Then come incoming operations (`IN`, `NFT_IN`, `REWARD`, `REWARD_PAYOUT`), and a `FEES` operation comes last, because it shows no amount.

The apps read their accounts from the store when the live app calls, because the live app asks right after its broadcast. `findOperationByHash` applies the same order: the desktop drawer and the mobile screen use it to find a pending operation again after a sync gives it another id (an EVM `-OUT` becomes `-FEES`).

The package takes no legacy type. It reads only the account and operation fields it needs, so the apps pass their legacy accounts as they are.
