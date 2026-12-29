import BigNumber from "bignumber.js";
import type { Operation, AccountId } from "@ledgerhq/types-live";
import { encodeOperationId } from "@ledgerhq/ledger-wallet-framework/operation";

type BuildOptimisticOperationParams = {
  accountId: AccountId;
  fee: BigNumber;
  value?: BigNumber;
  senders?: string[];
  recipients?: string[];
  extra?: Record<string, unknown>;
};

export const buildOptimisticOperation = ({
  accountId,
  fee,
  value,
  senders = [],
  recipients = [],
  extra = {},
}: BuildOptimisticOperationParams): Operation => ({
  id: encodeOperationId(accountId, "", "OUT"),
  hash: "",
  type: "OUT",
  value: value ?? fee,
  fee,
  blockHash: null,
  blockHeight: null,
  senders,
  recipients,
  accountId,
  date: new Date(),
  extra,
});
