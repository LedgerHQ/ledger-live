import {
  Transaction,
  TransactionStatus,
  ValidatorInfo,
} from "@ledgerhq/live-common/families/mina/types";
import { Device } from "@ledgerhq/types-devices";
import { Operation, AccountId, AnyAccountId } from "@ledgerhq/types-live";
import { ScreenName } from "~/const";

export type MinaStakingFlowParamList = {
  [ScreenName.MinaStakingValidator]: {
    accountId: AnyAccountId;
    source?: ScreenName;
  };
  [ScreenName.MinaStakingSummary]: {
    accountId: AnyAccountId;
    validator: ValidatorInfo;
  };
  [ScreenName.MinaStakingSelectDevice]: {
    accountId: AnyAccountId;
    parentId?: AccountId;
    transaction: Transaction;
    status?: TransactionStatus;
  };
  [ScreenName.MinaStakingConnectDevice]: {
    device: Device;
    accountId: AnyAccountId;
    parentId?: AccountId;
    transaction: Transaction;
    status?: TransactionStatus;
    appName?: string;
    selectDeviceLink?: boolean;
    onSuccess?: (payload: unknown) => void;
    onError?: (error: Error) => void;
    analyticsPropertyFlow?: string;
    forceSelectDevice?: boolean;
  };
  [ScreenName.MinaStakingValidationError]: {
    accountId: AnyAccountId;
    parentId?: AccountId;
    deviceId: string;
    transaction: Transaction;
    error: Error;
  };
  [ScreenName.MinaStakingValidationSuccess]: {
    accountId: AnyAccountId;
    parentId?: AccountId;
    deviceId: string;
    transaction: Transaction;
    result: Operation;
  };
};
