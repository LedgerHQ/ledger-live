import React from "react";
import { IconButton } from "@ledgerhq/lumen-ui-react";
import { Close } from "@ledgerhq/lumen-ui-react/symbols";
import type { DeviceOnboardingCloseBarProps } from "./types";

type WebCloseBarProps = Omit<DeviceOnboardingCloseBarProps, "hasExperimentalHeader">;

export function DeviceOnboardingCloseBar({ label, testID, onPress }: WebCloseBarProps) {
  if (!onPress) return null;

  return (
    <div className="pointer-events-none absolute inset-x-0 top-0 z-10 flex justify-end px-24 pt-[28px]">
      <IconButton
        appearance="no-background"
        size="md"
        icon={Close}
        aria-label={label}
        data-testid={testID}
        className="pointer-events-auto [-webkit-app-region:no-drag]"
        onClick={onPress}
      />
    </div>
  );
}
