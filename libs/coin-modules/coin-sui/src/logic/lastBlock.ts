import { BlockInfo } from "@ledgerhq/coin-module-framework/api/types";
import { getLastBlock } from "../network/sdk";
import type { SuiResolvedContext } from "../config";

export async function lastBlock(context: SuiResolvedContext): Promise<BlockInfo> {
  const { digest, sequenceNumber, timestampMs } = await getLastBlock(context);

  return {
    height: Number(sequenceNumber),
    hash: digest,
    time: new Date(parseInt(timestampMs)),
  };
}
