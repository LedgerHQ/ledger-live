import React, { type ReactNode } from "react";
import { cn } from "@ledgerhq/lumen-design-core/cn";
import { ScrollEdge } from "./ScrollEdge";
import { useHorizontalScroll } from "./useHorizontalScroll";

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

/** Scrolls its children horizontally, with arrows on the edges that have more to show. */
export function HorizontalScroll({
  children,
  className,
  scrollContainerClassName,
  scrollContainerTestId,
  hideGradient,
  onScrollLeft,
  onScrollRight,
  ...rest
}: HorizontalScrollProps) {
  const { scrollContainerRef, isAtStart, isAtEnd, scrollLeft, scrollRight } = useHorizontalScroll();

  const handleScrollLeft = () => {
    onScrollLeft?.();
    scrollLeft();
  };
  const handleScrollRight = () => {
    onScrollRight?.();
    scrollRight();
  };

  return (
    <div className={cn("group relative", className)} {...rest}>
      {!isAtStart && (
        <ScrollEdge direction="left" onClick={handleScrollLeft} hideGradient={hideGradient} />
      )}
      <div
        ref={scrollContainerRef}
        data-testid={scrollContainerTestId}
        className={cn("scrollbar-none overflow-x-auto", scrollContainerClassName)}
      >
        {children}
      </div>
      {!isAtEnd && (
        <ScrollEdge direction="right" onClick={handleScrollRight} hideGradient={hideGradient} />
      )}
    </div>
  );
}
