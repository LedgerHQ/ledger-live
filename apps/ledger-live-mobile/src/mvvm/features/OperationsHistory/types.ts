import type { AnyAccountId } from "@ledgerhq/types-live";
import { ScreenName } from "~/const";
import type { HistoryTab } from "LLM/features/OperationsHistory/constants";

export type OperationsHistoryNavigatorParamsList = {
  [ScreenName.OperationsList]:
    | { accountIds?: AnyAccountId[]; historyTab?: HistoryTab; asset?: string }
    | undefined;
};
