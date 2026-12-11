import { useTranslation } from "@shared/i18n";

export function useTransactionsAlertsToolLabels() {
  const { t } = useTranslation();
  return {
    info: t("settings.debug.transactionsAlerts.info"),
    fetchError: t("settings.debug.transactionsAlerts.fetchError"),
    featureFlagOn: t("settings.debug.transactionsAlerts.featureFlagOn"),
    featureFlagOff: t("settings.debug.transactionsAlerts.featureFlagOff"),
    notificationsOn: t("settings.debug.transactionsAlerts.notificationsOn"),
    notificationsOff: t("settings.debug.transactionsAlerts.notificationsOff"),
    chainwatchUrl: t("settings.debug.transactionsAlerts.chainwatchUrl"),
    supportedChains: t("settings.debug.transactionsAlerts.supportedChains"),
    nothingRegistered: t("settings.debug.transactionsAlerts.nothingRegistered"),
  };
}
