import { useEffect, useState } from "react";
import BigNumber from "bignumber.js";
import type { AgentIntentSendOperation } from "@domain/entity-agent-intent";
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

type Estimate = Readonly<{ account: Account; operation: AgentIntentSendOperation; fee: string }>;

export function useAgentIntentEstimatedFee(
  account: Account | undefined,
  operation: AgentIntentSendOperation | undefined,
): string | undefined {
  const [estimate, setEstimate] = useState<Estimate>();

  useEffect(() => {
    if (!account || !operation) return;
    let isCurrent = true;
    estimateSendFee(account, operation).then(
      fee => {
        if (isCurrent) setEstimate({ account, operation, fee });
      },
      () => undefined,
    );
    return () => {
      isCurrent = false;
    };
  }, [account, operation]);

  const isForThisSend = estimate?.account.id === account?.id && estimate?.operation === operation;
  return isForThisSend ? estimate?.fee : undefined;
}
