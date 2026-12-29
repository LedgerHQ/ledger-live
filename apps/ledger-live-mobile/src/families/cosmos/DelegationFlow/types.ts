import type {
  CosmosValidatorItem,
  Transaction,
  TransactionStatus,
} from "@ledgerhq/live-common/families/cosmos/types";
import type { Operation, AccountId, AnyAccountId } from "@ledgerhq/types-live";
import type { Device } from "@ledgerhq/live-common/hw/actions/types";
import { ParamListBase, RouteProp } from "@react-navigation/native";
import BigNumber from "bignumber.js";
import { ScreenName } from "~/const";

export type CosmosDelegationFlowParamList = {
  [ScreenName.CosmosDelegationStarted]: {
    accountId: AnyAccountId;
    source?: RouteProp<ParamListBase, ScreenName>;
  };
  [ScreenName.CosmosDelegationValidator]: {
    accountId: AnyAccountId;
    validator?: CosmosValidatorItem;
    transaction?: Transaction;
    fromSelectAmount?: boolean;
    source?: RouteProp<ParamListBase, ScreenName>;
    skipStartedStep?: boolean;
  };
  [ScreenName.CosmosDelegationValidatorSelect]: {
    accountId: AnyAccountId;
    validator?: CosmosValidatorItem;
    transaction?: Transaction;
    fromSelectAmount?: boolean;
    source?: RouteProp<ParamListBase, ScreenName>;
  };
  [ScreenName.CosmosDelegationAmount]: {
    accountId: AnyAccountId;
    transaction: Transaction;
    status: TransactionStatus;
    validator: CosmosValidatorItem | undefined;
    validatorSrc?: CosmosValidatorItem;
    min?: BigNumber;
    max?: BigNumber;
    value?: BigNumber;
    redelegatedBalance?: BigNumber;
    mode?: string;
    nextScreen: ScreenName.CosmosDelegationValidator;
    source?: RouteProp<ParamListBase, ScreenName>;
  };
  [ScreenName.CosmosDelegationSelectDevice]: {
    accountId: AnyAccountId;
    parentId?: AccountId;
    transaction?: Transaction;
    status?: TransactionStatus;
    validatorName?: CosmosValidatorItem["name"];
    source?: RouteProp<ParamListBase, ScreenName>;
  };
  [ScreenName.CosmosDelegationConnectDevice]: {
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
  [ScreenName.CosmosDelegationValidationError]: {
    accountId: AnyAccountId;
    deviceId: string;
    transaction: Transaction;
    error: Error;
    source?: RouteProp<ParamListBase, ScreenName>;
  };
  [ScreenName.CosmosDelegationValidationSuccess]: {
    accountId: AnyAccountId;
    deviceId: string;
    transaction: Transaction;
    result: Operation;
    validatorName?: CosmosValidatorItem["name"];
    source?: RouteProp<ParamListBase, ScreenName>;
  };
};
