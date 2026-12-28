export type WalletAppAnalyticsEvent = Readonly<{
  eventName: string;
  eventProperties?: Record<string, unknown>;
  manifestId: string;
  timestamp: number;
}>;

export type AnalyticsConsoleProps = Readonly<{
  subscribeWalletAppEvents?: (listener: (event: WalletAppAnalyticsEvent) => void) => () => void;
  /** @platform native Whether analytics tracking is currently enabled. */
  trackingEnabled?: boolean;
  /** @platform native Reason displayed when analytics tracking is disabled. */
  trackingDisabledReason?: string;
  limit?: number;
  testID?: string;
}>;
