import { useCallback, useRef, useState } from "react";
import { trustchainSelector } from "@ledgerhq/ledger-key-ring-protocol/store";
import type { FirmwareCheck } from "@features/platform-device-onboarding";
import {
  trackUnseededAborted,
  trackUnseededDone,
  type AbortReason,
} from "@features/platform-device-onboarding-analytics";
import { useSelector } from "~/context/hooks";
import type { UnseededFunnel } from "@features/flow-device-onboarding";

type Input = Readonly<{
  funnel: UnseededFunnel | null;
  firmwareKind: FirmwareCheck["kind"] | null;
}>;

/** An offered update, then an up-to-date check: the machine forgets the check after the update. */
function useFirmwareUpdateDone(funnel: UnseededFunnel | null, firmwareKind: Input["firmwareKind"]) {
  const updatedNow =
    funnel?.status.firmwareUpdateAvailability === "yes" && firmwareKind === "upToDate";
  const [updated, setUpdated] = useState(updatedNow);
  if (updatedNow && !updated) setUpdated(true);
  return updated || updatedNow;
}

/**
 * Sends the end of the unseeded funnel: `onboarding_done` or `onboarding_aborted`, one of them,
 * once per run.
 */
export function useUnseededDoneTracking({ funnel, firmwareKind }: Input) {
  const hasTrustchain = Boolean(useSelector(trustchainSelector)?.rootId);
  const firmwareUpdateDone = useFirmwareUpdateDone(funnel, firmwareKind);
  const sent = useRef(false);

  const trackDone = useCallback(() => {
    if (!funnel || sent.current) return;
    sent.current = true;
    trackUnseededDone(funnel.props, funnel.status, {
      ledgerSyncDone: funnel.status.ledgerSyncEligible && hasTrustchain,
      firmwareUpdateDone,
    });
  }, [firmwareUpdateDone, funnel, hasTrustchain]);

  const trackAbort = useCallback(
    (exitReason: AbortReason) => {
      if (!funnel || sent.current) return;
      sent.current = true;
      trackUnseededAborted(funnel.props, funnel.status, {
        ledgerSyncDone: funnel.status.ledgerSyncEligible && hasTrustchain,
        firmwareUpdateDone,
        exitReason,
      });
    },
    [firmwareUpdateDone, funnel, hasTrustchain],
  );

  return { trackDone, trackAbort };
}
