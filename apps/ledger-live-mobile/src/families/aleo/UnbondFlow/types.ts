import type { Operation, AccountId, AnyAccountId } from "@ledgerhq/types-live";
import type { Transaction, TransactionStatus } from "@ledgerhq/live-common/families/aleo/types";
import type { Device } from "@ledgerhq/live-common/hw/actions/types";
import type { ParamListBase, RouteProp } from "@react-navigation/native";
import { ScreenName } from "~/const";

export type AleoUnbondFlowParamList = {
  [ScreenName.AleoUnbondAmount]: {
    accountId: AnyAccountId;
    parentId?: AccountId;
    source?: RouteProp<ParamListBase, ScreenName>;
  };
  [ScreenName.AleoUnbondSelectDevice]: {
    accountId: AnyAccountId;
    parentId?: AccountId;
    transaction?: Transaction;
    status?: TransactionStatus;
    source?: RouteProp<ParamListBase, ScreenName>;
  };
  [ScreenName.AleoUnbondConnectDevice]: {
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
  };
  [ScreenName.AleoUnbondValidationSuccess]: {
    accountId: AnyAccountId;
    parentId?: AccountId;
    transaction: Transaction;
    result: Operation;
    source?: RouteProp<ParamListBase, ScreenName>;
  };
  [ScreenName.AleoUnbondValidationError]: {
    accountId: AnyAccountId;
    parentId?: AccountId;
    error: Error;
  };
};
