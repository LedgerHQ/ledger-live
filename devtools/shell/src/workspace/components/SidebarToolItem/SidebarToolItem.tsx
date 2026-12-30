import type { MouseEvent } from "react";
import { cn } from "@ledgerhq/lumen-design-core/cn";
import type { ToolId } from "@devtools/registry";
import { SplitIcon } from "../SplitIcon";

type SidebarToolItemProps = Readonly<{
  id: ToolId;
  label: string;
  isActive: boolean;
  isOpenInOtherPane?: boolean;
  onOpen: (id: ToolId) => void;
  onOpenInSplit: (id: ToolId) => void;
}>;

const OPEN_IN_OTHER_PANE = "(open in the other pane)";

/** A compact row under its group entry, as nested items of a navigation sidebar. */
export function SidebarToolItem({
  id,
  label,
  isActive,
  isOpenInOtherPane = false,
  onOpen,
  onOpenInSplit,
}: SidebarToolItemProps) {
  const handleClick = (event: MouseEvent<HTMLButtonElement>) =>
    event.shiftKey ? onOpenInSplit(id) : onOpen(id);

  return (
    <button
      type="button"
      title={isOpenInOtherPane ? `${label} ${OPEN_IN_OTHER_PANE}` : label}
      aria-current={isActive ? "page" : undefined}
      onClick={handleClick}
      className={cn(
        "flex h-32 w-full min-w-0 items-center gap-8 rounded-sm px-8 text-start transition-colors focus-visible:outline-2 focus-visible:outline-focus",
        isActive
          ? "bg-muted-transparent body-2-semi-bold text-base hover:bg-muted-transparent-hover"
          : "body-2 text-muted hover:bg-base-transparent-hover hover:text-base",
      )}
    >
      <span className="truncate">{label}</span>
      {isOpenInOtherPane && (
        <>
          <span className="ms-auto flex shrink-0 text-muted">
            <SplitIcon aria-hidden size={14} />
          </span>
          <span className="sr-only">{OPEN_IN_OTHER_PANE}</span>
        </>
      )}
    </button>
  );
}
