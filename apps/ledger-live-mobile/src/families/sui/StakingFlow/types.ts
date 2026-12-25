import BigNumber from "bignumber.js";
import type {
  SuiValidator,
  Transaction,
  TransactionStatus,
} from "@ledgerhq/live-common/families/sui/types";
import type { Operation, AccountId, AnyAccountId } from "@ledgerhq/types-live";
import type { Device } from "@ledgerhq/live-common/hw/actions/types";
import { ScreenName } from "~/const";
import { ParamListBase, RouteProp } from "@react-navigation/native";

export type SuiStakingFlowParamList = {
  [ScreenName.SuiStakingValidator]: {
    accountId: AnyAccountId;
    validator?: SuiValidator;
    transaction?: Transaction;
    fromSelectAmount?: boolean;
    source?: RouteProp<ParamListBase, ScreenName>;
    skipStartedStep?: boolean;
  };
  [ScreenName.SuiStakingValidatorSelect]: {
    accountId: AnyAccountId;
    transaction?: Transaction;
    validator?: SuiValidator;
    source?: RouteProp<ParamListBase, ScreenName>;
  };
  [ScreenName.SuiStakingAmount]: {
    accountId: AnyAccountId;
    transaction: Transaction;
    max?: BigNumber;
    value?: BigNumber;
    nextScreen: string;
    updateTransaction?: (updater: (arg0: Transaction) => Transaction) => void;
    bridgePending?: boolean;
    status?: TransactionStatus;
    validator: SuiValidator;
    source?: RouteProp<ParamListBase, ScreenName>;
  };
  [ScreenName.SuiStakingSelectDevice]: {
    accountId: AnyAccountId;
    parentId?: AccountId;
    transaction?: Transaction;
    status?: TransactionStatus;
    source?: RouteProp<ParamListBase, ScreenName>;
  };
  [ScreenName.SuiStakingConnectDevice]: {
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
  [ScreenName.SuiStakingValidationError]: {
    accountId: AnyAccountId;
    transaction: Transaction;
    error: Error;
    source?: RouteProp<ParamListBase, ScreenName>;
  };
  [ScreenName.SuiStakingValidationSuccess]: {
    accountId: AnyAccountId;
    result: Operation;
    transaction: Transaction;
    source?: RouteProp<ParamListBase, ScreenName>;
  };
};
