import { cn } from "@ledgerhq/lumen-design-core/cn";
import { SplitIcon } from "../SplitIcon";
import type { ToolListItemViewModel } from "./useToolListItemViewModel";

export function ToolListItemView({
  label,
  isActive,
  isOpenInOtherPane,
  onPress,
}: Readonly<ToolListItemViewModel>) {
  return (
    <button
      type="button"
      aria-current={isActive ? "page" : undefined}
      onClick={onPress}
      className={cn(
        "flex h-44 w-full min-w-0 items-center gap-8 rounded-md px-12 text-start text-base transition-colors hover:bg-base-transparent-hover focus-visible:outline-2 focus-visible:outline-focus",
        isActive ? "bg-muted-transparent body-1-semi-bold" : "body-1",
      )}
    >
      <span className="truncate">{label}</span>
      {isOpenInOtherPane && (
        <>
          <span className="ms-auto flex shrink-0 text-muted">
            <SplitIcon aria-hidden size={14} />
          </span>
          <span className="sr-only">(open in the other pane)</span>
        </>
      )}
    </button>
  );
}
