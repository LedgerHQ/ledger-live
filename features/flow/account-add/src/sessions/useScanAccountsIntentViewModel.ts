import { useCallback, useReducer } from "react";
import type { ScanAccountsIntentExtra } from "./ScanAccountsIntentView.types";
import type { ScanGateComponent } from "./scanGate";

type Params = Readonly<{
  extraProps: ScanAccountsIntentExtra;
}>;

type PendingGate = Readonly<{
  Component: ScanGateComponent;
  onAllow: () => void;
  onCancel: () => void;
}>;

export type ScanAccountsIntentViewModel = Readonly<{
  pendingGate: PendingGate | null;
}>;

export function useScanAccountsIntentViewModel({
  extraProps,
}: Params): ScanAccountsIntentViewModel {
  const [, refresh] = useReducer((count: number) => count + 1, 0);
  const { gate, onGateCancel } = extraProps;

  const onAllow = useCallback(() => {
    gate?.allow();
    refresh();
  }, [gate]);

  return {
    pendingGate:
      gate && !gate.isAllowed()
        ? { Component: gate.Component, onAllow, onCancel: onGateCancel }
        : null,
  };
}
