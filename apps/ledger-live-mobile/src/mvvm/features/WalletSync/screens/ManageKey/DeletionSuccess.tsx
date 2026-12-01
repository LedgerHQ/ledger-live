import React from "react";
import { Success } from "../../components/Success";
import { useTranslation } from "~/context/Locale";
import { useGeneralSettingsRoute } from "LLM/features/Settings/hooks/useGeneralSettingsRoute";
import { BaseComposite, StackNavigatorProps } from "~/components/RootNavigator/types/helpers";
import { WalletSyncNavigatorStackParamList } from "~/components/RootNavigator/types/WalletSyncNavigator";

import { NavigatorName, ScreenName } from "~/const";
import { AnalyticsPage } from "../../hooks/useLedgerSyncAnalytics";

type Props = BaseComposite<
  StackNavigatorProps<
    WalletSyncNavigatorStackParamList,
    ScreenName.WalletSyncManageKeyDeleteSuccess
  >
>;

export function WalletSyncManageKeyDeletionSuccess({ navigation }: Props) {
  const { t } = useTranslation();
  const getGeneralSettingsRoute = useGeneralSettingsRoute();

  function close(): void {
    navigation.popTo(
      NavigatorName.Settings,
      getGeneralSettingsRoute(navigation.getParent()?.getState()),
    );
  }

  return (
    <Success
      title={t("walletSync.walletSyncActivated.manageKey.success")}
      desc={t("walletSync.walletSyncActivated.manageKey.successHint")}
      secondaryButton={{
        label: t("walletSync.success.close"),
        onPress: close,
        testID: "walletsync-deletion-success-close",
      }}
      analyticsPage={AnalyticsPage.DeleteBackupSuccess}
      testID="walletsync-delete-backup-success-title"
    />
  );
}
