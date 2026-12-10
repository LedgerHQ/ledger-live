import React from "react";
import type { TrustchainSessionJobState } from "@features/platform-intent-wallet-sync";
import { LedgerSyncJobStateLWM } from "../../../WalletSync/deviceIntents/LedgerSyncJobStateLWM";

type TrustchainSessionComponentLWMProps = Readonly<{
  jobState: TrustchainSessionJobState | undefined;
  extraProps: undefined;
  onClose: () => void;
}>;

export function TrustchainSessionComponentLWM({
  jobState,
  onClose,
}: TrustchainSessionComponentLWMProps) {
  return (
    <LedgerSyncJobStateLWM
      jobState={jobState}
      onClose={onClose}
      testID="agent-intent-device-step"
    />
  );
}
