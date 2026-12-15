export type TransactionsAlertsToolChain = Readonly<{
  id: string;
  /** What Chainwatch registered for the user on this chain, undefined when nothing. */
  account: unknown;
}>;

export type TransactionsAlertsToolProps = Readonly<{
  isFeatureEnabled: boolean;
  isNotificationsEnabled: boolean;
  chainwatchBaseUrl: string | undefined;
  /** Asks Chainwatch for the accounts of every supported chain. Undefined when there is no url to ask. */
  fetchChains: (() => Promise<readonly TransactionsAlertsToolChain[]>) | undefined;
}>;
