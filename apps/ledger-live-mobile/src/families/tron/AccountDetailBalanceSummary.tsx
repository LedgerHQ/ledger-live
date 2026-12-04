import React from "react";
import type { AccountLike } from "@ledgerhq/types-live";
import { useSelector } from "~/context/hooks";
import { discreetModeSelector } from "~/reducers/settings";
import { fromCoinUI } from "../coinUI/coinUIGlue";

const TronBalanceSummary = fromCoinUI<{ discreetMode: boolean }>(
  "tron",
  coinUI => coinUI.accountDetail?.BalanceSummary,
);

const AccountDetailBalanceSummary = ({ account }: Readonly<{ account: AccountLike }>) => {
  const discreetMode = useSelector(discreetModeSelector);
  return <TronBalanceSummary account={account} discreetMode={discreetMode} />;
};

export default AccountDetailBalanceSummary;
