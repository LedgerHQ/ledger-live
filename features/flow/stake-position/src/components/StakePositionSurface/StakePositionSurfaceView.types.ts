import type { ReactNode } from "react";

export type StakePositionSurfaceViewProps = Readonly<{
  isOpen: boolean;
  title: string;
  isTitleInHeader: boolean;
  onDismiss: () => void;
  onHidden?: () => void;
  isDismissible: boolean;
  children: ReactNode;
  testID?: string;
}>;
