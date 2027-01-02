import type { Page, Reward } from "@ledgerhq/coin-module-framework/api/types";
import network from "@ledgerhq/live-network";
import type { HederaCoinConfig, HederaMirrorTransactionsResponse } from "../types";
import { resolveConfig } from "./utils";

/**
 * Fetch staking rewards for a given Hedera account.
 */
export async function getRewards({
  configOrCurrencyId,
  address,
  cursor,
}: {
  configOrCurrencyId: HederaCoinConfig | string;
  address: string;
  cursor: string | undefined;
}): Promise<Page<Reward>> {
  const { apiUrls } = resolveConfig(configOrCurrencyId);
  const params = new URLSearchParams({ "account.id": address, limit: "100", order: "desc" });
  if (cursor) params.append("timestamp", `lt:${cursor}`);

  const { data } = await network<HederaMirrorTransactionsResponse>({
    method: "GET",
    url: `${apiUrls.mirrorNode}/api/v1/transactions?${params.toString()}`,
  });

  // The mirror node can return an empty time window with a continuation link.
  // Read its cursor rather than walking additional windows or dropping older history.
  const next = data.links.next ? rewardContinuation(data.links.next, cursor) : undefined;

  const items = data.transactions.reduce<Reward[]>((acc, tx) => {
    const reward = tx.staking_reward_transfers.find(r => r.account === address);
    if (!reward) return acc;

    const timestamp = new Date(Number.parseInt(tx.consensus_timestamp.split(".")[0], 10) * 1000);

    acc.push({
      stake: address,
      asset: { type: "native" },
      amount: BigInt(reward.amount),
      receivedAt: timestamp,
      transactionHash: tx.transaction_hash,
    });

    return acc;
  }, []);

  return { items, ...(next && { next }) };
}

function rewardContinuation(nextPath: string, cursor: string | undefined): string {
  const nextTimestamp = new URL(nextPath, "https://mirror.invalid").searchParams
    .getAll("timestamp")
    .find(timestamp => timestamp.startsWith("lt:"))
    ?.slice(3);

  if (!nextTimestamp || !/^\d+\.\d{1,9}$/.test(nextTimestamp)) {
    throw new Error("Hedera mirror returned an invalid rewards continuation");
  }
  if (cursor && /^\d+\.\d{1,9}$/.test(cursor)) {
    const toNanos = (timestamp: string) => BigInt(timestamp.replace(/\.(\d+)$/, (_, nanos: string) => nanos.padEnd(9, "0")));
    if (toNanos(nextTimestamp) >= toNanos(cursor)) {
      throw new Error("Hedera mirror returned a non-advancing rewards continuation");
    }
  }
  return nextTimestamp;
}
