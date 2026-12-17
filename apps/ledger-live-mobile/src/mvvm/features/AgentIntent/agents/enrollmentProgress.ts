import type { TrustchainDeviceCallbacks } from "@ledgerhq/ledger-key-ring-protocol/types";
import type { TrustchainSessionActivity } from "../deviceIntents/trustchainSession/sessionActivity";

type ShowActivity = (activity: TrustchainSessionActivity | undefined) => void;

export type EnrollmentProgress = Readonly<{
  trackConfirmations: (callbacks: TrustchainDeviceCallbacks) => TrustchainDeviceCallbacks;
  startRegistration: () => void;
  agentRegistered: () => void;
}>;

export function createEnrollmentProgress(show: ShowActivity): EnrollmentProgress {
  let isLedgerSyncConnected = false;
  let isRegistering = false;
  let isAgentRegistered = false;

  const activityAfterConfirmation = (): TrustchainSessionActivity => {
    if (!isLedgerSyncConnected) {
      isLedgerSyncConnected = true;
      return "connecting-ledger-sync";
    }
    return isRegistering ? "registering-agent" : "connecting-agent-intent";
  };

  return {
    trackConfirmations: callbacks => ({
      ...callbacks,
      onEndRequestUserInteraction: () => {
        callbacks.onEndRequestUserInteraction?.();
        if (!isAgentRegistered) show(activityAfterConfirmation());
      },
    }),
    startRegistration: () => {
      isRegistering = true;
    },
    agentRegistered: () => {
      isAgentRegistered = true;
      show(undefined);
    },
  };
}
