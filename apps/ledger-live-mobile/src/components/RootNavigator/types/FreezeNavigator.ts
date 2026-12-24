import { Transaction, TransactionStatus } from "@ledgerhq/live-common/generated/types";
import { Device } from "@ledgerhq/live-common/hw/actions/types";
import { Operation, AccountId, AnyAccountId } from "@ledgerhq/types-live";
import { ScreenName } from "~/const";

export type FreezeNavigatorParamList = {
  [ScreenName.FreezeInfo]:
    | {
        accountId?: AnyAccountId;
        transaction?: Transaction;
      }
    | undefined;
  [ScreenName.FreezeAmount]:
    | {
        accountId?: AnyAccountId;
        transaction?: Transaction;
      }
    | undefined;
  [ScreenName.FreezeSelectDevice]: object;
  [ScreenName.FreezeConnectDevice]: {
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
  [ScreenName.FreezeValidationSuccess]: {
    accountId: AnyAccountId;
    deviceId: string;
    transaction: Transaction;
    result: Operation;
  };
  [ScreenName.FreezeValidationError]: {
    accountId: AnyAccountId;
    deviceId: string;
    transaction: Transaction;
    error: Error;
  };
};
