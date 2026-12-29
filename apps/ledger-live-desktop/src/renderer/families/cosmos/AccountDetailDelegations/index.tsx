import React from "react";
import { isStakingAccount, type StakingAccount, type TokenAccount } from "@ledgerhq/types-live";
import type { CosmosAccount } from "@ledgerhq/live-common/families/cosmos/types";
import { getCurrencyConfiguration } from "@ledgerhq/live-common/config/index";
import { AccountDelegations } from "@features/flow-account-detail-delegations";
import { useCosmosDelegationsViewModel } from "./useCosmosDelegationsViewModel";
import { useCosmosUndelegationsViewModel } from "./useCosmosUndelegationsViewModel";

const CosmosUndelegations = ({ account }: { account: CosmosAccount & StakingAccount }) => {
  const props = useCosmosUndelegationsViewModel(account);
  return props ? <AccountDelegations {...props} /> : null;
};

const CosmosDelegations = ({ account }: { account: CosmosAccount & StakingAccount }) => (
  <>
    <AccountDelegations {...useCosmosDelegationsViewModel(account)} />
    <CosmosUndelegations account={account} />
  </>
);

const AccountDetailDelegations = ({ account }: { account: CosmosAccount | TokenAccount }) => {
  if (account.type !== "Account" || !isStakingAccount(account)) return null;

  const coinConfig = getCurrencyConfiguration(account.currency.id);
  if ("disableDelegation" in coinConfig && coinConfig.disableDelegation === true) return null;

  return <CosmosDelegations account={account} />;
};

export default AccountDetailDelegations;
