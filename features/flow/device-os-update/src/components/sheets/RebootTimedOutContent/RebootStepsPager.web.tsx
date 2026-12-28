import React, { useRef, type MouseEvent, type ReactNode, type UIEvent } from "react";
import { PageIndicator } from "@ledgerhq/lumen-ui-react";

type RebootStepsPagerProps = Readonly<{
  pages: readonly Readonly<{ id: string; content: ReactNode }>[];
  /** 1-based, as `PageIndicator` counts. */
  currentPage: number;
  onPageChange: (page: number) => void;
}>;

/** `PageIndicator` renders one bare element per page, so the clicked dot's index is the page's. */
const clickedDotIndex = (target: EventTarget, totalPages: number) => {
  const dots = (target as HTMLElement).parentElement?.children;
  if (dots?.length !== totalPages) return -1;
  return Array.from(dots).indexOf(target as HTMLElement);
};

export function RebootStepsPager({ pages, currentPage, onPageChange }: RebootStepsPagerProps) {
  const scrollerRef = useRef<HTMLDivElement>(null);

  const onScroll = ({ currentTarget }: UIEvent<HTMLDivElement>) => {
    if (currentTarget.clientWidth === 0) return;
    onPageChange(Math.round(currentTarget.scrollLeft / currentTarget.clientWidth) + 1);
  };

  const onDotClick = ({ target }: MouseEvent<HTMLDivElement>) => {
    const scroller = scrollerRef.current;
    const index = clickedDotIndex(target, pages.length);
    if (!scroller || index < 0) return;
    scroller.scrollTo({ left: index * scroller.clientWidth, behavior: "smooth" });
  };

  return (
    <div className="-my-8 flex w-full flex-col items-center gap-16">
      <div
        ref={scrollerRef}
        className="flex w-full snap-x snap-mandatory overflow-x-auto scrollbar-none"
        onScroll={onScroll}
        data-testid="os-update-reboot-steps"
      >
        {pages.map(({ id, content }) => (
          <div key={id} className="w-full shrink-0 snap-start">
            {content}
          </div>
        ))}
      </div>
      <PageIndicator
        currentPage={currentPage}
        totalPages={pages.length}
        className="cursor-pointer"
        onClick={onDotClick}
        data-testid="os-update-reboot-steps-indicator"
      />
    </div>
  );
}
