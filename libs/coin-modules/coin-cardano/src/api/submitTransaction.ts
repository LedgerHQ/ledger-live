import network from "@ledgerhq/live-network/network";
import type { CardanoCoinConfig } from "../config";

export async function submitTransaction({
  transaction,
  config,
}: {
  transaction: string;
  config: CardanoCoinConfig;
}): Promise<{ hash: string }> {
  const res = await network({
    method: "POST",
    url: `${config.api.url}/v1/transaction/submit`,
    data: {
      transaction: transaction,
    },
  });
  return res.data.transaction;
}

/**
 * Whether the network refused the transaction, as opposed to a timeout or a backend failure, after
 * which it may still be accepted. Matches the message: the apps wrap the error and keep only that.
 */
export const isTransactionRejected = (error: Error): boolean =>
  error.message.includes("tx submission failed");
