import type { BlockInfo } from "@ledgerhq/coin-module-framework/api/types";
import type { ZcashContext } from "../config";
import { fetchCurrentBlock } from "../network/explorer";

/**
 * The explorer's current chain tip: the same source the bridge's transparent
 * sync reads its height from (`bridge/sync.ts`, `explorer.getCurrentBlock()`).
 */
export async function lastBlock(context: ZcashContext, currencyId: string): Promise<BlockInfo> {
  const block = await fetchCurrentBlock(await context.config(currencyId), currencyId);
  if (!block) throw new Error("the explorer returned no current block");
  return { height: block.height, hash: block.hash, time: new Date(block.time) };
}
