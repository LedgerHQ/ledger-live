import type { Transaction } from "@ledgerhq/live-common/generated/types";
import type { TransactionStatus } from "@ledgerhq/live-common/families/evm/types";
import type { StakingMappedUnbonding } from "@ledgerhq/live-common/families/evm/staking/types";
import type { Operation, AccountId, AnyAccountId } from "@ledgerhq/types-live";
import type { Device } from "@ledgerhq/live-common/hw/actions/types";
import { ScreenName } from "~/const";

export type EvmWithdrawFlowParamList = {
  [ScreenName.EvmWithdrawConfirmation]: {
    accountId: AnyAccountId;
    parentId?: AccountId | null;
    unbonding: StakingMappedUnbonding;
  };
  [ScreenName.EvmWithdrawSelectDevice]: {
    accountId: AnyAccountId;
    parentId?: AccountId | null;
    transaction: Transaction;
    status: TransactionStatus;
  };
  [ScreenName.EvmWithdrawConnectDevice]: {
    device: Device;
    accountId: AnyAccountId;
    parentId?: AccountId | null;
    transaction: Transaction;
    status: TransactionStatus;
    appName?: string;
    selectDeviceLink?: boolean;
    onSuccess?: (payload: unknown) => void;
    onError?: (error: Error) => void;
    analyticsPropertyFlow?: string;
    forceSelectDevice?: boolean;
  };
  [ScreenName.EvmWithdrawValidationError]: {
    accountId: AnyAccountId;
    deviceId: string;
    transaction: Transaction;
    error: Error;
  };
  [ScreenName.EvmWithdrawValidationSuccess]: {
    accountId: AnyAccountId;
    deviceId: string;
    transaction: Transaction;
    result: Operation;
  };
};
