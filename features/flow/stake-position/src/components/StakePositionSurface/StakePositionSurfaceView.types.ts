import type { ReactNode } from "react";

export type StakePositionSurfaceViewProps = Readonly<{
  isOpen: boolean;
  title: string;
  isTitleInHeader: boolean;
  /** @platform native The sheet fills the screen, below a fixed offset, instead of fitting its content. */
  isFullHeight: boolean;
  onDismiss: () => void;
  onHidden?: () => void;
  isDismissible: boolean;
  children: ReactNode;
  testID?: string;
}>;
