export type DebugLogEntry = Readonly<{
  id: string;
  type: string;
  date: Date;
  message?: string;
  data?: unknown;
}>;

export type LogsToolProps = Readonly<{
  logs: readonly DebugLogEntry[];
  onExport: () => void;
}>;
