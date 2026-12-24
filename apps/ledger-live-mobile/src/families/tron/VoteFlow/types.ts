import type { Transaction, TransactionStatus } from "@ledgerhq/live-common/families/tron/types";
import type { Operation, AccountId, AnyAccountId } from "@ledgerhq/types-live";
import type { Device } from "@ledgerhq/live-common/hw/actions/types";
import { ScreenName } from "~/const";

export type TronVoteFlowParamList = {
  [ScreenName.VoteStarted]: {
    accountId: AnyAccountId;
    parentId?: AccountId;
  };
  [ScreenName.VoteSelectValidator]: {
    accountId: AnyAccountId;
    parentId?: AccountId;
    transaction?: Transaction;
    status?: TransactionStatus;
    fromStep2?: boolean;
  };
  [ScreenName.VoteCast]: {
    accountId: AnyAccountId;
    parentId?: AccountId;
    transaction: Transaction;
  };
  [ScreenName.VoteConnectDevice]: {
    device: Device;
    accountId: AnyAccountId;
    parentId?: AccountId;
    transaction?: Transaction;
    status?: TransactionStatus;
    appName?: string;
    selectDeviceLink?: boolean;
    onSuccess?: (payload: unknown) => void;
    onError?: (error: Error) => void;
    analyticsPropertyFlow?: string;
  };
  [ScreenName.VoteSelectDevice]: {
    device?: Device;
    parentId?: AccountId;
    accountId: AnyAccountId;
    transaction: Transaction;
    status: TransactionStatus;
  };
  [ScreenName.VoteValidationSuccess]: {
    accountId: AnyAccountId;
    parentId?: AccountId;
    deviceId: string;
    transaction: Transaction;
    result: Operation;
  };
  [ScreenName.VoteValidationError]: {
    accountId: AnyAccountId;
    parentId?: AccountId;
    deviceId: string;
    transaction: Transaction;
    error: Error;
  };
};
