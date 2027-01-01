import type { AnyAccountId } from "@ledgerhq/types-live";
export type AccountAnalyticsEntryState = Readonly<{
  accountAnalytics: Readonly<{
    accountId: AnyAccountId;
    currencyId: string;
    metric: "balance";
    backPath: string;
  }>;
}>;
