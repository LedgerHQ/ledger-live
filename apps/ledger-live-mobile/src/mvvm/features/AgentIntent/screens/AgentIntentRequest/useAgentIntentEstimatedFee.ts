import { useEffect, useMemo, useState } from "react";
import BigNumber from "bignumber.js";
import type { AgentIntentSendOperation } from "@domain/entity-agent-intent";
import { swapFeeGasLimit, type SwapQuote } from "@features/platform-agent-intent/swap";
import { getAccountBridge } from "@ledgerhq/live-common/bridge/index";
import { buildRecipientTransactionPatch } from "@ledgerhq/live-common/bridge/descriptor/send/memo";
import type { Transaction } from "@ledgerhq/live-common/generated/types";
import type { Account, TransactionStatusCommon } from "@ledgerhq/types-live";

function sendTransactionPatch(
  transaction: Transaction,
  { recipient, memo, amount, feeStrategy }: AgentIntentSendOperation,
): Record<string, unknown> {
  return {
    ...buildRecipientTransactionPatch(transaction, {
      address: recipient,
      ...(memo ? { memo: { value: memo } } : {}),
    }),
    amount: new BigNumber(amount),
    ...(feeStrategy ? { feesStrategy: feeStrategy } : {}),
  };
}

function chargedFees(status: TransactionStatusCommon): BigNumber {
  return "totalFees" in status && BigNumber.isBigNumber(status.totalFees)
    ? status.totalFees
    : status.estimatedFees;
}

export async function estimateSendFee(
  account: Account,
  operation: AgentIntentSendOperation,
): Promise<string> {
  const bridge = await getAccountBridge(account);
  const created = bridge.createTransaction(account);
  const transaction = bridge.updateTransaction(created, sendTransactionPatch(created, operation));
  const prepared = await bridge.prepareTransaction(account, transaction);
  const status = await bridge.getTransactionStatus(account, prepared);
  return chargedFees(status).toFixed();
}

export async function estimateSwapFee(
  account: Account,
  sender: string,
  gasLimit: number,
): Promise<string> {
  const bridge = await getAccountBridge(account);
  const transaction = bridge.updateTransaction(bridge.createTransaction(account), {
    recipient: sender,
    amount: new BigNumber(0),
    customGasLimit: new BigNumber(gasLimit),
  });
  const prepared = await bridge.prepareTransaction(account, transaction);
  const status = await bridge.getTransactionStatus(account, prepared);
  return status.estimatedFees.toFixed();
}

type Estimate<Request> = Readonly<{ account: Account; request: Request; fee: string }>;

function useFeeEstimate<Request>(
  account: Account | undefined,
  request: Request | undefined,
  estimate: (account: Account, request: Request) => Promise<string>,
  isSameRequest: (estimated: Request, current: Request) => boolean = Object.is,
): string | undefined {
  const [latest, setLatest] = useState<Estimate<Request>>();

  useEffect(() => {
    if (!account || request === undefined) return;
    let isCurrent = true;
    estimate(account, request).then(
      fee => {
        if (isCurrent) setLatest({ account, request, fee });
      },
      () => undefined,
    );
    return () => {
      isCurrent = false;
    };
  }, [account, request, estimate]);

  const isForThisRequest =
    latest !== undefined &&
    request !== undefined &&
    latest.account.id === account?.id &&
    isSameRequest(latest.request, request);
  return isForThisRequest ? latest.fee : undefined;
}

type SwapFeeRequest = Readonly<{ sender: string; gasLimit: number }>;

const estimateSwapFeeOf = (account: Account, { sender, gasLimit }: SwapFeeRequest) =>
  estimateSwapFee(account, sender, gasLimit);

const isSameSwapFee = (estimated: SwapFeeRequest, current: SwapFeeRequest) =>
  estimated.sender === current.sender && estimated.gasLimit === current.gasLimit;

export function useAgentIntentEstimatedFee(
  account: Account | undefined,
  operation: AgentIntentSendOperation | undefined,
): string | undefined {
  return useFeeEstimate(account, operation, estimateSendFee);
}

export function useAgentIntentEstimatedSwapFee(
  account: Account | undefined,
  sender: string | undefined,
  quote: SwapQuote | undefined,
): string | undefined {
  const request = useMemo(() => {
    const gasLimit = quote && swapFeeGasLimit(quote);
    return sender && gasLimit !== undefined ? { sender, gasLimit } : undefined;
  }, [sender, quote]);
  return useFeeEstimate(account, request, estimateSwapFeeOf, isSameSwapFee);
}
