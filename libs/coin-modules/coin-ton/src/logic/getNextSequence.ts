import type { TonCoinConfig, TonContext } from "../config";
import { fetchWallet } from "../network";

export async function nextSequenceWith(config: TonCoinConfig, address: string): Promise<bigint> {
  const { seqno } = await fetchWallet(config, address);
  return BigInt(seqno ?? 0);
}

export async function getNextSequence(context: TonContext, address: string): Promise<bigint> {
  return nextSequenceWith(await context.config(), address);
}
