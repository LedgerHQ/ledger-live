import React from "react";
import { useTranslation } from "react-i18next";

import type { AnimationTheme } from "../animations";
import { StateLayout } from "./StateLayout";

type ConnectingViewProps = {
  theme: AnimationTheme;
};

export function ConnectingView({ theme }: Readonly<ConnectingViewProps>): React.ReactNode {
  const { t } = useTranslation();

  return (
    <StateLayout
      animation="loading"
      theme={theme}
      loopAnimation
      title={t("connectNewDevice.connecting.title")}
      testID="connect-new-device-connecting"
    />
  );
}
