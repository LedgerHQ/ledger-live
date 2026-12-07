import { useMemo, useState } from "react";
import { useLogsToolLabels } from "../../copy/useLogsToolLabels";
import type { LogsToolProps } from "./LogsTool.types";

export function useLogsToolViewModel({ logs, onExport }: LogsToolProps) {
  const labels = useLogsToolLabels();
  const [filter, setFilter] = useState("");

  const rows = useMemo(
    () =>
      logs
        .filter(log => log.type.includes(filter) || log.message?.includes(filter))
        .map(({ id, type, date, message, data }) => ({
          id,
          type,
          time: date.toTimeString().split(" ")[0],
          message,
          data: data ? JSON.stringify(data, null, 2) : undefined,
        })),
    [filter, logs],
  );

  return { ...labels, filter, onFilterChange: setFilter, rows, onExport };
}
