import BigNumber from "bignumber.js";
import type {
  NearValidatorItem,
  Transaction,
  TransactionStatus,
} from "@ledgerhq/live-common/families/near/types";
import type { Operation, AccountId, AnyAccountId } from "@ledgerhq/types-live";
import type { Device } from "@ledgerhq/live-common/hw/actions/types";
import { ScreenName } from "~/const";
import { ParamListBase, RouteProp } from "@react-navigation/native";

export type NearStakingFlowParamList = {
  [ScreenName.NearStakingStarted]: {
    accountId: AnyAccountId;
    source?: RouteProp<ParamListBase, ScreenName>;
  };
  [ScreenName.NearStakingValidator]: {
    accountId: AnyAccountId;
    validator?: NearValidatorItem;
    transaction?: Transaction;
    fromSelectAmount?: boolean;
    source?: RouteProp<ParamListBase, ScreenName>;
    skipStartedStep?: boolean;
  };
  [ScreenName.NearStakingValidatorSelect]: {
    accountId: AnyAccountId;
    transaction?: Transaction;
    validator?: NearValidatorItem;
    source?: RouteProp<ParamListBase, ScreenName>;
  };
  [ScreenName.NearStakingAmount]: {
    accountId: AnyAccountId;
    transaction: Transaction;
    max?: BigNumber;
    value?: BigNumber;
    nextScreen: string;
    updateTransaction?: (updater: (arg0: Transaction) => Transaction) => void;
    bridgePending?: boolean;
    status?: TransactionStatus;
    validator: NearValidatorItem;
    source?: RouteProp<ParamListBase, ScreenName>;
  };
  [ScreenName.NearStakingSelectDevice]: {
    accountId: AnyAccountId;
    parentId?: AccountId;
    transaction?: Transaction;
    status?: TransactionStatus;
    source?: RouteProp<ParamListBase, ScreenName>;
  };
  [ScreenName.NearStakingConnectDevice]: {
    device: Device;
    accountId: AnyAccountId;
    parentId?: AccountId;
    transaction: Transaction;
    status: TransactionStatus;
    appName?: string;
    selectDeviceLink?: boolean;
    onSuccess?: (payload: unknown) => void;
    onError?: (error: Error) => void;
    analyticsPropertyFlow?: string;
    forceSelectDevice?: boolean;
    source?: RouteProp<ParamListBase, ScreenName>;
  };
  [ScreenName.NearStakingValidationError]: {
    accountId: AnyAccountId;
    transaction: Transaction;
    error: Error;
    source?: RouteProp<ParamListBase, ScreenName>;
  };
  [ScreenName.NearStakingValidationSuccess]: {
    accountId: AnyAccountId;
    result: Operation;
    transaction: Transaction;
    source?: RouteProp<ParamListBase, ScreenName>;
  };
};
