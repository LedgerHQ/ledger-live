import type { ReactNode } from "react";

export type FloatingButtonProps = Readonly<{
  children: ReactNode;
  width?: number;
  height?: number;
  initialTopOffset?: number;
  zIndex?: number;
  testID?: string;
  /** @platform web localStorage key used to persist and restore the dragged position. */
  storageKey?: string;
  /** @platform web Accessible label and tooltip for the drag handle. */
  dragHandleLabel?: string;
}>;
