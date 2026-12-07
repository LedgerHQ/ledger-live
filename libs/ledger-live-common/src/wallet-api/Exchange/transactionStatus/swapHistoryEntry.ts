import BigNumber from "bignumber.js";
import type { AccountLike, SwapOperation } from "@ledgerhq/types-live";
import { getAccountCurrency } from "../../../account";
import type { SwapStatus } from "../../../exchange/swap/types";
import type { GetTransactionStatusResponse } from "./types";

export type HeldSwapEntry = {
  entry: SwapOperation;
  holder: AccountLike;
  receiver: AccountLike;
};

// Skips an entry whose receiving account is gone, as the swap history list does.
export function findSwapHistoryEntry(
  accounts: AccountLike[],
  swapId: string,
): HeldSwapEntry | undefined {
  for (const account of accounts) {
    const entry = account.swapHistory?.find(e => e.swapId === swapId);
    if (!entry) continue;
    const receiver = findReceiver(entry, accounts);
    return receiver ? { entry, holder: account, receiver } : undefined;
  }
  return undefined;
}

// addToSwapHistory saves the main account plus the received token's id; other writers save the
// receiving account itself (the swap live app sets tokenId to that same account id).
function findReceiver(entry: SwapOperation, accounts: AccountLike[]): AccountLike | undefined {
  const receiver = accounts.find(account => account.id === entry.receiverAccountId);
  const receivedTokenId = entry.tokenId !== entry.receiverAccountId ? entry.tokenId : undefined;
  if (!receiver || receiver.type !== "Account" || !receivedTokenId) return receiver;
  return receiver.subAccounts?.find(
    subAccount => getAccountCurrency(subAccount).id === receivedTokenId,
  );
}

// A swap kept out of the swap history until its operation is synced (perps withdraw, 1inch Fusion).
export function mapSwapHistoryEntry(
  { entry, holder, receiver }: HeldSwapEntry,
  remoteStatus: SwapStatus | undefined,
): Partial<GetTransactionStatusResponse> {
  const finalAmount = getFinalAmountInSmallestUnits(entry, receiver, remoteStatus);
  const perpsWithdrawSenderId = entry.fromAccountId;

  return {
    finalAmount,
    fromAccountId: perpsWithdrawSenderId ?? holder.id,
    toAccountId: receiver.id,
    sentAmount: entry.fromAmount.absoluteValue().toFixed(),
    receivedAmount: finalAmount ?? entry.toAmount.toFixed(),
    feesAmount: entry.feesAmount,
    payoutFeesAmount: entry.payoutFeesAmount,
    operationHash: getOperationHash(entry, remoteStatus),
    createdAt: entry.createdAt,
  };
}

function getOperationHash(
  entry: SwapOperation,
  remoteStatus: SwapStatus | undefined,
): string | undefined {
  const isPerpsWithdraw = Boolean(entry.fromAccountId);
  if (!isPerpsWithdraw) return getHashFromOperationId(entry.operationId);
  // A perps withdraw is anchored to its payout hash once known; the swap status returns it before.
  return entry.operationId || remoteStatus?.txHash;
}

// The sender's operation id: `${accountId}-${hash}-${type}`, with `-i${index}` for a sub-operation.
function getHashFromOperationId(operationId: string): string | undefined {
  return /-([^-]+)-[A-Z_]+(?:-i\d+)?$/.exec(operationId)?.[1];
}

function getFinalAmountInSmallestUnits(
  entry: SwapOperation,
  receiver: AccountLike,
  remoteStatus: SwapStatus | undefined,
): string | undefined {
  const decimalAmount = getDecimalFinalAmount(entry, remoteStatus);
  if (!decimalAmount) return undefined;

  const { magnitude } = getAccountCurrency(receiver).units[0];
  return decimalAmount.shiftedBy(magnitude).toFixed();
}

/** A decimal amount (e.g. 12.5 USDC): from the swap status, or the one stored at the last poll. */
function getDecimalFinalAmount(
  entry: SwapOperation,
  remoteStatus: SwapStatus | undefined,
): BigNumber | undefined {
  if (remoteStatus?.finalAmount) {
    const remoteAmount = new BigNumber(remoteStatus.finalAmount);
    if (remoteAmount.isGreaterThan(0)) return remoteAmount;
  }
  if (entry.finalAmount?.isGreaterThan(0)) return entry.finalAmount;
  return undefined;
}
