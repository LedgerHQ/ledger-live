import type { Account, AccountLike, SignedOperation } from "@ledgerhq/types-live";
import type { Transaction } from "@ledgerhq/live-common/generated/types";

export type SignTransactionIntentComponentExtraProps = Readonly<{
  manifestId: string;
  manifestName?: string;
  recipient?: string;
}>;

export type WalletApiDeviceIntentSignRequest = Readonly<{
  account: AccountLike;
  parentAccount: Account | undefined;
  liveTx: Partial<Transaction>;
  canEditFees?: boolean;
  hasFeesProvided?: boolean;
  appName?: string;
  dependencies?: string[];
  manifestId: string;
  manifestName: string;
  /** Set by the live app so it can cancel the request (`custom.signature.cancel`). */
  requestGroupId?: string;
  onSuccess: (signedOperation: SignedOperation) => void;
  onError: (error: Error) => void;
}>;
