import { track } from "@shared/analytics";
import React from "react";
import { Success } from "../../components/Success";
import { useTranslation } from "~/context/Locale";
import { useGeneralSettingsRoute } from "LLM/features/Settings/hooks/useGeneralSettingsRoute";
import { BaseComposite, StackNavigatorProps } from "~/components/RootNavigator/types/helpers";
import { WalletSyncNavigatorStackParamList } from "~/components/RootNavigator/types/WalletSyncNavigator";

import { NavigatorName, ScreenName } from "~/const";
import { AnalyticsButton, AnalyticsPage } from "../../hooks/useLedgerSyncAnalytics";

type Props = BaseComposite<
  StackNavigatorProps<
    WalletSyncNavigatorStackParamList,
    ScreenName.WalletSyncManageInstancesSuccess
  >
>;

export function WalletSyncManageInstanceDeletionSuccess({ navigation, route }: Props) {
  const { t } = useTranslation();
  const getGeneralSettingsRoute = useGeneralSettingsRoute();
  const member = route.params?.member.name;
  function close(): void {
    track("button_clicked", {
      button: AnalyticsButton.Close,
      page: AnalyticsPage.RemoveInstanceSuccess,
    });
    navigation.popTo(
      NavigatorName.Settings,
      getGeneralSettingsRoute(navigation.getParent()?.getState()),
    );
  }

  return (
    <Success
      title={t("walletSync.walletSyncActivated.synchronizedInstances.success", {
        member,
      })}
      secondaryButton={{
        label: t("walletSync.success.close"),
        onPress: close,
      }}
      analyticsPage={AnalyticsPage.RemoveInstanceSuccess}
      testID="walletsync-remove-instance-success-title"
    />
  );
}
