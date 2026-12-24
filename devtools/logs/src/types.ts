/** `waiting`: connected to an app that has not sent its logs yet. */
export type LiveLogsStatus = "live" | "waiting" | "disconnected";

/** The logs of a running app. Keep the same reference between renders. */
export interface LiveLogsSource {
  /** Shown to the user, to tell this app from an imported file. */
  readonly name: string;
  /** Logs are in the format of the app's own export, newest first. */
  getSnapshot(): { readonly status: LiveLogsStatus; readonly logs: readonly unknown[] };
  subscribe(onChange: () => void): () => void;
}

/** What the tool takes on every platform. */
export interface LogsToolSharedProps {
  /** Without it, the tool only reads imported files. */
  readonly live?: LiveLogsSource;
  /** The app's own export of its logs. By default the tool saves the logs it shows. */
  readonly onExport?: () => void;
}
