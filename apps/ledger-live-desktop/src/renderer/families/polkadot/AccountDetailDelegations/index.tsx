import React from "react";
import type { TokenAccount } from "@ledgerhq/types-live";
import type { PolkadotAccount } from "@ledgerhq/live-common/families/polkadot/types";
import { AccountDelegations } from "@features/flow-account-detail-delegations";
import { usePolkadotNominationsViewModel } from "./usePolkadotNominationsViewModel";
import { usePolkadotUnbondingsViewModel } from "./usePolkadotUnbondingsViewModel";

const PolkadotUnbondings = ({ account }: { account: PolkadotAccount }) => {
  const props = usePolkadotUnbondingsViewModel(account);
  return props ? <AccountDelegations {...props} /> : null;
};

const PolkadotStaking = ({ account }: { account: PolkadotAccount }) => {
  const { props, isUnsupported } = usePolkadotNominationsViewModel(account);
  return (
    <>
      <AccountDelegations {...props} />
      {isUnsupported ? null : <PolkadotUnbondings account={account} />}
    </>
  );
};

const AccountDetailDelegations = ({ account }: { account: PolkadotAccount | TokenAccount }) =>
  account.type === "Account" && account.polkadotResources ? (
    <PolkadotStaking account={account} />
  ) : null;

export default AccountDetailDelegations;
