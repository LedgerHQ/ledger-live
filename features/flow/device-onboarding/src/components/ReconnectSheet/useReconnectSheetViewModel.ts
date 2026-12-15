import { useState } from "react";
import { useOpenLink } from "@shared/linking";
import type { ReconnectSheetProps, ReconnectSheetViewProps } from "./ReconnectSheet.types";
import type { SessionReconnectState } from "../../hooks/useSessionReconnect";
import { reconnectUrls } from "./urls";
import { useReconnectSheetCopy } from "../../copy/useReconnectSheetCopy";

export function useReconnectSheetViewModel({
  connection,
  productName,
  suspendSheets,
  onQuit,
  onGetHelp,
}: ReconnectSheetProps): ReconnectSheetViewProps | null {
  const copy = useReconnectSheetCopy(productName);
  const openLink = useOpenLink();
  const [dismissed, setDismissed] = useState<SessionReconnectState | null>(null);
  const state = connection?.state ?? null;
  if (dismissed !== null && dismissed !== state) setDismissed(null);

  if (!connection) return null;
  return {
    state: connection.state,
    isOpen: dismissed !== connection.state && !suspendSheets,
    ...copy[connection.state],
    retryLabel: copy.retryLabel,
    helpLabel: copy.helpLabel,
    onRetry: connection.retry,
    onGetHelp: onGetHelp ?? (() => openLink(reconnectUrls.help)),
    onClose: onQuit ?? (() => setDismissed(connection.state)),
  };
}
