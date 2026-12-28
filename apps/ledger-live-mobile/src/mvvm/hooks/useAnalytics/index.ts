import { useMemo } from "react";
import { AnalyticMetadata } from "./types";
import { AnalyticContexts } from "./enums";
import getAddAccountsMetadata from "./data/addAccounts";
import type { AddAccountFlowKind } from "~/analytics/addAccountFlow";

export default function useAnalytics(
  context: "addAccounts" | "receiveFunds" | undefined,
  sourceScreenName?: string,
  addAccountFlow?: AddAccountFlowKind,
) {
  const analyticsMetadata = useMemo((): AnalyticMetadata => {
    switch (context) {
      case AnalyticContexts.AddAccounts:
        return getAddAccountsMetadata(sourceScreenName, addAccountFlow);
      default:
        return {};
    }
  }, [context, sourceScreenName, addAccountFlow]);

  return {
    analyticsMetadata,
  };
}
