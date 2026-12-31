import { Button, Tag } from "@ledgerhq/lumen-ui-react";
import { copy, statusLabels } from "../logs/copy";
import type { LogsViewModel } from "../logs/useLogsViewModel";
import type { LiveLogsStatus } from "../types";
import { ImportButton } from "./ImportButton";

const statusHints: Record<LiveLogsStatus, string | undefined> = {
  live: undefined,
  waiting:
    "Waiting for the app. An app built before this tool never sends its logs. The logs below, if any, are the last ones received.",
  disconnected: "No app connected. The logs below, if any, are the last ones received.",
};

type LogsHeaderProps = Readonly<
  Pick<LogsViewModel, "imported" | "live" | "onImport" | "onCloseFile"> & { count: number }
>;

export function LogsHeader({ imported, live, count, onImport, onCloseFile }: LogsHeaderProps) {
  if (imported) {
    return (
      <header
        data-testid="logs-imported-header"
        className="flex flex-wrap items-center gap-12 rounded-lg border border-warning p-12"
      >
        <Tag size="sm" appearance="warning" label={copy.importedFile} />
        <span className="min-w-0 truncate body-2-semi-bold">{imported.fileName}</span>
        <span className="body-3 text-muted">{copy.count(count)}</span>
        <div className="ml-auto flex gap-8">
          <ImportButton appearance="gray" label={copy.importAnother} onImport={onImport} />
          <Button size="sm" appearance="gray" onClick={onCloseFile}>
            {live ? copy.backToLive : copy.closeFile}
          </Button>
        </div>
      </header>
    );
  }
  if (!live) return null;

  const isStreaming = live.status === "live" && !live.isPaused;
  const hint = live.isPaused ? undefined : statusHints[live.status];
  return (
    <header
      data-testid="logs-live-header"
      className="flex flex-wrap items-center gap-12 rounded-lg border border-muted-subtle p-12"
    >
      <Tag
        size="sm"
        appearance={isStreaming ? "success" : "gray"}
        label={live.isPaused ? copy.paused : statusLabels[live.status]}
      />
      <span className="body-2-semi-bold">{copy.liveOf(live.name)}</span>
      <span className="body-3 text-muted">{copy.count(count)}</span>
      <div className="ml-auto flex gap-8">
        <Button size="sm" appearance="gray" onClick={live.onTogglePause}>
          {live.isPaused ? copy.resume : copy.pause}
        </Button>
        <Button size="sm" appearance="gray" onClick={live.onExport}>
          {copy.exportLogs}
        </Button>
        <ImportButton label={copy.importFile} onImport={onImport} />
      </div>
      {hint ? <p className="w-full body-3 text-muted">{hint}</p> : null}
    </header>
  );
}
