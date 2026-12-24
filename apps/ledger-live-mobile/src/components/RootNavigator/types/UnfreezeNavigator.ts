import type { Transaction, TransactionStatus } from "@ledgerhq/live-common/generated/types";
import type { Device } from "@ledgerhq/types-devices";
import type { Operation, AccountId, AnyAccountId } from "@ledgerhq/types-live";
import { ScreenName } from "~/const";

export type UnfreezeNavigatorParamList = {
  [ScreenName.UnfreezeAmount]: {
    accountId: AnyAccountId;
    parentId?: AccountId;
    transaction: Transaction;
  };
  [ScreenName.UnfreezeSelectDevice]: object;
  [ScreenName.UnfreezeConnectDevice]: {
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
  };
  [ScreenName.UnfreezeValidationSuccess]: {
    accountId: AnyAccountId;
    parentId?: AccountId;
    deviceId: string;
    transaction: Transaction;
    result: Operation;
  };
  [ScreenName.UnfreezeValidationError]: {
    accountId: AnyAccountId;
    parentId?: AccountId;
    deviceId: string;
    transaction: Transaction;
    error: Error;
  };
};
