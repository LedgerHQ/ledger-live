import { useEffect, useState } from "react";
import BigNumber from "bignumber.js";
import { CosmosAPI } from "@ledgerhq/live-common/families/cosmos/network";
import type { CosmosAccount } from "@ledgerhq/live-common/families/cosmos/types";

export const useDydxUsdcRewards = (account: CosmosAccount) => {
  const [rewards, setRewards] = useState(new BigNumber(0));
  const { freshAddress } = account;
  const currencyId = account.currency.id;

  useEffect(() => {
    if (currencyId !== "dydx") return;
    new CosmosAPI(currencyId).getUsdcRewards(freshAddress).then(setRewards);
  }, [currencyId, freshAddress]);

  return rewards;
};
