import BigNumber from "bignumber.js";
import { getCryptoAssetsStore } from "@ledgerhq/ledger-wallet-framework/cryptoAssetsStore";
import type { AccountLike, SwapOperation, OperationId } from "@ledgerhq/types-live";
import { accountWithMandatoryTokens, getAccountCurrency } from "../../../account";
import { getHashFromOperationId } from "../../../exchange/swap/getHashFromOperationId";
import { getSavedTokenId } from "../../../exchange/swap/getSavedTokenId";
import type { SwapStatus } from "../../../exchange/swap/types";
import type { GetTransactionStatusResponse } from "./types";

export type HeldSwapEntry = {
  entry: SwapOperation;
  holder: AccountLike;
  receiver: AccountLike;
};

export function findSwapHistoryEntry(
  accounts: AccountLike[],
  swapId: string,
): HeldSwapEntry | undefined {
  for (const account of accounts) {
    const entry = account.swapHistory?.find(e => e.swapId === swapId);
    if (!entry) continue;
    const hasLiveSender =
      !entry.fromAccountId || accounts.some(({ id }) => id === entry.fromAccountId);
    const receiver = accounts.find(({ id }) => id === entry.receiverAccountId);
    if (!hasLiveSender || !receiver) continue;
    return { entry, holder: account, receiver };
  }
  return undefined;
}

/** The status of a swap whose operation is not in the swap history yet. */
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
    operationHash: getOperationHash(entry, holder, remoteStatus),
    createdAt: entry.createdAt,
  };
}

// addToSwapHistory saves the main account and the token, whose account may not exist yet.
async function getReceivingAccount(
  entry: SwapOperation,
  savedReceiver: AccountLike,
): Promise<AccountLike> {
  const tokenId = getSavedTokenId(entry);
  if (!tokenId || savedReceiver.type !== "Account") return savedReceiver;
  const existingTokenAccount = savedReceiver.subAccounts?.find(
    subAccount => getAccountCurrency(subAccount).id === tokenId,
  );
  if (existingTokenAccount) return existingTokenAccount;
  const token = await getCryptoAssetsStore()
    .findTokenById(tokenId)
    .catch(() => undefined);
  if (!token) return savedReceiver;
  const tokenAccount = accountWithMandatoryTokens(savedReceiver, [token]).subAccounts?.find(
    subAccount => getAccountCurrency(subAccount).id === token.id,
  );
  return tokenAccount ?? savedReceiver;
}

export function getSenderOperation(
  entry: SwapOperation,
  holder?: AccountLike,
): { id: OperationId; hash: string } | undefined {
  const hash = isPerpsWithdrawEntry(entry)
    ? undefined
    : getHashFromOperationId(entry.operationId, holder);
  return hash ? { id: entry.operationId, hash } : undefined;
}

function isPerpsWithdrawEntry(entry: SwapOperation): boolean {
  return Boolean(entry.fromAccountId);
}

function getOperationHash(
  entry: SwapOperation,
  holder: AccountLike,
  remoteStatus: SwapStatus | undefined,
): string | undefined {
  if (!isPerpsWithdrawEntry(entry)) return getSenderOperation(entry, holder)?.hash;
  // The payout tx, for the explorer link: anchored already, or returned by the swap status.
  return entry.operationId || remoteStatus?.txHash;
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
