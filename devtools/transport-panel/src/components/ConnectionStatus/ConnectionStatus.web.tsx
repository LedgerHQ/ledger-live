import type { MessageMap } from "@devtools/transport";
import type { ConnectionStatusProps } from "./ConnectionStatus.types";
import { ConnectionStatusView } from "./ConnectionStatusView";
import { useConnectionStatusViewModel } from "./useConnectionStatusViewModel";

export function ConnectionStatus<M extends MessageMap>(props: Readonly<ConnectionStatusProps<M>>) {
  return <ConnectionStatusView {...useConnectionStatusViewModel(props)} />;
}
