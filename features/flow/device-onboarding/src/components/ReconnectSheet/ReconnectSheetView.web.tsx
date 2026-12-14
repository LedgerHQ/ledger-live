import React from "react";
import { DialogBody, DialogHeader, Spinner } from "@ledgerhq/lumen-ui-react";
import { InfoState } from "@shared/ui-info-state";
import { DialogBackgroundToneProvider } from "@shared/ui-info-state/web";
import { reconnectSheetTestIds } from "../../testIds";
import { FunnelDialog } from "../FunnelDialog/FunnelDialog";
import type { ReconnectSheetViewProps } from "./ReconnectSheet.types";

const ignoreDismissal = () => undefined;

export function ReconnectSheetView({
  state,
  isOpen,
  title,
  description,
  retryLabel,
  helpLabel,
  onRetry,
  onGetHelp,
  onClose,
}: ReconnectSheetViewProps) {
  const reconnecting = state === "reconnecting";

  return (
    <FunnelDialog
      isOpen={isOpen}
      onClose={ignoreDismissal}
      ariaLabel={title}
      testID={reconnecting ? reconnectSheetTestIds.reconnecting : reconnectSheetTestIds.failed}
    >
      <DialogBackgroundToneProvider>
        <DialogHeader density="compact" onClose={onClose} />
        <DialogBody className="flex flex-col px-24 pb-24">
          {reconnecting ? (
            <InfoState
              preset="illustration"
              illustration={<Spinner size={56} />}
              size="hug"
              title={title}
              description={description}
            />
          ) : (
            <InfoState
              preset="error"
              size="hug"
              title={title}
              description={description}
              primaryCta={{
                label: retryLabel,
                onPress: onRetry,
                testID: reconnectSheetTestIds.retry,
              }}
              secondaryCta={{
                label: helpLabel,
                onPress: onGetHelp,
                testID: reconnectSheetTestIds.help,
              }}
            />
          )}
        </DialogBody>
      </DialogBackgroundToneProvider>
    </FunnelDialog>
  );
}
