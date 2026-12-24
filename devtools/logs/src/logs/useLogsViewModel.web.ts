import { useMemo, useState } from "react";
import { useImportedLogs } from "../hooks/useImportedLogs";
import { useLiveLogs } from "../hooks/useLiveLogs";
import { analyzeLogs } from "../model/analyzeLogs";
import { formatLogsFile } from "../model/logEntry";
import type { LogsToolProps } from "./Logs.types";
import { downloadText } from "../utils/browser";

const DEFAULT_EXPORT_FILE_NAME = "ledgerwallet-live-logs.txt";

export function useLogsViewModel({ live, onExport }: LogsToolProps) {
  const [isPaused, setIsPaused] = useState(false);
  const { imported, error, onImport, onClose } = useImportedLogs();
  const liveLogs = useLiveLogs(live, isPaused || imported !== undefined);

  const entries = imported?.entries ?? liveLogs.entries;
  const analysis = useMemo(() => analyzeLogs(entries), [entries]);

  const saveShownLogs = () =>
    downloadText(DEFAULT_EXPORT_FILE_NAME, formatLogsFile(liveLogs.entries));

  return {
    entries,
    analysis,
    imported,
    error,
    onImport,
    onCloseFile: onClose,
    live: live && {
      name: live.name,
      status: liveLogs.status,
      isPaused,
      onTogglePause: () => setIsPaused(paused => !paused),
      onExport: onExport ?? saveShownLogs,
    },
  };
}

export type LogsViewModel = ReturnType<typeof useLogsViewModel>;
