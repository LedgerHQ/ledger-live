import { useEffect, useMemo, useRef, type TransitionEvent } from "react";
import type { ToolId } from "@devtools/registry";
import type { SidebarTool } from "../../types";

export type ToolTabStripProps = Readonly<{
  tabs: readonly SidebarTool[];
  activeId?: ToolId;
  splitId?: ToolId;
  onSelect: (id: ToolId) => void;
  onClose: (id: ToolId) => void;
}>;

/**
 * Lumen reads its scroll arrows on resize and on scroll, but its sliding pill moves by a transform
 * transition, which neither fires. A tab closed mid-transition leaves a stale arrow and fade, so a
 * scroll event asks it to read them again once the transition is over.
 */
const refreshScrollArrows = (event: TransitionEvent<HTMLElement>) =>
  event.currentTarget.firstElementChild?.dispatchEvent(new Event("scroll"));

const paneSideOf = (id: ToolId, activeId: ToolId | undefined, splitId: ToolId) => {
  if (id === splitId) return "right" as const;
  return id === activeId ? ("left" as const) : undefined;
};

const CHECKED_SEGMENT = '[role="radio"][aria-checked="true"]';

/** Lumen centres the selection once, on mount, so a tool opened later is revealed here. */
export function useToolTabStripViewModel({
  tabs,
  activeId,
  splitId,
  onSelect,
  onClose,
}: ToolTabStripProps) {
  const containerRef = useRef<HTMLFieldSetElement>(null);

  useEffect(() => {
    if (activeId === undefined) return;
    containerRef.current
      ?.querySelector(CHECKED_SEGMENT)
      ?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [activeId]);

  const segments = useMemo(
    () =>
      tabs.map(({ id, label }, index) => ({
        id,
        label,
        isInSplit: id === splitId,
        side: splitId === undefined ? undefined : paneSideOf(id, activeId, splitId),
        isTabStop: activeId === undefined ? index === 0 : id === activeId,
      })),
    [tabs, splitId, activeId],
  );

  return {
    containerRef,
    segments,
    selectedId: activeId ?? "",
    onSelect,
    onClose,
    refreshScrollArrows,
  };
}

export type ToolTabStripViewModel = ReturnType<typeof useToolTabStripViewModel>;
