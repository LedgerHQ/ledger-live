import React from "react";
import { IconButton } from "@ledgerhq/lumen-ui-react";
import { Close } from "@ledgerhq/lumen-ui-react/symbols";
import type { DeviceOnboardingCloseBarProps } from "./types";

type WebCloseBarProps = Omit<DeviceOnboardingCloseBarProps, "hasExperimentalHeader"> &
  Readonly<{
    className?: string;
  }>;

export function DeviceOnboardingCloseBar({
  label,
  testID,
  onPress,
  className = "flex h-48 items-center justify-end px-16 pt-8",
}: WebCloseBarProps) {
  return (
    <div className={className}>
      {onPress ? (
        <IconButton
          appearance="no-background"
          size="md"
          icon={Close}
          aria-label={label}
          data-testid={testID}
          onClick={onPress}
        />
      ) : null}
    </div>
  );
}
