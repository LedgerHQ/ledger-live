import network from "@ledgerhq/live-network/network";
import type { CardanoCoinConfig } from "../config";
import { APITransaction } from "./api-types";

async function fetchTransactionsPage(
  config: CardanoCoinConfig,
  paymentKeys: Array<string>,
  pageNo: number,
  blockHeight: number,
): Promise<{
  pageNo: number;
  limit?: unknown;
  blockHeight: number;
  transactions: Array<APITransaction>;
}> {
  const res = await network({
    method: "POST",
    url: `${config.api.url}/v1/transaction`,
    data: {
      paymentKeys,
      pageNo,
      blockHeight,
    },
  });
  return res.data;
}

function getPageLimit(limit: unknown, pageNo: number): number {
  const isDecimalString = typeof limit === "string" && /^\d+$/.test(limit);
  const value = typeof limit === "number" || isDecimalString ? Number(limit) : Number.NaN;
  if (!Number.isSafeInteger(value) || value <= 0) {
    const raw =
      typeof limit === "number" ? String(limit) : (JSON.stringify(limit) ?? String(limit));
    throw new Error(`Cardano transaction page ${pageNo} has an invalid limit: ${raw}`);
  }
  return value;
}

/** Fetches every `/v1/transaction` page; shared by account sync and the CoinModule API. */
export async function getAllTransactionsByKeys(
  config: CardanoCoinConfig,
  paymentKeys: Array<string>,
  blockHeight: number,
): Promise<{
  transactions: Array<APITransaction>;
  blockHeight: number;
}> {
  const transactions: Array<APITransaction> = [];
  let latestBlockHeight = 0;
  let pageNo = 1;

  for (;;) {
    const res = await fetchTransactionsPage(config, paymentKeys, pageNo, blockHeight);
    const limit = getPageLimit(res.limit, pageNo);
    transactions.push(...res.transactions);
    latestBlockHeight = Math.max(res.blockHeight, latestBlockHeight);
    const isLastPage = res.transactions.length < limit;
    if (isLastPage) break;
    pageNo += 1;
  }

  return { transactions, blockHeight: latestBlockHeight };
}
