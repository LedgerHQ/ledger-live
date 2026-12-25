import React from "react";
import { DialogBody, DialogHeader } from "@ledgerhq/lumen-ui-react";
import { TrackScreen } from "@shared/analytics-react";
import { InfoState } from "@shared/ui-info-state";
import { DialogBackgroundToneProvider } from "@shared/ui-info-state/web";
import { quitConfirmationTestIds } from "../../testIds";
import { FunnelDialog } from "../FunnelDialog/FunnelDialog";
import type { QuitConfirmationViewProps } from "./QuitConfirmation.types";

export function QuitConfirmationView({
  isOpen,
  title,
  description,
  restart,
  leaveLabel,
  continueLabel,
  screenTracking,
  onLeave,
  onContinue,
  onDismiss = onContinue,
}: QuitConfirmationViewProps) {
  return (
    <FunnelDialog
      isOpen={isOpen}
      onClose={onDismiss}
      ariaLabel={title}
      testID={quitConfirmationTestIds.sheet}
    >
      <DialogBackgroundToneProvider>
        {isOpen && screenTracking ? (
          <TrackScreen {...screenTracking} refreshSource={false} />
        ) : null}
        <DialogHeader density="compact" onClose={onDismiss} />
        <DialogBody className="flex flex-col px-24 pb-24">
          <InfoState
            preset="info"
            size="hug"
            title={title}
            description={`${description}\n${restart}`}
            primaryCta={{
              label: leaveLabel,
              onPress: onLeave,
              testID: quitConfirmationTestIds.leave,
            }}
            secondaryCta={{
              label: continueLabel,
              onPress: onContinue,
              testID: quitConfirmationTestIds.continue,
            }}
          />
        </DialogBody>
      </DialogBackgroundToneProvider>
    </FunnelDialog>
  );
}
