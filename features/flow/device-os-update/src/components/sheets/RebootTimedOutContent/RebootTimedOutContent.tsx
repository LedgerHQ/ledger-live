import React from "react";
import type { DeviceActionModelId } from "@features/platform-device-action-content";
import { RebootTimedOutContentView } from "./RebootTimedOutContentView";
import { useRebootTimedOutContentViewModel } from "./useRebootTimedOutContentViewModel";

type RebootTimedOutContentProps = Readonly<{
  actionModelId: DeviceActionModelId | null;
  onContinue: () => void;
  onCancel: () => void;
}>;

export function RebootTimedOutContent({
  actionModelId,
  onContinue,
  onCancel,
}: RebootTimedOutContentProps) {
  return (
    <RebootTimedOutContentView
      actionModelId={actionModelId}
      onContinue={onContinue}
      onCancel={onCancel}
      {...useRebootTimedOutContentViewModel(actionModelId)}
    />
  );
}
