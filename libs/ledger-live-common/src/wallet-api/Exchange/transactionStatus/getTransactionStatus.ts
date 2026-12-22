import BigNumber from "bignumber.js";
import type { AccountLike, Operation, OperationId } from "@ledgerhq/types-live";
import { flattenAccounts, getAccountCurrency } from "../../../account";
import getCompleteSwapHistory from "../../../exchange/swap/getCompleteSwapHistory";
import { swapProviderRequiresOperationId } from "../../../exchange/swap/providersRequiringOperationId";
import { getSwapStatusNetwork } from "../../../exchange/swap/getSwapStatuses";
import {
  fetchTransactionSwapStatus,
  getSwapTransactionLegStatusesFromAccounts,
  isTransactionStatusValue,
} from "../../../exchange/swapTransactionStatus/transactionStatus";
import type {
  MappedSwapOperation,
  SwapStatus,
  SwapStatusRequest,
} from "../../../exchange/swap/types";
import type {
  GetTransactionStatusArgs,
  GetTransactionStatusResponse,
  TransactionStatusValue,
} from "./types";
import { findSwapHistoryEntry, getSenderOperation, mapSwapHistoryEntry } from "./swapHistoryEntry";

export type GetTransactionStatusContext = {
  accounts: AccountLike[];
};

type AnchoredSwapOperation = MappedSwapOperation & { operation: Operation };

const isAnchored = (swap: MappedSwapOperation): swap is AnchoredSwapOperation =>
  swap.operation !== undefined;

export async function getTransactionStatus(
  args: GetTransactionStatusArgs,
  context: GetTransactionStatusContext,
): Promise<GetTransactionStatusResponse> {
  const accounts = flattenAccounts(context.accounts);
  const swapOperation = await findSwapOperation(accounts, args.swapId);
  const unsyncedEntry = swapOperation ? undefined : findSwapHistoryEntry(accounts, args.swapId);
  const provider = swapOperation?.provider ?? unsyncedEntry?.entry.provider ?? args.provider;

  if (!provider) {
    return {
      swapId: args.swapId,
      providerRequired: true,
    };
  }

  const remoteStatus = await fetchTransactionStatusSafely(
    buildSwapStatusRequest({
      provider,
      swapId: args.swapId,
      senderOperation:
        swapOperation?.operation ?? (unsyncedEntry && getSenderOperation(unsyncedEntry.entry)),
    }),
    getSwapNetwork(accounts, args.swapId, swapOperation),
  );
  const status =
    remoteStatus?.status ??
    getTransactionStatusValue(swapOperation?.status ?? unsyncedEntry?.entry.status);
  const legStatuses = getSwapTransactionLegStatusesFromAccounts({
    accounts,
    operationHash: swapOperation?.operation.hash,
    providerStatus: status,
  });

  return {
    swapId: args.swapId,
    provider,
    status,
    ...legStatuses,
    ...(remoteStatus?.payinTxHash && { payinTxHash: remoteStatus.payinTxHash }),
    ...(unsyncedEntry
      ? await mapSwapHistoryEntry(unsyncedEntry, remoteStatus)
      : {
          finalAmount:
            getMagnitudeAwareRemoteFinalAmount(remoteStatus?.finalAmount, swapOperation) ??
            getFinalAmount(swapOperation),
          ...mapSwapOperation(swapOperation),
        }),
  };
}

function getFinalAmount(swapOperation: MappedSwapOperation | undefined): string | undefined {
  return swapOperation?.finalAmount?.isGreaterThan(0)
    ? swapOperation.finalAmount.toFixed()
    : undefined;
}

function isAmountGreaterThanZero(amount: string): boolean {
  return new BigNumber(amount).isGreaterThan(0);
}

function getMagnitudeAwareRemoteFinalAmount(
  finalAmount: string | undefined,
  swapOperation: MappedSwapOperation | undefined,
): string | undefined {
  if (!finalAmount || !isAmountGreaterThanZero(finalAmount) || !swapOperation) return undefined;

  const toCurrency = getAccountCurrency(swapOperation.toAccount);
  const toMagnitude = toCurrency.units[0].magnitude;
  return new BigNumber(finalAmount).times(new BigNumber(10).pow(toMagnitude)).toFixed();
}

function getTransactionStatusValue(status: string | undefined): TransactionStatusValue | undefined {
  if (!status || !isTransactionStatusValue(status)) return undefined;
  return status;
}

// The swap is missing from the history until its operation is synced: use the entry's account then
function getSwapNetwork(
  accounts: AccountLike[],
  swapId: string,
  swapOperation: MappedSwapOperation | undefined,
): string | undefined {
  if (swapOperation) return getSwapStatusNetwork(swapOperation.fromAccount);
  const entryAccount = accounts.find(account =>
    account.swapHistory?.some(entry => entry.swapId === swapId),
  );
  if (!entryAccount) return undefined;
  return getSwapStatusNetwork(entryAccount);
}

async function findSwapOperation(
  accounts: AccountLike[],
  swapId: string,
): Promise<AnchoredSwapOperation | undefined> {
  const sections = await getCompleteSwapHistory(accounts);
  return sections
    .flatMap(section => section.data)
    .filter(isAnchored)
    .find(operation => operation.swapId === swapId);
}

function buildSwapStatusRequest({
  provider,
  swapId,
  senderOperation,
}: {
  provider: string;
  swapId: string;
  senderOperation: { id: OperationId; hash: string } | undefined;
}): SwapStatusRequest {
  const requiresOperationId = swapProviderRequiresOperationId(provider);
  // @ts-expect-error FIXME LIVE-44806 string types harness
  return {
    provider,
    swapId,
    transactionId: requiresOperationId ? senderOperation?.hash : undefined,
    ...(requiresOperationId && senderOperation ? { operationId: senderOperation.id } : {}),
  };
}

async function fetchTransactionStatusSafely(
  request: SwapStatusRequest,
  network: string | undefined,
): Promise<SwapStatus | undefined> {
  try {
    return await fetchTransactionSwapStatus(request, network);
  } catch {
    return undefined;
  }
}

function mapSwapOperation(
  swapOperation: AnchoredSwapOperation | undefined,
): Partial<GetTransactionStatusResponse> {
  if (!swapOperation) return {};
  const receivedAmount = swapOperation.finalAmount?.isGreaterThan(0)
    ? swapOperation.finalAmount
    : swapOperation.toAmount;
  const createdAt = getOperationCreatedAt(swapOperation.operation.date);

  return {
    fromAccountId: swapOperation.fromAccount.id,
    toAccountId: swapOperation.toAccount.id,
    sentAmount: swapOperation.fromAmount.absoluteValue().toFixed(),
    receivedAmount: receivedAmount.toFixed(),
    feesAmount: getFeesAmount(swapOperation),
    payoutFeesAmount: swapOperation.payoutFeesAmount,
    operationHash: swapOperation.operation.hash,
    createdAt,
  };
}

/**
 * The fee of an operation the sender did not make (a perps withdraw payout) is not the sender's:
 * the swap history entry carries its fees instead.
 */
function getFeesAmount({
  fromAccount,
  operation,
  feesAmount,
}: AnchoredSwapOperation): string | undefined {
  const senderOperations = [...fromAccount.operations, ...fromAccount.pendingOperations];
  const isSenderOperation = senderOperations.some(o => o.id === operation.id);
  if (isSenderOperation) return operation.fee?.toFixed();
  return feesAmount;
}

function getOperationCreatedAt(operationDate: Operation["date"]): number | undefined {
  if (operationDate instanceof Date) return operationDate.getTime();
  if (typeof operationDate === "number") return operationDate;
  return undefined;
}
