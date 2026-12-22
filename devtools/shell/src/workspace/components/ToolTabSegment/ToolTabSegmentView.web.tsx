import { SegmentedControlButton } from "@ledgerhq/lumen-ui-react";
import { SplitMarker } from "../SplitMarker/SplitMarker";
import { ToolTabClose } from "../ToolTabClose/ToolTabClose";
import type { ToolTabSegmentViewModel } from "./useToolTabSegmentViewModel";

export function ToolTabSegmentView({
  value,
  label,
  isInSplit,
  title,
  tabIndex,
  onKeyDown,
  onClose,
}: ToolTabSegmentViewModel) {
  return (
    <SegmentedControlButton
      value={value}
      title={title}
      tabIndex={tabIndex}
      onKeyDown={onKeyDown}
      trailingContent={
        <>
          {isInSplit && <SplitMarker />}
          <ToolTabClose label={label} onClose={onClose} />
        </>
      }
    >
      {label}
    </SegmentedControlButton>
  );
}
