import React from "react";
import { AccountDelegations } from "@features/flow-account-detail-delegations";
import type { CoinUI } from "@features/platform-coin-ui";
import type { TronCoinUIHost } from "../host";
import { useAccountDetailDelegationsViewModel } from "./useAccountDetailDelegationsViewModel";

type Slot = NonNullable<NonNullable<CoinUI["accountDetail"]>["Delegations"]>;

export function createAccountDetailDelegations(host: TronCoinUIHost): Slot {
  return function AccountDetailDelegations(props) {
    const viewProps = useAccountDetailDelegationsViewModel(host, props);
    return viewProps ? <AccountDelegations {...viewProps} /> : null;
  };
}
