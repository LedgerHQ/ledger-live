import { useCallback, useRef, useState } from "react";
import { selectIsLedgerSyncActive } from "@domain/entity-key-ring";
import type { UnseededFunnel } from "@features/flow-device-onboarding";
import type { FirmwareCheck } from "@features/platform-device-onboarding";
import { trackUnseededDone } from "@features/platform-device-onboarding-analytics";
import { useSelector } from "LLD/hooks/redux";

type Input = Readonly<{
  funnel: UnseededFunnel | null;
  firmwareKind: FirmwareCheck["kind"] | null;
  syncOffered: boolean;
}>;

/** An offered update, then an up-to-date check: the machine forgets the check after the update. */
function useFirmwareUpdateDone(funnel: UnseededFunnel | null, firmwareKind: Input["firmwareKind"]) {
  const updatedNow =
    funnel?.status.firmwareUpdateAvailability === "yes" && firmwareKind === "upToDate";
  const [updated, setUpdated] = useState(updatedNow);
  if (updatedNow && !updated) setUpdated(true);
  return updated || updatedNow;
}

export function useUnseededDoneTracking({ funnel, firmwareKind, syncOffered }: Input): () => void {
  const hasTrustchain = useSelector(selectIsLedgerSyncActive);
  const firmwareUpdateDone = useFirmwareUpdateDone(funnel, firmwareKind);
  const sent = useRef(false);

  return useCallback(() => {
    if (!funnel || sent.current) return;
    sent.current = true;
    trackUnseededDone(
      funnel.props,
      { ...funnel.status, ledgerSyncEligible: syncOffered },
      { ledgerSyncDone: syncOffered && hasTrustchain, firmwareUpdateDone },
    );
  }, [firmwareUpdateDone, funnel, hasTrustchain, syncOffered]);
}
