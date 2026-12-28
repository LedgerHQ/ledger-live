import React from "react";
import { IconButton } from "@ledgerhq/lumen-ui-react";
import { ChevronLeft, ChevronRight } from "@ledgerhq/lumen-ui-react/symbols";
import { useTranslation } from "@shared/i18n";
import { cn } from "@ledgerhq/lumen-design-core/cn";

type ScrollEdgeProps = Readonly<{
  direction: "left" | "right";
  onClick: () => void;
  hideGradient?: boolean;
}>;

const CONFIG = {
  left: {
    icon: ChevronLeft,
    className: "left-0 pl-8",
    gradientClassName: "left-0 bg-gradient-to-r from-gradient-100 to-gradient-0",
  },
  right: {
    icon: ChevronRight,
    className: "right-0 pr-8",
    gradientClassName: "right-0 bg-gradient-to-l from-gradient-100 to-gradient-0",
  },
} as const;

export function ScrollEdge({ direction, onClick, hideGradient }: ScrollEdgeProps) {
  const { t } = useTranslation();
  const { icon, className, gradientClassName } = CONFIG[direction];
  const ariaLabel = direction === "left" ? t("common.scrollLeft") : t("common.scrollRight");

  return (
    <div
      className={cn("absolute inset-y-0 z-10 flex items-center", className)}
      data-testid={`scroll-arrow-${direction}`}
    >
      {!hideGradient && (
        <div className={cn("pointer-events-none absolute inset-y-0 w-48", gradientClassName)} />
      )}
      <div className="relative opacity-0 transition-opacity focus-within:opacity-100 group-hover/horizontal-scroll:opacity-100">
        <IconButton
          icon={icon}
          size="sm"
          appearance="gray"
          aria-label={ariaLabel}
          onClick={onClick}
        />
      </div>
    </div>
  );
}
