import type { ReactNode } from "react";

export type HorizontalScrollProps = Readonly<{
  children: ReactNode;
  className?: string;
  scrollContainerClassName?: string;
  scrollContainerTestId?: string;
  hideGradient?: boolean;
  onScrollLeft?: () => void;
  onScrollRight?: () => void;
  "data-testid"?: string;
}>;
