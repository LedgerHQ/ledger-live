import { useCallback, useMemo, useRef, useState } from "react";
import { useVirtualizer } from "@tanstack/react-virtual";
import { copy } from "../logs/copy";
import { filterLogs, type LogColumn, type LogFilters } from "../model/filterLogs";
import { extraDataOf, type LogEntry } from "../model/logEntry";
import { DataInspector } from "./DataInspector";

const ESTIMATED_ROW_HEIGHT = 44;

const COLUMNS: readonly { id: LogColumn; header: string; width: string }[] = [
  { id: "index", header: "index", width: "64px" },
  { id: "time", header: "time", width: "230px" },
  { id: "process", header: "process", width: "170px" },
  { id: "type", header: "type", width: "180px" },
  { id: "message", header: "content", width: "minmax(320px, 1fr)" },
];

export function RawLogsTable({ entries }: Readonly<{ entries: readonly LogEntry[] }>) {
  const [filters, setFilters] = useState<LogFilters>({});
  const scrollRef = useRef<HTMLDivElement>(null);

  const hasProcess = useMemo(() => entries.some(({ process }) => process), [entries]);
  const columns = COLUMNS.filter(({ id }) => id !== "process" || hasProcess);
  const gridTemplateColumns = columns.map(({ width }) => width).join(" ");
  const rows = useMemo(
    () => filterLogs(entries, hasProcess ? filters : { ...filters, process: undefined }),
    [entries, filters, hasProcess],
  );

  // Measured heights follow the log, not its position, or rows overlap when the list changes
  const getItemKey = useCallback((position: number) => rows[position]?.index ?? position, [rows]);
  // oxlint-disable-next-line react/incompatible-library -- the compiler then skips this component, as a virtualizer needs
  const virtualizer = useVirtualizer({
    count: rows.length,
    getScrollElement: () => scrollRef.current,
    estimateSize: () => ESTIMATED_ROW_HEIGHT,
    overscan: 12,
    getItemKey,
  });

  return (
    <div
      ref={scrollRef}
      data-testid="logs-table"
      className="min-h-0 flex-1 overflow-auto scrollbar-custom"
    >
      <div className="sticky top-0 z-10 w-full min-w-fit border-b border-muted-subtle bg-surface">
        <div className="grid" style={{ gridTemplateColumns }}>
          {columns.map(({ id, header }) => (
            <label key={id} className="flex flex-col gap-4 px-8 py-4 body-4 text-muted">
              {header}
              <input
                aria-label={`Filter ${header}`}
                placeholder="filter"
                value={filters[id] ?? ""}
                onChange={event => setFilters({ ...filters, [id]: event.target.value })}
                className="w-full rounded-sm border border-muted px-4 py-2 body-4 text-base outline-none"
              />
            </label>
          ))}
        </div>
      </div>
      {rows.length === 0 ? (
        <p className="p-16 text-center body-3 text-muted">
          {entries.length === 0 ? copy.noLogs : copy.noMatch}
        </p>
      ) : null}
      <div style={{ height: virtualizer.getTotalSize(), position: "relative" }}>
        {virtualizer.getVirtualItems().map(({ index: position, start }) => {
          const entry = rows[position];
          return (
            <div
              key={entry.index}
              ref={virtualizer.measureElement}
              data-index={position}
              data-testid="logs-row"
              className="absolute top-0 left-0 grid w-full border-b border-muted-subtle hover:bg-muted-transparent-hover"
              style={{ gridTemplateColumns, transform: `translateY(${start}px)` }}
            >
              {columns.map(({ id }) =>
                id === "message" ? (
                  <LogContent key={id} entry={entry} />
                ) : (
                  <div
                    key={id}
                    title={String(entry[id])}
                    className="min-w-0 truncate px-8 py-4 font-mono body-3"
                  >
                    {entry[id]}
                  </div>
                ),
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function LogContent({ entry }: Readonly<{ entry: LogEntry }>) {
  const extra = extraDataOf(entry);
  return (
    <div className="min-w-0 px-8 py-4 font-mono body-3 break-all">
      <code className="whitespace-pre-wrap break-all">{entry.message}</code>
      {extra ? <DataInspector data={extra} /> : null}
    </div>
  );
}
