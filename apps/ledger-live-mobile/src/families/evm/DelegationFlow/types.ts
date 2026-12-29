import type { Transaction } from "@ledgerhq/live-common/generated/types";
import type { TransactionStatus } from "@ledgerhq/live-common/families/evm/types";
import type { Device } from "@ledgerhq/live-common/hw/actions/types";
import type { StakingValidatorItem } from "@ledgerhq/live-common/families/evm/staking/types";
import type { Operation, AccountId, AnyAccountId } from "@ledgerhq/types-live";
import { ParamListBase, RouteProp } from "@react-navigation/native";
import { ScreenName } from "~/const";

type AccountRouteParams = {
  accountId: AnyAccountId;
  parentId?: AccountId | null;
  source?: RouteProp<ParamListBase, ScreenName>;
};

export type EvmDelegationFlowParamList = {
  [ScreenName.EvmDelegationValidator]: AccountRouteParams;
  [ScreenName.EvmDelegationStarted]: AccountRouteParams;
  [ScreenName.EvmDelegationAmount]: AccountRouteParams & {
    transaction: Transaction;
    validator: StakingValidatorItem;
  };
  [ScreenName.EvmDelegationSelectDevice]: AccountRouteParams & {
    transaction: Transaction;
    status: TransactionStatus;
    validatorName?: StakingValidatorItem["name"];
  };
  [ScreenName.EvmDelegationConnectDevice]: AccountRouteParams & {
    device: Device;
    transaction: Transaction;
    status: TransactionStatus;
    appName?: string;
    onSuccess?: (payload: unknown) => void;
    onError?: (error: Error) => void;
    analyticsPropertyFlow?: string;
    forceSelectDevice?: boolean;
    validatorName?: StakingValidatorItem["name"];
  };
  [ScreenName.EvmDelegationValidationError]: AccountRouteParams & {
    transaction: Transaction;
    error: Error;
  };
  [ScreenName.EvmDelegationValidationSuccess]: AccountRouteParams & {
    transaction: Transaction;
    result: Operation;
    validatorName?: StakingValidatorItem["name"];
  };
  [ScreenName.EvmRedelegationValidator]: AccountRouteParams & {
    validatorSrcAddress: string;
    validatorName?: StakingValidatorItem["name"];
  };
  [ScreenName.EvmRedelegationAmount]: AccountRouteParams & {
    transaction: Transaction;
    validator: StakingValidatorItem;
    validatorSrc?: StakingValidatorItem;
  };
  [ScreenName.EvmRedelegationSelectDevice]: AccountRouteParams & {
    transaction: Transaction;
    status: TransactionStatus;
    validatorName?: StakingValidatorItem["name"];
  };
  [ScreenName.EvmRedelegationConnectDevice]: AccountRouteParams & {
    device: Device;
    transaction: Transaction;
    status: TransactionStatus;
    appName?: string;
    onSuccess?: (payload: unknown) => void;
    onError?: (error: Error) => void;
    analyticsPropertyFlow?: string;
    forceSelectDevice?: boolean;
    validatorName?: StakingValidatorItem["name"];
  };
  [ScreenName.EvmRedelegationValidationError]: AccountRouteParams & {
    transaction: Transaction;
    error: Error;
  };
  [ScreenName.EvmRedelegationValidationSuccess]: AccountRouteParams & {
    transaction: Transaction;
    result: Operation;
    validatorName?: StakingValidatorItem["name"];
  };
};
