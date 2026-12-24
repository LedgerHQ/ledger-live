import type { Transaction, TransactionStatus } from "@ledgerhq/live-common/families/cardano/types";
import type { Operation, AccountId, AnyAccountId } from "@ledgerhq/types-live";
import type { Device } from "@ledgerhq/live-common/hw/actions/types";
import type { StakePool } from "@ledgerhq/live-common/families/cardano/staking";
import { ScreenName } from "~/const";

export type CardanoDelegationFlowParamList = {
  [ScreenName.CardanoDelegationStarted]: {
    accountId: AnyAccountId;
  };
  [ScreenName.CardanoDelegationSummary]: {
    accountId: AnyAccountId;
    pool?: StakePool;
    transaction?: Transaction;
    skipStartedStep?: boolean;
  };
  [ScreenName.CardanoDelegationPoolSelect]: {
    accountId: AnyAccountId;
    pool?: StakePool;
    transaction?: Transaction;
  };
  [ScreenName.CardanoDelegationSelectDevice]: {
    accountId: AnyAccountId;
    parentId?: AccountId;
    transaction?: Transaction;
    status?: TransactionStatus;
  };
  [ScreenName.CardanoDelegationConnectDevice]: {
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
  [ScreenName.CardanoDelegationValidationError]: {
    accountId: AnyAccountId;
    deviceId: string;
    transaction: Transaction;
    error: Error;
  };
  [ScreenName.CardanoDelegationValidationSuccess]: {
    accountId: AnyAccountId;
    deviceId: string;
    transaction: Transaction;
    result: Operation;
  };
};
