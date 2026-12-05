export type ScanAccountsIntentExtra = {
  readonly title: string;
  readonly foundLabel: (count: number) => string;
  readonly stopLabel: string;
  readonly onStop: () => void;
};
