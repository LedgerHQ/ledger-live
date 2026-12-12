import type { BlockInfo } from "@ledgerhq/coin-module-framework/api/index";
import type { ChainAPI } from "../network";

export async function lastBlock(api: ChainAPI): Promise<BlockInfo> {
  const {
    context: { slot },
    value: { blockhash },
  } = await api.getLatestBlockhashAndContext();
  const blockTime = await api.getBlockTime(slot);

  return {
    height: slot,
    hash: blockhash,
    time: blockTime ? new Date(blockTime * 1000) : new Date(),
  };
}
