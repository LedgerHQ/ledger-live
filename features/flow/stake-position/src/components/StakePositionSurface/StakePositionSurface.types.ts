import type { ReactNode } from "react";
import type { StakePositionHeading } from "../../types";

export type StakePositionSurfaceProps = Readonly<{
  isOpen: boolean;
  heading: StakePositionHeading;
  ticker: string;
  currencyName?: string;
  onDismiss: () => void;
  onHidden?: () => void;
  isDismissible: boolean;
  children: ReactNode;
  testID?: string;
}>;
