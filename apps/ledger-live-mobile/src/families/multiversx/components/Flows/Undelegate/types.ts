import type BigNumber from "bignumber.js";
import type { Operation, AccountId, AnyAccountId } from "@ledgerhq/types-live";
import type { Device } from "@ledgerhq/live-common/hw/actions/types";
import type { Transaction } from "@ledgerhq/live-common/generated/types";
import type {
  MultiversXAccount,
  MultiversXProvider,
  TransactionStatus,
} from "@ledgerhq/live-common/families/multiversx/types";
import type { ScreenName } from "~/const";

export type MultiversXUndelegationFlowParamList = {
  [ScreenName.MultiversXUndelegationAmount]: {
    amount: BigNumber;
    validator: MultiversXProvider;
    account: MultiversXAccount;
    transaction: Transaction;
  };
  [ScreenName.MultiversXUndelegationSelectDevice]: {
    accountId: AnyAccountId;
    parentId?: AccountId;
    transaction?: Transaction;
    status?: TransactionStatus;
  };
  [ScreenName.MultiversXUndelegationConnectDevice]: {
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
  [ScreenName.MultiversXUndelegationValidationError]: {
    accountId: AnyAccountId;
    deviceId: string;
    transaction: Transaction;
    error: Error;
  };
  [ScreenName.MultiversXUndelegationValidationSuccess]: {
    accountId: AnyAccountId;
    deviceId: string;
    transaction: Transaction;
    result: Operation;
  };
};
