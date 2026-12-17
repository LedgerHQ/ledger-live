import React, { type ReactNode } from "react";
import { Box, Text } from "@ledgerhq/lumen-ui-rnative";
import { InfoState } from "@shared/ui-info-state";
import { Trans } from "@shared/i18n";
import { RebootStepsPager } from "./RebootStepsPager";
import type { RebootTimedOutContentViewProps } from "./RebootTimedOutContentView.types";
import { renderRebootIllustration } from "./rebootIllustrations";

function Paragraph({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <Text typography="body2" lx={{ color: "muted", textAlign: "center" }}>
      {children}
    </Text>
  );
}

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
    <Box lx={{ alignItems: "center", gap: "s24", paddingTop: "s16", width: "full" }}>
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
                  <Paragraph>
                    <Trans i18nKey={`osUpdates.rebootTimedOut.turnOff.${turnOff}`} />
                  </Paragraph>
                ),
              },
              {
                id: "reconnect",
                content: (
                  <Paragraph>
                    <Trans
                      i18nKey={`osUpdates.rebootTimedOut.reconnect.${restartButton}`}
                      components={{
                        bold: <Text typography="body2SemiBold" lx={{ color: "muted" }} />,
                      }}
                    />
                  </Paragraph>
                ),
              },
              {
                id: "continueOnDesktop",
                content: (
                  <Paragraph>
                    <Trans i18nKey="osUpdates.rebootTimedOut.continueOnDesktop" />
                  </Paragraph>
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
    </Box>
  );
}
