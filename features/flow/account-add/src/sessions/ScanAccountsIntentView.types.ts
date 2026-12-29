import type { ScanGate } from "./scanGate";

export type ScanAccountsIntentExtra = {
  readonly gate?: ScanGate;
  readonly onGateCancel: () => void;
};
