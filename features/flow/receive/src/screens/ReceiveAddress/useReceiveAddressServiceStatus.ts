import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { isSafeUrl } from "@shared/linking";
import type { ReceiveServiceIncident } from "../../types";
import { RECEIVE_PAGES, type ReceiveTracking } from "../../tracking";
import type { ReceiveServiceStatusView } from "./ReceiveAddressView.types";

type Params = Readonly<{
  serviceIncidents: readonly ReceiveServiceIncident[] | undefined;
  continueLabel: string;
  onOpenUrl: (url: string) => void;
  tracking: ReceiveTracking;
}>;

export function useReceiveAddressServiceStatus({
  serviceIncidents,
  continueLabel,
  onOpenUrl,
  tracking,
}: Params): ReceiveServiceStatusView | undefined {
  const [isDismissed, setIsDismissed] = useState(false);
  const incident = serviceIncidents?.[0];
  const isShown = incident !== undefined && !isDismissed;

  const trackingRef = useRef(tracking);
  useEffect(() => {
    trackingRef.current = tracking;
  }, [tracking]);

  useEffect(() => {
    if (!isShown) return;
    trackingRef.current.trackPage(RECEIVE_PAGES.infraWarning, { warning: "service incident" });
  }, [isShown]);

  const onDismiss = useCallback(() => setIsDismissed(true), []);
  const onContinue = useCallback(() => {
    tracking.trackButton("continue", RECEIVE_PAGES.infraWarning);
    onDismiss();
  }, [tracking, onDismiss]);

  return useMemo(
    () =>
      isShown
        ? {
            title: incident.title,
            description: incident.description?.map(({ text, url }) => ({
              text,
              onPress: url && isSafeUrl(url) ? () => onOpenUrl(url) : undefined,
            })),
            continueLabel,
            onContinue,
            onDismiss,
          }
        : undefined,
    [isShown, incident, continueLabel, onOpenUrl, onContinue, onDismiss],
  );
}
