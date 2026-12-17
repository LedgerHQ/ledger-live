import { useState } from "react";
import { useOfferSync } from "./useOfferSync";

type Input = Readonly<{
  isSetupDone: boolean;
  isDeviceConnected: boolean;
}>;

/** Early events use the current settings. After setup, keep the decision even if Sync turns on. */
export function useUnseededLedgerSyncEligibility({ isSetupDone, isDeviceConnected }: Input) {
  const eligibleNow = useOfferSync({ requiresWalletSync: false });
  const [decision, setDecision] = useState<boolean | null>(null);

  if (decision === null && isSetupDone) setDecision(eligibleNow && isDeviceConnected);

  return { eligible: decision ?? eligibleNow, offered: decision === true };
}
