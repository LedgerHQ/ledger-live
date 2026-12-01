import { BlockInfo } from "@ledgerhq/coin-module-framework/api/types";
import { getLastBlock } from "../network/sdk";
import type { SuiResolvedContext } from "../config";

export async function lastBlock(ctx: SuiResolvedContext): Promise<BlockInfo> {
  const { digest, sequenceNumber, timestampMs } = await getLastBlock(ctx);

  return {
    height: Number(sequenceNumber),
    hash: digest,
    time: new Date(parseInt(timestampMs)),
  };
}
