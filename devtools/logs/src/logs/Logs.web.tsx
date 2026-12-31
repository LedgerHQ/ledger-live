import type { DragEvent } from "react";
import { EmptyState } from "../components/EmptyState";
import { LogsHeader } from "../components/LogsHeader";
import { LogsTabs } from "../components/LogsTabs";
import type { LogsToolProps } from "./Logs.types";
import { useLogsViewModel } from "./useLogsViewModel";

function allowDrop(event: DragEvent) {
  event.preventDefault();
  event.stopPropagation();
  event.dataTransfer.dropEffect = "copy";
}

export function Logs(props: LogsToolProps) {
  const { entries, analysis, imported, error, live, onImport, onCloseFile } =
    useLogsViewModel(props);

  const onDrop = (event: DragEvent) => {
    event.preventDefault();
    event.stopPropagation();
    void onImport(event.dataTransfer.files[0]);
  };

  return (
    <div
      data-testid="logs-tool"
      className="flex min-h-0 w-full min-w-0 flex-1 flex-col gap-16 p-16 text-base"
      onDragOver={allowDrop}
      onDrop={onDrop}
    >
      {error ? (
        <p role="alert" className="rounded-lg border border-error p-12 body-2 text-error">
          {error}
        </p>
      ) : null}
      {imported || live ? (
        <>
          <LogsHeader
            imported={imported}
            live={live}
            count={entries.length}
            onImport={onImport}
            onCloseFile={onCloseFile}
          />
          <LogsTabs
            key={imported ? "imported" : "live"}
            entries={entries}
            analysis={analysis}
            onOpenUrl={props.onOpenUrl}
          />
        </>
      ) : (
        <EmptyState onImport={onImport} />
      )}
    </div>
  );
}
