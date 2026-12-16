import React from "react";
import { cn } from "@ledgerhq/lumen-design-core/cn";
import { ScrollEdge } from "./ScrollEdge";
import { ScrollEdgeGroup } from "./ScrollEdgeGroup";
import type { HorizontalScrollProps } from "./HorizontalScroll.types";
import { useHorizontalScroll } from "./useHorizontalScroll";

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
    <ScrollEdgeGroup className={className} {...rest}>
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
    </ScrollEdgeGroup>
  );
}
