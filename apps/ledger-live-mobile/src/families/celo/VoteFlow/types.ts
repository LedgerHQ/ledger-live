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

export type CeloVoteFlowParamList = {
  [ScreenName.CeloVoteStarted]: {
    accountId: AnyAccountId;
  };
  [ScreenName.CeloVoteSummary]: {
    accountId: AnyAccountId;
    validator?: CeloValidatorGroup;
    transaction?: Transaction;
    fromSelectAmount?: boolean;
    amount?: TransactionStatus["amount"];
    vote?: CeloVote;
    account?: CeloAccount;
  };
  [ScreenName.CeloVoteValidatorSelect]: {
    accountId: AnyAccountId;
    validator?: CeloValidatorGroup;
    transaction?: Transaction;
    fromSelectAmount?: boolean;
    amount?: TransactionStatus["amount"];
  };
  [ScreenName.CeloVoteAmount]: {
    accountId: AnyAccountId;
    validator?: CeloValidatorGroup;
    transaction: Transaction;
    amount?: TransactionStatus["amount"];
  };
  [ScreenName.CeloVoteConnectDevice]: {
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
  [ScreenName.CeloVoteSelectDevice]: {
    accountId: AnyAccountId;
    parentId?: AccountId;
    transaction?: Transaction | null;
    status?: TransactionStatus;
  };
  [ScreenName.CeloVoteValidationSuccess]: {
    accountId: AnyAccountId;
    deviceId: string;
    transaction: Transaction;
    result: Operation;
  };
  [ScreenName.CeloVoteValidationError]: {
    accountId: AnyAccountId;
    deviceId: string;
    transaction: Transaction;
    error: Error;
  };
};
