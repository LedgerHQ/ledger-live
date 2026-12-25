import { EditType } from "@ledgerhq/coin-evm/types";
import { TransactionRaw, TransactionStatusRaw } from "@ledgerhq/live-common/families/evm/types";
import { Transaction, TransactionStatus } from "@ledgerhq/live-common/generated/types";
import { Device } from "@ledgerhq/types-devices";
import { Account, AccountLike, Operation, AccountId, AnyAccountId } from "@ledgerhq/types-live";
import { ScreenName } from "~/const";

export type EditTransactionParamList = {
  [ScreenName.TransactionAlreadyValidatedError]: {
    error: Error;
  };
  [ScreenName.EvmEditTransactionMethodSelection]: {
    operation: Operation;
    account: AccountLike;
    parentAccount: Account | undefined | null;
  };
  [ScreenName.EditTransactionSummary]: {
    accountId: AnyAccountId;
    parentId?: AccountId;
    deviceId?: string;
    transaction: Transaction;
    transactionRaw?: TransactionRaw;
    operation?: Operation;
    currentNavigation: ScreenName.EvmEditTransactionMethodSelection;
    nextNavigation: ScreenName.SignTransactionSelectDevice | ScreenName.SendSelectDevice;
    overrideAmountLabel?: string;
    hideTotal?: boolean;
    appName?: string;
    editType: EditType;
  };
  [ScreenName.EvmCustomFees]: {
    accountId: AnyAccountId;
    parentId?: AccountId;
    transaction: TransactionStatusRaw;
    currentNavigation: ScreenName.SendSummary;
    nextNavigation: ScreenName.SendSelectDevice;
    transactionRaw?: TransactionRaw;
    setTransaction: (transaction: Transaction) => void;
  };
  [ScreenName.SendSelectDevice]: {
    accountId: AnyAccountId;
    parentId?: AccountId;
    transaction: Transaction;
    status: TransactionStatus;
    appName?: string;
  };
  [ScreenName.SendConnectDevice]: {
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
  [ScreenName.SendValidationSuccess]: {
    accountId: AnyAccountId;
    parentId?: AccountId;
    deviceId: string;
    transaction: Transaction;
    result: Operation;
  };
  [ScreenName.SendValidationError]:
    | undefined
    | {
        error?: Error;
        account?: AccountLike;
        accountId?: AnyAccountId;
        parentId?: AccountId;
      };
};
