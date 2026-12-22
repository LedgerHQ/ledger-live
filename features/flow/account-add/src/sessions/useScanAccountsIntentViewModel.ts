import { useCallback, useReducer } from "react";
import type { ScanAccountsIntentJobState } from "@features/platform-intent-scan-accounts";
import type { ScannedAccount } from "@features/platform-account-discovery";
import type { ScanAccountsIntentExtra } from "./ScanAccountsIntentView.types";
import type { ScanGateComponent } from "./scanGate";

type Params = Readonly<{
  jobState: ScanAccountsIntentJobState<ScannedAccount> | undefined;
  extraProps: ScanAccountsIntentExtra;
}>;

type PendingGate = Readonly<{
  Component: ScanGateComponent;
  onAllow: () => void;
  onCancel: () => void;
}>;

export type ScanAccountsIntentViewModel = Readonly<{
  pendingGate: PendingGate | null;
  title: string;
  foundText: string | null;
  stopLabel: string;
  canStop: boolean;
  onStop: () => void;
}>;

export function useScanAccountsIntentViewModel({
  jobState,
  extraProps,
}: Params): ScanAccountsIntentViewModel {
  const [, refresh] = useReducer((count: number) => count + 1, 0);
  const { gate, onGateCancel, onStop, foundLabel } = extraProps;

  const onAllow = useCallback(() => {
    gate?.allow();
    refresh();
  }, [gate]);

  const scanning = jobState?.type === "scanning" ? jobState : null;
  const handleStop = useCallback(() => {
    onStop();
    scanning?.stop();
  }, [onStop, scanning]);

  const count = jobState?.items.length ?? 0;

  return {
    pendingGate:
      gate && !gate.isAllowed()
        ? { Component: gate.Component, onAllow, onCancel: onGateCancel }
        : null,
    title: extraProps.title,
    foundText: count > 0 ? foundLabel(count) : null,
    stopLabel: extraProps.stopLabel,
    canStop: scanning !== null,
    onStop: handleStop,
  };
}
