import type { Account, AccountLike } from "@ledgerhq/types-live";
import type { Transaction } from "@ledgerhq/live-common/generated/types";
import type { SourceFlow } from "LLM/components/DeviceIntentExecutor";

export type FeeSelectionStepProps = Readonly<{
  account: AccountLike;
  parentAccount: Account | undefined;
  transaction: Transaction;
  hasFeesProvided: boolean;
  manifestId: string;
  manifestName: string;
  sourceFlow: SourceFlow;
  isOpen: boolean;
  onConfirm: (transaction: Transaction) => void;
  onReject: () => void;
  onHidden: () => void;
}>;
