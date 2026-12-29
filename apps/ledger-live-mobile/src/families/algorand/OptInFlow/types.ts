import { Transaction, TransactionStatus } from "@ledgerhq/live-common/families/algorand/types";
import type { DeviceModelId } from "@ledgerhq/devices";
import type { Device } from "@ledgerhq/live-common/hw/actions/types";
import type { Operation, AccountId, AnyAccountId } from "@ledgerhq/types-live";
import { ScreenName } from "~/const";

export type AlgorandOptInFlowParamList = {
  [ScreenName.AlgorandOptInSelectToken]: {
    accountId: AnyAccountId;
  };
  [ScreenName.AlgorandOptInSelectDevice]: {
    accountId: AnyAccountId;
    parentId?: AccountId;
    transaction?: Transaction | null;
    status?: TransactionStatus;
  };
  [ScreenName.AlgorandOptInConnectDevice]: {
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
  [ScreenName.AlgorandOptInSummary]: {
    accountId: AnyAccountId;
    deviceId: string;
    modelId: DeviceModelId;
    wired: boolean;
    transaction: Transaction;
    status: TransactionStatus;
  };
  [ScreenName.AlgorandOptInValidationError]: {
    accountId: AnyAccountId;
    deviceId: string;
    transaction: Transaction;
    error: Error;
  };
  [ScreenName.AlgorandOptInValidationSuccess]: {
    accountId: AnyAccountId;
    deviceId: string;
    transaction: Transaction;
    result: Operation;
  };
};
