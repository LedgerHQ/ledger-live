import invariant from "invariant";
import React from "react";
import type { Transaction, NearAccount } from "@ledgerhq/live-common/families/near/types";
import { getMaxAmount } from "@ledgerhq/live-common/families/near/logic";
import { useAccountBridge } from "@ledgerhq/live-common/bridge/useAccountBridge";
import useBridgeTransaction from "@ledgerhq/live-common/bridge/useBridgeTransaction";
import SelectAmount from "../shared/02-SelectAmount";
import { ScreenName } from "~/const";
import type { BaseComposite, StackNavigatorProps } from "~/components/RootNavigator/types/helpers";
import type { NearStakingFlowParamList } from "./types";
import { useAccountScreen } from "LLM/hooks/useAccountScreen";

type Props = BaseComposite<
  StackNavigatorProps<NearStakingFlowParamList, ScreenName.NearStakingAmount>
>;

function StakingAmount({ navigation, route }: Props) {
  const { account } = useAccountScreen(route);
  invariant(account, "account required");
  const bridge = useAccountBridge<Transaction>(account, undefined);
  const {
    transaction: bridgeTransaction,
    updateTransaction,
    status,
    bridgePending,
  } = useBridgeTransaction(bridge, () => ({
    account,
    transaction: route.params.transaction,
  }));
  const transaction = bridgeTransaction as Transaction;
  const newRoute = {
    ...route,
    params: {
      ...route.params,
      transaction,
      max: getMaxAmount(account as NearAccount, transaction, transaction?.fees),
      value: route.params.value ?? transaction.amount,
      updateTransaction,
      status,
      bridgePending,
    },
  };
  return <SelectAmount navigation={navigation} route={newRoute} />;
}

export default StakingAmount;
