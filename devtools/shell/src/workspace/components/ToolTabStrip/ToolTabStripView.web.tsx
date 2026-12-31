import { SegmentedControl } from "@ledgerhq/lumen-ui-react";
import { ToolTabSegment } from "../ToolTabSegment/ToolTabSegment";
import type { ToolTabStripViewModel } from "./useToolTabStripViewModel";

/**
 * Lumen's segmented control: it scrolls sideways with its own arrows. The group is named by the
 * wrapper, as Lumen spreads its props on an outer div and leaves its radiogroup unnamed.
 */
export function ToolTabStripView({
  containerRef,
  segments,
  selectedId,
  onSelect,
  onClose,
  refreshScrollArrows,
}: Readonly<ToolTabStripViewModel>) {
  return (
    <fieldset
      ref={containerRef}
      aria-label="Open tools"
      data-testid="tool-tab-strip"
      className="m-0 min-w-0 max-w-full self-start border-0 p-0"
    >
      <SegmentedControl
        tabLayout="fit"
        selectedValue={selectedId}
        onSelectedChange={onSelect}
        onTransitionEnd={refreshScrollArrows}
      >
        {segments.map(({ id, label, isInSplit, side, isTabStop }) => (
          <ToolTabSegment
            key={id}
            value={id}
            label={label}
            isInSplit={isInSplit}
            side={side}
            isTabStop={isTabStop}
            onClose={onClose}
          />
        ))}
      </SegmentedControl>
    </fieldset>
  );
}
