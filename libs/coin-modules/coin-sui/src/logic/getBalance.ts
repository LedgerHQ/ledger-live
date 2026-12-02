import { Balance } from "@ledgerhq/coin-module-framework/api/types";
import { getDelegatedStakes, getAllBalancesCached } from "../network";
import { toStakes, toSuiAsset } from "../network/sdk";
import type { SuiResolvedContext } from "../config";

export async function getBalance(context: SuiResolvedContext, address: string): Promise<Balance[]> {
  const [native, staking] = await Promise.all([
    getNativeBalance(context, address),
    getStakingBalances(context, address),
  ]);
  return [...native, ...staking];
}

const getNativeBalance = async (
  context: SuiResolvedContext,
  address: string,
): Promise<Balance[]> => {
  const balances = await getAllBalancesCached(context, address);
  return balances.length
    ? balances.map(({ coinType, totalBalance }) => ({
        value: BigInt(totalBalance),
        asset: toSuiAsset(coinType),
      }))
    : [{ value: 0n, asset: { type: "native" } }];
};

const getStakingBalances = (context: SuiResolvedContext, address: string): Promise<Balance[]> =>
  getDelegatedStakes(context, address).then(delegations =>
    delegations
      .flatMap(d => toStakes(address, d))
      .map(stake => ({
        value: stake.amount,
        asset: stake.asset,
        stake: stake,
      })),
  );
