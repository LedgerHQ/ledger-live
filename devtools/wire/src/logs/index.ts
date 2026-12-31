import {
  createLogsHostProtocol,
  createLogsToolProtocol,
  type HostLogs,
  type LogsMessages,
  type RemoteLogs,
} from "@devtools/protocols/logs";
import type { TransportProtocol } from "@devtools/transport";

export type { HostLogs, RemoteLogs };

export function buildLogsHostProtocol(logs: HostLogs): TransportProtocol<LogsMessages> {
  return createLogsHostProtocol(logs);
}

export function buildLogsToolProtocol(): {
  protocol: TransportProtocol<LogsMessages>;
  remoteLogs: RemoteLogs;
} {
  return createLogsToolProtocol();
}
