import React from "react";
import { Box } from "@ledgerhq/lumen-ui-rnative";
import { InfoState } from "@shared/ui-info-state";
import { Trans } from "@shared/i18n";
import type { UpdatesAppliedScreenViewProps } from "./useUpdatesAppliedScreenViewModel";

export function UpdatesAppliedScreenView(props: UpdatesAppliedScreenViewProps) {
  const { productName, restoreBannerDescription, onPressFinish } = props;

  return (
    <Box lx={{ flex: 1, padding: "s16" }}>
      <InfoState
        preset="success"
        title={
          <Trans
            i18nKey={props.isRestoreOnly ? "osUpdates.restored.title" : "osUpdates.applied.title"}
            values={{ productName }}
          />
        }
        description={
          props.isRestoreOnly ? (
            <Trans i18nKey="osUpdates.restored.description" />
          ) : (
            <Trans i18nKey="osUpdates.applied.version" values={{ version: props.osVersion }} />
          )
        }
        banner={
          restoreBannerDescription
            ? { description: restoreBannerDescription, testID: "os-update-restore-banner" }
            : undefined
        }
        primaryCta={{ label: <Trans i18nKey="osUpdates.actions.finish" />, onPress: onPressFinish }}
        testID="os-update-applied-screen"
      />
    </Box>
  );
}
