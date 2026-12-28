import { SegmentedControlButton } from "@ledgerhq/lumen-ui-react";
import { SplitMarker } from "../SplitMarker/SplitMarker";
import { ToolTabClose } from "../ToolTabClose/ToolTabClose";
import type { ToolTabSegmentViewModel } from "./useToolTabSegmentViewModel";

export function ToolTabSegmentView({
  value,
  label,
  isInSplit,
  side,
  title,
  tabIndex,
  onKeyDown,
  onClose,
}: Readonly<ToolTabSegmentViewModel>) {
  return (
    <SegmentedControlButton
      value={value}
      className="py-10"
      title={title}
      tabIndex={tabIndex}
      onKeyDown={onKeyDown}
      trailingContent={
        <>
          {(side || isInSplit) && <SplitMarker side={side} isInSplit={isInSplit} />}
          <ToolTabClose label={label} onClose={onClose} />
        </>
      }
    >
      {label}
    </SegmentedControlButton>
  );
}
