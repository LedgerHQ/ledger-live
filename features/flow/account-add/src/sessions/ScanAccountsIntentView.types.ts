import type { ScanGate } from "./scanGate";

export type ScanAccountsIntentExtra = {
  readonly title: string;
  readonly foundLabel: (count: number) => string;
  readonly stopLabel: string;
  readonly onStop: () => void;
  readonly gate?: ScanGate;
  readonly onGateCancel: () => void;
};
