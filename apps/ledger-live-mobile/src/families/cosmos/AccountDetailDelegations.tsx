import React from "react";
import {
  isStakingAccount,
  type Account,
  type AccountLike,
  type StakingAccount,
} from "@ledgerhq/types-live";
import type { CosmosAccount } from "@ledgerhq/live-common/families/cosmos/types";
import { getCurrencyConfiguration } from "@ledgerhq/live-common/config/index";
import { AccountDelegations } from "@features/flow-account-detail-delegations";
import { useCosmosDelegationsViewModel } from "./useCosmosDelegationsViewModel";
import { useCosmosUndelegationsViewModel } from "./useCosmosUndelegationsViewModel";

const CosmosUndelegations = ({
  account,
}: Readonly<{ account: CosmosAccount & StakingAccount }>) => {
  const props = useCosmosUndelegationsViewModel(account);
  return props ? <AccountDelegations {...props} /> : null;
};

const CosmosDelegations = ({ account }: Readonly<{ account: CosmosAccount & StakingAccount }>) => {
  const props = useCosmosDelegationsViewModel(account);
  return (
    <>
      <AccountDelegations {...props} />
      <CosmosUndelegations account={account} />
    </>
  );
};

const AccountDetailDelegations = ({
  account,
}: Readonly<{ account: AccountLike; parentAccount?: Account }>) => {
  if (account.type !== "Account" || !isStakingAccount(account)) return null;

  const coinConfig = getCurrencyConfiguration(account.currency.id);
  if ("disableDelegation" in coinConfig && coinConfig.disableDelegation === true) return null;

  return <CosmosDelegations account={account as CosmosAccount & StakingAccount} />;
};

export default AccountDetailDelegations;
