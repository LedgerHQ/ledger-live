import BigNumber from "bignumber.js";
import type {
  MappedStake,
  Transaction,
  TransactionStatus,
} from "@ledgerhq/live-common/families/sui/types";
import type { Operation, AccountId, AnyAccountId } from "@ledgerhq/types-live";
import type { Device } from "@ledgerhq/live-common/hw/actions/types";
import { ScreenName } from "~/const";

export type SuiUnstakingFlowParamList = {
  [ScreenName.SuiUnstakingAmount]: {
    accountId: AnyAccountId;
    stakingPosition: MappedStake;
    transaction: Transaction;
    value?: BigNumber;
    max?: BigNumber;
    nextScreen: string;
    updateTransaction?: (updater: (arg0: Transaction) => Transaction) => void;
    bridgePending?: boolean;
    status?: TransactionStatus;
  };
  [ScreenName.SuiUnstakingSelectDevice]: {
    accountId: AnyAccountId;
    parentId?: AccountId;
    transaction?: Transaction;
    status?: TransactionStatus;
  };
  [ScreenName.SuiUnstakingConnectDevice]: {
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
  [ScreenName.SuiUnstakingValidationError]: {
    accountId: AnyAccountId;
    error: Error;
  };
  [ScreenName.SuiUnstakingValidationSuccess]: {
    accountId: AnyAccountId;
    result: Operation;
  };
};
