import React from "react";
import type { TokenAccount } from "@ledgerhq/types-live";
import type { CardanoAccount } from "@ledgerhq/live-common/families/cardano/types";
import { AccountDelegations } from "@features/flow-account-detail-delegations";
import { useCardanoDelegationsViewModel } from "./useCardanoDelegationsViewModel";
import { useCardanoVoteDelegationViewModel } from "./useCardanoVoteDelegationViewModel";

const CardanoVoteDelegation = ({ account }: { account: CardanoAccount }) => {
  const props = useCardanoVoteDelegationViewModel(account);
  return props ? <AccountDelegations {...props} /> : null;
};

const CardanoDelegations = ({ account }: { account: CardanoAccount }) => (
  <>
    <AccountDelegations {...useCardanoDelegationsViewModel(account)} />
    <CardanoVoteDelegation account={account} />
  </>
);

const AccountDetailDelegations = ({ account }: { account: CardanoAccount | TokenAccount }) =>
  account.type === "Account" && account.cardanoResources ? (
    <CardanoDelegations account={account} />
  ) : null;

export default AccountDetailDelegations;
