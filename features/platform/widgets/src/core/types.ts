export type WidgetCurrency = Readonly<{
  ticker: string;
  isCrypto: boolean;
  fractionDigits: number;
}>;

export type WidgetSyncPhase = "syncing" | "synced" | "failed";

export type WidgetPortfolio = Readonly<{
  balanceHistory: readonly Readonly<{ value: number }>[];
  countervalueChange: Readonly<{ percentage?: number | null }>;
}>;
