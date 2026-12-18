import type { Balance } from "@ledgerhq/coin-module-framework/api/types";
import BigNumber from "bignumber.js";
import type { PolkadotCoinConfig } from "../config";
import network from "../network";

export async function getBalance(
  config: PolkadotCoinConfig,
  addr: string,
  currencyId?: string,
): Promise<Balance[]> {
  const balances = await network.getBalances(config, addr, currencyId);
  const total = balances.balance.plus(balances.lockedBalance);
  const value = BigInt(total.toFixed());
  const locked = BigInt(BigNumber.max(0, total.minus(balances.spendableBalance)).toFixed());

  return [
    {
      value,
      ...(locked > 0n ? { locked } : {}),
      asset: { type: "native" },
    },
  ];
}
