import { hexToU8a } from "@polkadot/util";
import type { PolkadotContext } from "../config";
import polkadotAPI from "../network";
import { parseCraftedTransaction, signExtrinsic } from "./signTransaction";

export async function combine(
  context: PolkadotContext,
  tx: string,
  signatures: string[],
  currencyId: string,
): Promise<string> {
  if (signatures.length !== 1 || !signatures[0]) {
    throw new Error("combine expects exactly one signature");
  }
  const config = await context.config();
  const { unsigned } = parseCraftedTransaction(tx);
  const { registry } = await polkadotAPI.getRegistry(config, currencyId);
  return signExtrinsic(unsigned, hexToU8a(signatures[0]), registry);
}
