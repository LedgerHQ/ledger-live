import type { Operation, AccountId, AnyAccountId } from "@ledgerhq/types-live";
import type { Transaction, TransactionStatus } from "@ledgerhq/live-common/families/stacks/types";
import type { Device } from "@ledgerhq/live-common/hw/actions/types";
import type { ParamListBase, RouteProp } from "@react-navigation/native";
import { ScreenName } from "~/const";

export type StacksStakingFlowParamList = {
  [ScreenName.StacksStakingPool]: {
    accountId: AnyAccountId;
    parentId?: AccountId;
    valAddress?: string;
    numCycles?: number;
    source?: RouteProp<ParamListBase, ScreenName>;
  };
  [ScreenName.StacksStakingAmount]: {
    accountId: AnyAccountId;
    parentId?: AccountId;
    valAddress: string;
    numCycles: number;
    source?: RouteProp<ParamListBase, ScreenName>;
  };
  [ScreenName.StacksStakingSelectDevice]: {
    accountId: AnyAccountId;
    parentId?: AccountId;
    transaction?: Transaction;
    status?: TransactionStatus;
    source?: RouteProp<ParamListBase, ScreenName>;
  };
  [ScreenName.StacksStakingConnectDevice]: {
    device?: Device;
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
  [ScreenName.StacksStakingValidationSuccess]: {
    accountId: AnyAccountId;
    parentId?: AccountId;
    transaction: Transaction;
    result: Operation;
    source?: RouteProp<ParamListBase, ScreenName>;
  };
  [ScreenName.StacksStakingValidationError]: {
    accountId: AnyAccountId;
    parentId?: AccountId;
    error: Error;
  };
};
