import { Tag } from "@ledgerhq/lumen-ui-rnative";
import { memo } from "react";

export interface FlagEnableIndicatorProps {
  readonly enabled: boolean;
}

function FlagEnableIndicatorComponent({ enabled }: FlagEnableIndicatorProps) {
  return <Tag size="sm" appearance={enabled ? "success" : "gray"} label={enabled ? "On" : "Off"} />;
}

export const FlagEnableIndicator = memo(FlagEnableIndicatorComponent);
