import React from "react";
import { BaseConnectionErrorTypes, type ConnectionError } from "@ledgerhq/live-dmk-desktop";
import type { ConnectionErrorUIState } from "@ledgerhq/live-dmk-shared";
import { useTranslation } from "react-i18next";

import { InfoState } from "@shared/ui-info-state";

type ConnectionErrorStateProps = {
  state: ConnectionErrorUIState<ConnectionError>;
};

export function ConnectionErrorState({
  state,
}: Readonly<ConnectionErrorStateProps>): React.ReactNode {
  const { t } = useTranslation();

  if (state.error.type !== BaseConnectionErrorTypes.Unknown) {
    return null;
  }

  return (
    <InfoState
      preset="error"
      size="hug"
      title={t("deviceIntentExecutor.connectDevice.states.connectionError.errors.unknown.title")}
      description={t(
        "deviceIntentExecutor.connectDevice.states.connectionError.errors.unknown.description",
      )}
      banner={{
        title: t("deviceIntentExecutor.connectDevice.states.connectionError.errors.unknown.tip"),
      }}
      primaryCta={{
        label: t(
          "deviceIntentExecutor.connectDevice.states.connectionError.errors.unknown.cta.retry",
        ),
        onPress: state.retry,
      }}
      testID="device-intent-executor-connect-device-connection-error"
    />
  );
}
