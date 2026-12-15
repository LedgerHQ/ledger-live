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
  "data-testid"?: string;
}>;

/** Scrolls its children horizontally, with arrows on the edges that have more to show. */
export function HorizontalScroll({
  children,
  className,
  scrollContainerClassName,
  scrollContainerTestId,
  hideGradient,
  ...rest
}: HorizontalScrollProps) {
  const { scrollContainerRef, isAtStart, isAtEnd, scrollLeft, scrollRight } = useHorizontalScroll();

  return (
    <div className={cn("group relative", className)} {...rest}>
      {!isAtStart && (
        <ScrollEdge direction="left" onClick={scrollLeft} hideGradient={hideGradient} />
      )}
      <div
        ref={scrollContainerRef}
        data-testid={scrollContainerTestId}
        className={cn("scrollbar-none overflow-x-auto", scrollContainerClassName)}
      >
        {children}
      </div>
      {!isAtEnd && (
        <ScrollEdge direction="right" onClick={scrollRight} hideGradient={hideGradient} />
      )}
    </div>
  );
}
