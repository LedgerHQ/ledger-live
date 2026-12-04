import React from "react";
import {
  AccountDelegations,
  type AccountDelegationsProps,
} from "@features/flow-account-detail-delegations";

export function AccountDetailDelegationsView(props: AccountDelegationsProps) {
  return <AccountDelegations {...props} />;
}
