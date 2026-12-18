import { Tag } from "@ledgerhq/lumen-ui-react";

export interface FlagEnableIndicatorProps {
  readonly enabled: boolean;
}

export function FlagEnableIndicator({ enabled }: FlagEnableIndicatorProps) {
  return <Tag size="sm" appearance={enabled ? "success" : "gray"} label={enabled ? "On" : "Off"} />;
}
