import {
  CeloAccount,
  CeloValidatorGroup,
  CeloVote,
  Transaction,
  TransactionStatus,
} from "@ledgerhq/live-common/families/celo/types";
import type { Device } from "@ledgerhq/live-common/hw/actions/types";
import type { Operation, AccountId, AnyAccountId } from "@ledgerhq/types-live";
import { ScreenName } from "~/const";

export type CeloRevokeFlowFlowParamList = {
  [ScreenName.CeloRevokeSummary]: {
    validator?: CeloValidatorGroup;
    transaction?: Transaction;
    fromSelectAmount?: boolean;
    amount?: TransactionStatus["amount"];
    vote?: CeloVote;
    account?: CeloAccount;
  };
  [ScreenName.CeloRevokeValidatorSelect]: {
    accountId: AnyAccountId;
    parentId?: AccountId;
    transaction?: Transaction;
    validator?: CeloValidatorGroup;
  };
  [ScreenName.CeloRevokeAmount]: {
    accountId: AnyAccountId;
    parentId?: AccountId;
    transaction: Transaction;
    amount?: TransactionStatus["amount"];
    vote?: CeloVote;
  };
  [ScreenName.CeloRevokeSelectDevice]: {
    accountId: AnyAccountId;
    parentId?: AccountId;
    transaction?: Transaction | null;
    status?: TransactionStatus;
  };
  [ScreenName.CeloRevokeConnectDevice]: {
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
  [ScreenName.CeloRevokeValidationSuccess]: {
    accountId: AnyAccountId;
    parentId?: AccountId;
    deviceId: string;
    transaction: Transaction;
    result: Operation;
  };
  [ScreenName.CeloRevokeValidationError]: {
    accountId: AnyAccountId;
    parentId?: AccountId;
    deviceId: string;
    transaction: Transaction;
    error: Error;
  };
};
