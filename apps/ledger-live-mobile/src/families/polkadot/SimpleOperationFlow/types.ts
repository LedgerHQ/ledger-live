import type { Transaction, TransactionStatus } from "@ledgerhq/live-common/families/polkadot/types";
import type { Device } from "@ledgerhq/live-common/hw/actions/types";
import type { Operation, AccountId, AnyAccountId } from "@ledgerhq/types-live";
import { ScreenName } from "~/const";

export type PolkadotSimpleOperationFlowParamList = {
  [ScreenName.PolkadotSimpleOperationStarted]: {
    transaction?: Transaction | null;
    mode: "chill" | "withdrawUnbonded" | "setController";
    accountId?: AnyAccountId;
  };
  [ScreenName.PolkadotSimpleOperationSelectDevice]: {
    accountId: AnyAccountId;
    parentId?: AccountId;
    mode: "chill" | "withdrawUnbonded" | "setController";
    transaction?: Transaction | null;
    status?: TransactionStatus;
  };
  [ScreenName.PolkadotSimpleOperationConnectDevice]: {
    device: Device;
    accountId: AnyAccountId;
    mode: "chill" | "withdrawUnbonded" | "setController";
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
  [ScreenName.PolkadotSimpleOperationValidationSuccess]: {
    accountId: AnyAccountId;
    mode: "chill" | "withdrawUnbonded" | "setController";
    deviceId: string;
    transaction: Transaction;
    result: Operation;
  };
  [ScreenName.PolkadotSimpleOperationValidationError]: {
    accountId: AnyAccountId;
    mode: "chill" | "withdrawUnbonded" | "setController";
    deviceId: string;
    transaction: Transaction;
    error: Error;
  };
};
