import { useEffect, useState } from "react";
import BigNumber from "bignumber.js";
import type { AgentIntentSendOperation } from "@domain/entity-agent-intent";
import { getAccountBridge } from "@ledgerhq/live-common/bridge/index";
import type { Account } from "@ledgerhq/types-live";

export async function estimateSendFee(
  account: Account,
  operation: AgentIntentSendOperation,
): Promise<string> {
  const bridge = await getAccountBridge(account);
  const transaction = bridge.updateTransaction(bridge.createTransaction(account), {
    recipient: operation.recipient,
    amount: new BigNumber(operation.amount),
  });
  const prepared = await bridge.prepareTransaction(account, transaction);
  const status = await bridge.getTransactionStatus(account, prepared);
  return status.estimatedFees.toFixed();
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
