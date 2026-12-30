import { Balance } from "@ledgerhq/coin-module-framework/api/index";
import type { CosmosCoinConfig } from "../../config";
import { CosmosAPI } from "../../network/Cosmos";
import { buildStakes, stakePrincipal } from "../staking/toStakes";

/**
 * Native balance plus one stake-carrying balance per delegation/unbonding. `value` = liquid +
 * staked/unbonding principal; `locked` = that principal, so spendable = liquid.
 */
export async function getBalance(
  config: CosmosCoinConfig,
  api: CosmosAPI,
  address: string,
): Promise<Balance[]> {
  const [liquid, positions] = await Promise.all([
    api.getAllBalances(address, config.denom),
    api.getStakingPositions(address, config.denom),
  ]);

  const stakes = buildStakes(address, positions);
  const locked = stakes.reduce((acc, s) => acc + stakePrincipal(s), 0n);

  const native: Balance = {
    value: BigInt(liquid.toFixed()) + locked,
    asset: { type: "native" },
    locked,
  };
  const stakeBalances: Balance[] = stakes.map(stake => ({
    value: stakePrincipal(stake),
    asset: { type: "native" },
    stake,
  }));

  return [native, ...stakeBalances];
}
