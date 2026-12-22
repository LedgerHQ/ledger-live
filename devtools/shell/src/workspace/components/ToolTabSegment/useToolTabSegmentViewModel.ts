import { useCallback, type KeyboardEvent } from "react";
import type { ToolId } from "@devtools/registry";
import { IN_SPLIT } from "../SplitMarker/SplitMarker";
import { segmentAfterClose, segmentForKey } from "../../utils/segmentNavigation";

export type ToolTabSegmentProps = Readonly<{
  value: ToolId;
  label: string;
  isInSplit: boolean;
  isTabStop: boolean;
  onClose: (id: ToolId) => void;
}>;

const CLOSE_KEYS = new Set(["Delete", "Backspace"]);

/**
 * The keyboard side of a radio group, which Lumen leaves out: the arrows, Home and End move the
 * selection, and only the selected segment is a tab stop. The close handle is mouse-only, so the
 * focused segment closes with Delete or Backspace, after handing the focus to a neighbour.
 */
export function useToolTabSegmentViewModel({
  value,
  label,
  isInSplit,
  isTabStop,
  onClose,
}: ToolTabSegmentProps) {
  const onKeyDown = useCallback(
    (event: KeyboardEvent<HTMLElement>) => {
      if (CLOSE_KEYS.has(event.key)) {
        event.preventDefault();
        segmentAfterClose(event.currentTarget)?.focus();
        onClose(value);
        return;
      }
      const target = segmentForKey(event.currentTarget, event.key);
      if (!target) return;
      event.preventDefault();
      target.focus();
      target.click();
    },
    [value, onClose],
  );

  return {
    value,
    label,
    isInSplit,
    title: isInSplit ? `${label} ${IN_SPLIT}` : label,
    tabIndex: isTabStop ? 0 : -1,
    onKeyDown,
    onClose: useCallback(() => onClose(value), [value, onClose]),
  };
}

export type ToolTabSegmentViewModel = ReturnType<typeof useToolTabSegmentViewModel>;
