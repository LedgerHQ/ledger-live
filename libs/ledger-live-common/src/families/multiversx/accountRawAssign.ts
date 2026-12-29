import {
  assignFromAccountRaw as multiversxAssignFromAccountRaw,
  assignToAccountRaw as multiversxAssignToAccountRaw,
  fromOperationExtraRaw,
  toOperationExtraRaw,
} from "@ledgerhq/coin-multiversx/serialization";
import type { Account, AccountRaw } from "@ledgerhq/types-live";
import genericAccountRawAssign from "../../bridge/generic-coin-framework/accountRawAssign";
import type { AccountRawAssignHooks } from "../../bridge/generic-coin-framework/types";

// These replace the generic hooks, so those still run here to keep `stakingResources`.
function assignToAccountRaw(account: Account, accountRaw: AccountRaw): void {
  genericAccountRawAssign.assignToAccountRaw(account, accountRaw);
  multiversxAssignToAccountRaw(account, accountRaw);
}

function assignFromAccountRaw(accountRaw: AccountRaw, account: Account): void {
  genericAccountRawAssign.assignFromAccountRaw(accountRaw, account);
  multiversxAssignFromAccountRaw(accountRaw, account);
}

export default {
  assignFromAccountRaw,
  assignToAccountRaw,
  fromOperationExtraRaw,
  toOperationExtraRaw,
} satisfies AccountRawAssignHooks;
