import type { LogsToolSharedProps } from "../types";

export interface LogsToolProps extends LogsToolSharedProps {
  /** Opens a block explorer link. Opens a browser tab by default. */
  readonly onOpenUrl?: (url: string) => void;
}
