import type { ConnectionStatus, MessageMap } from "@devtools/transport";
import { useTransportState } from "../../hooks";
import { APP_LABELS } from "../../utils/appLabels";
import { STATUS_APPEARANCE } from "../../utils/statusAppearance";
import type { ConnectionStatusProps } from "./ConnectionStatus.types";
import type { ConnectionStatusViewProps } from "./ConnectionStatusView.types";

const STATUS_LABEL: Record<ConnectionStatus, string> = {
  idle: "Idle",
  connecting: "Connecting",
  open: "Connected",
  closed: "Disconnected",
  error: "Offline",
};

export function useConnectionStatusViewModel<M extends MessageMap>({
  transport,
  target,
}: ConnectionStatusProps<M>): ConnectionStatusViewProps {
  const { status } = useTransportState(transport);
  const statusLabel = STATUS_LABEL[status];
  const targetLabel = target ? (APP_LABELS[target] ?? target) : undefined;

  return {
    label: targetLabel ? `${statusLabel} · ${targetLabel}` : statusLabel,
    appearance: STATUS_APPEARANCE[status],
  };
}
