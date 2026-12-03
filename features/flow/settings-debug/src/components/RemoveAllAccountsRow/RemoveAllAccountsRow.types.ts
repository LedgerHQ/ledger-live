export type RemoveAllAccountsRowProps = Readonly<{
  /** Removes every account of the wallet. */
  removeAllAccounts: () => void | Promise<void>;
  testID?: string;
}>;
