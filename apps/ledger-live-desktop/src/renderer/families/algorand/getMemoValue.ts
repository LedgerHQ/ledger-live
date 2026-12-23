import type { Transaction } from "@ledgerhq/live-common/families/algorand/types";

const getMemoValue = (transaction: Transaction): string | undefined => {
  return transaction.memoValue ?? undefined;
};

export default getMemoValue;
