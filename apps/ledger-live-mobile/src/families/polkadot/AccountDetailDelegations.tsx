import React from "react";
import type { Account, AccountLike } from "@ledgerhq/types-live";
import type { PolkadotAccount } from "@ledgerhq/live-common/families/polkadot/types";
import { AccountDelegations } from "@features/flow-account-detail-delegations";
import { usePolkadotNominationsViewModel } from "./usePolkadotNominationsViewModel";
import { usePolkadotUnbondingsViewModel } from "./usePolkadotUnbondingsViewModel";

const PolkadotUnbondings = ({ account }: Readonly<{ account: PolkadotAccount }>) => {
  const props = usePolkadotUnbondingsViewModel(account);
  return props ? <AccountDelegations {...props} /> : null;
};

const PolkadotStaking = ({ account }: Readonly<{ account: PolkadotAccount }>) => {
  const { props, isUnsupported } = usePolkadotNominationsViewModel(account);
  return (
    <>
      <AccountDelegations {...props} />
      {isUnsupported ? null : <PolkadotUnbondings account={account} />}
    </>
  );
};

const AccountDetailDelegations = ({
  account,
}: Readonly<{ account: AccountLike; parentAccount?: Account }>) =>
  account.type === "Account" && (account as PolkadotAccount).polkadotResources ? (
    <PolkadotStaking account={account as PolkadotAccount} />
  ) : null;

export default AccountDetailDelegations;
