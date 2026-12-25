import React from "react";
import { InfoState } from "@shared/ui-info-state";
import { Trans } from "@shared/i18n";
import { RebootStepsPager } from "./RebootStepsPager";
import type { RebootTimedOutContentViewProps } from "./RebootTimedOutContentView.types";
import { renderRebootIllustration } from "./rebootIllustrations";

export function RebootTimedOutContentView({
  actionModelId,
  currentPage,
  onPageChange,
  activeStep,
  turnOff,
  restartButton,
  onContinue,
  onCancel,
}: RebootTimedOutContentViewProps) {
  return (
    <div className="flex w-full flex-col items-center gap-12">
      {renderRebootIllustration(actionModelId, activeStep)}
      <InfoState
        preset="text"
        size="hug"
        title={<Trans i18nKey="osUpdates.rebootTimedOut.title" />}
        content={
          <RebootStepsPager
            currentPage={currentPage}
            onPageChange={onPageChange}
            pages={[
              {
                id: "turnOff",
                content: (
                  <p className="body-2 text-center text-muted">
                    <Trans i18nKey={`osUpdates.rebootTimedOut.turnOff.${turnOff}`} />
                  </p>
                ),
              },
              {
                id: "reconnect",
                content: (
                  <p className="body-2 text-center text-muted">
                    <Trans
                      i18nKey={`osUpdates.rebootTimedOut.reconnect.${restartButton}`}
                      components={{ bold: <span className="body-2-semi-bold" /> }}
                    />
                  </p>
                ),
              },
            ]}
          />
        }
        primaryCta={{
          label: <Trans i18nKey="osUpdates.actions.continueOsUpdate" />,
          onPress: onContinue,
        }}
        secondaryCta={{
          label: <Trans i18nKey="osUpdates.actions.cancelOsUpdate" />,
          onPress: onCancel,
        }}
        testID="os-update-reboot-timed-out"
      />
    </div>
  );
}
