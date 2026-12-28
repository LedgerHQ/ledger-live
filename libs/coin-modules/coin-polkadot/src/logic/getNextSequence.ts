import type { PolkadotCoinConfig } from "../config";
import polkadotAPI from "../network";

export async function getNextSequence(
  config: PolkadotCoinConfig,
  currencyId: string,
  address: string,
): Promise<bigint> {
  return BigInt((await polkadotAPI.getBalances(config, address, currencyId)).nonce);
}
