import type { SessionReconnect, SessionReconnectState } from "../../hooks/useSessionReconnect";

export type ReconnectSheetProps = Readonly<{
  connection: SessionReconnect | null;
  productName: string;
  suspendSheets: boolean;
  /** Replaces the default close, which only hides the sheet until the next connection state. */
  onQuit?: () => void;
  /** Overrides the default external help link (e.g. Desktop routes to `/USBTroubleshooting`). */
  onGetHelp?: () => void;
}>;

export type ReconnectSheetViewProps = Readonly<{
  state: SessionReconnectState;
  isOpen: boolean;
  title: string;
  description: string;
  retryLabel: string;
  helpLabel: string;
  onRetry: () => void;
  onGetHelp: () => void;
  onClose: () => void;
}>;
