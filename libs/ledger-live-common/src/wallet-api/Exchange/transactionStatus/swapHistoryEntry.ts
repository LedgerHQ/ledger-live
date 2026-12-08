import BigNumber from "bignumber.js";
import { getCryptoAssetsStore } from "@ledgerhq/ledger-wallet-framework/cryptoAssetsStore";
import type { AccountLike, SwapOperation } from "@ledgerhq/types-live";
import { accountWithMandatoryTokens, getAccountCurrency } from "../../../account";
import type { SwapStatus } from "../../../exchange/swap/types";
import type { GetTransactionStatusResponse } from "./types";

export type HeldSwapEntry = {
  entry: SwapOperation;
  holder: AccountLike;
  receiver: AccountLike;
};

// Skips an entry whose sending or receiving account is gone, as the swap history list does.
export function findSwapHistoryEntry(
  accounts: AccountLike[],
  swapId: string,
): HeldSwapEntry | undefined {
  for (const account of accounts) {
    const entry = account.swapHistory?.find(e => e.swapId === swapId);
    if (!entry) continue;
    const hasSender = !entry.fromAccountId || accounts.some(({ id }) => id === entry.fromAccountId);
    const receiver = accounts.find(({ id }) => id === entry.receiverAccountId);
    return hasSender && receiver ? { entry, holder: account, receiver } : undefined;
  }
  return undefined;
}

// A swap kept out of the swap history until its operation is synced (perps withdraw, 1inch Fusion).
export async function mapSwapHistoryEntry(
  { entry, holder, receiver: savedReceiver }: HeldSwapEntry,
  remoteStatus: SwapStatus | undefined,
): Promise<Partial<GetTransactionStatusResponse>> {
  const receiver = await getReceivingAccount(entry, savedReceiver);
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

// addToSwapHistory saves the main account plus the received token, whose account may not exist yet:
// resolved as the swap history list does.
async function getReceivingAccount(
  entry: SwapOperation,
  savedReceiver: AccountLike,
): Promise<AccountLike> {
  if (!entry.tokenId || savedReceiver.type !== "Account") return savedReceiver;
  const token = await getCryptoAssetsStore().findTokenById(entry.tokenId);
  if (!token) return savedReceiver;
  const tokenAccount = accountWithMandatoryTokens(savedReceiver, [token]).subAccounts?.find(
    subAccount => getAccountCurrency(subAccount).id === token.id,
  );
  return tokenAccount ?? savedReceiver;
}

// The sender's operation saved with the entry; a perps withdraw holds the payout hash instead.
export function getSenderOperation(entry: SwapOperation): { id: string; hash: string } | undefined {
  const isPerpsWithdraw = Boolean(entry.fromAccountId);
  const hash = isPerpsWithdraw ? undefined : getHashFromOperationId(entry.operationId);
  return hash ? { id: entry.operationId, hash } : undefined;
}

function getOperationHash(
  entry: SwapOperation,
  remoteStatus: SwapStatus | undefined,
): string | undefined {
  const isPerpsWithdraw = Boolean(entry.fromAccountId);
  if (!isPerpsWithdraw) return getSenderOperation(entry)?.hash;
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
