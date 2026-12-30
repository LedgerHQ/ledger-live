import { Transaction, TransactionStatus } from "@ledgerhq/live-common/families/celo/types";
import type { Device } from "@ledgerhq/live-common/hw/actions/types";
import type { Operation, AccountId, AnyAccountId } from "@ledgerhq/types-live";
import { ScreenName } from "~/const";

export type CeloWithdrawFlowParamList = {
  [ScreenName.CeloWithdrawAmount]: {
    accountId: AnyAccountId;
    transaction: Transaction;
    amount?: number;
  };
  [ScreenName.CeloWithdrawSelectDevice]: {
    accountId: AnyAccountId;
    parentId?: AccountId;
    transaction?: Transaction | null;
    status?: TransactionStatus;
  };
  [ScreenName.CeloWithdrawConnectDevice]: {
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
  [ScreenName.CeloWithdrawValidationSuccess]: {
    accountId: AnyAccountId;
    deviceId: string;
    transaction: Transaction;
    result: Operation;
  };
  [ScreenName.CeloWithdrawValidationError]: {
    accountId: AnyAccountId;
    deviceId: string;
    transaction: Transaction;
    error: Error;
  };
};
