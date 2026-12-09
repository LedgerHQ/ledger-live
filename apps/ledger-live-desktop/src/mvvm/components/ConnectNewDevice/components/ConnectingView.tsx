import React from "react";
import { useTranslation } from "react-i18next";

import { StateLayout } from "./StateLayout";

export function ConnectingView(): React.ReactNode {
  const { t } = useTranslation();

  return (
    <StateLayout
      animation="loading"
      loopAnimation
      title={t("connectNewDevice.connecting.title")}
      testID="connect-new-device-connecting"
    />
  );
}
