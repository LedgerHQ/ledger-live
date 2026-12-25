import type { AnyAccountId } from "@ledgerhq/types-live";
import { ScreenName } from "~/const";

export type AccountDetailNavigatorParamsList = {
  [ScreenName.AccountDetail]: { accountId: AnyAccountId };
  [ScreenName.AccountDetailAdvancedLogs]: { accountId: AnyAccountId };
  [ScreenName.AccountDetailEditName]: { accountId: AnyAccountId };
};
