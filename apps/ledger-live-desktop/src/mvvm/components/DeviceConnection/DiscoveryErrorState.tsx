import React from "react";
import { BaseDiscoveryErrorTypes, type DiscoveryError } from "@ledgerhq/live-dmk-desktop";
import type { DiscoveryErrorUIState } from "@ledgerhq/live-dmk-shared";
import { useTranslation } from "react-i18next";

import { InfoState } from "@shared/ui-info-state";

type DiscoveryErrorStateProps = {
  state: DiscoveryErrorUIState<DiscoveryError>;
};

export function DiscoveryErrorState({
  state,
}: Readonly<DiscoveryErrorStateProps>): React.ReactNode {
  const { t } = useTranslation();

  if (state.error.type !== BaseDiscoveryErrorTypes.Unknown) {
    return null;
  }

  const { retry } = state;

  return (
    <InfoState
      preset="error"
      size="hug"
      title={t("deviceIntentExecutor.connectDevice.states.discoveryError.errors.unknown.title")}
      description={t(
        "deviceIntentExecutor.connectDevice.states.discoveryError.errors.unknown.description",
      )}
      primaryCta={
        retry
          ? {
              label: t(
                "deviceIntentExecutor.connectDevice.states.discoveryError.errors.unknown.cta.retry",
              ),
              onPress: retry,
            }
          : undefined
      }
      testID="device-intent-executor-connect-device-discovery-error"
    />
  );
}
