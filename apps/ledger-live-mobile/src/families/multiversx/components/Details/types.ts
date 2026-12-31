import type { AccountLike, OperationType } from "@ledgerhq/types-live";
import type { MultiversXOperation } from "@ledgerhq/live-common/families/multiversx/types";

export interface DetailsPropsType {
  type: OperationType;
  account: AccountLike;
  operation: MultiversXOperation;
}
