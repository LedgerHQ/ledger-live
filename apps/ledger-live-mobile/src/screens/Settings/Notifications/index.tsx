import type { NotificationsSettings } from "~/reducers/types";
import { TrackScreen } from "@shared/analytics-react";
import { track } from "@shared/analytics";
import React, { useCallback, useMemo } from "react";
import { Platform } from "react-native";
import { useSelector, useDispatch } from "~/context/hooks";
import { useTranslation } from "~/context/Locale";
import { capitalize } from "lodash/fp";
import { Box, Switch, Text, Button, IconsLegacy } from "@ledgerhq/native-ui";
import SettingsNavigationScrollView from "../SettingsNavigationScrollView";
import SettingsRow from "~/components/SettingsRow";
import { trackWithRoute, updateIdentify } from "~/analytics";
import { notificationsSelector, trackingEnabledSelector } from "~/reducers/settings";
import { setNotifications } from "~/actions/settings";
import { useNotificationsData } from "LLM/features/NotificationsPrompt";
import { useNotificationsPermission } from "LLM/hooks/useNotificationsPermission";
import { updateUserPreferences } from "~/notifications/braze";
import { useFeature } from "@features/platform-feature-flags";
import { AuthorizationStatus } from "@react-native-firebase/messaging";
import { useRoute } from "@react-navigation/core";

const notificationsMapping: Record<keyof NotificationsSettings, string> = {
  areNotificationsAllowed: "allowed",
  announcementsCategory: "announcements",
  largeMoverCategory: "largeMover",
  transactionsAlertsCategory: "transactionsAlerts",
  totalMarketCap: "totalMarketCap",
  topGainersLosers: "topGainersLosers",
};

type NotificationRowProps = {
  disabled?: boolean;
  notificationKey: keyof NotificationsSettings;
  label?: string;
};

function NotificationSettingsRow({ disabled, notificationKey, label }: NotificationRowProps) {
  const dispatch = useDispatch();
  const notifications = useSelector(notificationsSelector);
  const isTrackedUser = useSelector(trackingEnabledSelector);
  const brazeOptOutIdentityCleanup = useFeature("brazeOptOutIdentityCleanup");
  const { markUserAsOptIn, markUserAsOptOut } = useNotificationsData();
  const { permissionStatus } = useNotificationsPermission();

  const { t } = useTranslation();

  const translationKey = notificationsMapping[notificationKey];
  const capitalizedKey = capitalize(translationKey);

  const onChange = useCallback(
    (value: boolean) => {
      dispatch(
        setNotifications({
          [notificationKey]: value,
        }),
      );

      if (notificationKey === "areNotificationsAllowed") {
        if (value === false) {
          markUserAsOptOut();
        }

        if (value === true && permissionStatus === AuthorizationStatus.AUTHORIZED) {
          markUserAsOptIn();
        }
      }

      track("toggle_clicked", {
        toggle: `Toggle_${capitalizedKey === "Allowed" ? "Allow" : capitalizedKey}`,
        enabled: value,
      });

      updateIdentify();
      updateUserPreferences(
        {
          ...notifications,
          [notificationKey]: value,
        },
        isTrackedUser,
        {
          brazeOptOutIdentityCleanup: brazeOptOutIdentityCleanup?.enabled ?? false,
        },
      );
    },
    [
      dispatch,
      notificationKey,
      capitalizedKey,
      notifications,
      isTrackedUser,
      brazeOptOutIdentityCleanup?.enabled,
      markUserAsOptOut,
      permissionStatus,
      markUserAsOptIn,
    ],
  );

  const title = t(`settings.notifications.${translationKey}.title`);

  return (
    <SettingsRow
      event={`${capitalizedKey}Row`}
      title={title}
      desc={t(`settings.notifications.${translationKey}.desc`)}
      label={label}
    >
      <Switch
        accessibilityLabel={title}
        checked={notifications[notificationKey]}
        disabled={disabled}
        onChange={onChange}
      />
    </SettingsRow>
  );
}

function NotificationsSettings() {
  const { t } = useTranslation();
  const notifications = useSelector(notificationsSelector);
  const { permissionStatus, requestPushNotificationsPermission } = useNotificationsPermission();

  const featureBrazePushNotifications = useFeature("brazePushNotifications");
  const hiddenNotificationCategories = useMemo(() => {
    const hiddenCategories = [];
    const categoriesToHide = featureBrazePushNotifications?.params?.notificationsCategories ?? [];

    for (const notificationsCategory of categoriesToHide) {
      if (!notificationsCategory?.displayed) {
        hiddenCategories.push(notificationsCategory?.category || "");
      }
    }

    return hiddenCategories;
  }, [featureBrazePushNotifications?.params?.notificationsCategories]);

  const featureTransactionsAlerts = useFeature("transactionsAlerts");
  const route = useRoute();

  const allowPushNotifications = useCallback(() => {
    trackWithRoute("button_clicked", route, {
      button: "Go to system settings",
    });
    requestPushNotificationsPermission();
  }, [requestPushNotificationsPermission, route]);

  const isOsPermissionAuthorized = permissionStatus === AuthorizationStatus.AUTHORIZED;

  const disableSubSettings = !notifications.areNotificationsAllowed;

  const platformData = useMemo(
    () =>
      Platform.OS === "ios"
        ? {
            osName: "iOS",
            ctaTransKey: "turnOnNotif",
            ctaIcon: IconsLegacy.NotificationsMedium,
          }
        : {
            osName: "Android",
            ctaTransKey: "goToSettings",
            ctaIcon: IconsLegacy.SettingsMedium,
          },
    [],
  );

  return (
    <SettingsNavigationScrollView>
      <TrackScreen category="Settings" name="Notifications" />

      <Box>
        {!isOsPermissionAuthorized ? (
          <Box p={6} bg={"neutral.c30"} mx={6} borderRadius={2}>
            <Text color={"neutral.c100"} variant={"large"} fontWeight={"semiBold"} mb={2}>
              {t(`settings.notifications.disabledNotifications.title`)}
            </Text>
            <Text color={"neutral.c70"} variant={"bodyLineHeight"}>
              {t(`settings.notifications.disabledNotifications.desc`, {
                platform: platformData.osName,
              })}
            </Text>
            <Button
              type={"main"}
              mt={6}
              onPress={allowPushNotifications}
              Icon={platformData.ctaIcon}
              iconPosition={"left"}
            >
              {t(`settings.notifications.disabledNotifications.${platformData.ctaTransKey}`)}
            </Button>
          </Box>
        ) : null}
        <Box opacity={isOsPermissionAuthorized ? 1 : 0.2}>
          <NotificationSettingsRow
            notificationKey={"areNotificationsAllowed"}
            disabled={!isOsPermissionAuthorized}
          />
        </Box>
        <Box opacity={isOsPermissionAuthorized && notifications.areNotificationsAllowed ? 1 : 0.2}>
          {hiddenNotificationCategories.includes("announcementsCategory") ? null : (
            <NotificationSettingsRow
              notificationKey={"announcementsCategory"}
              disabled={disableSubSettings}
            />
          )}
          {hiddenNotificationCategories.includes("largeMoverCategory") ? null : (
            <NotificationSettingsRow
              notificationKey={"largeMoverCategory"}
              disabled={disableSubSettings}
            />
          )}
          {featureTransactionsAlerts?.enabled &&
          hiddenNotificationCategories.includes("transactionsAlertsCategory") ? null : (
            <NotificationSettingsRow
              notificationKey={"transactionsAlertsCategory"}
              disabled={disableSubSettings}
            />
          )}
          {hiddenNotificationCategories.includes("totalMarketCap") ? null : (
            <NotificationSettingsRow
              notificationKey={"totalMarketCap"}
              disabled={disableSubSettings}
            />
          )}
          {hiddenNotificationCategories.includes("topGainersLosers") ? null : (
            <NotificationSettingsRow
              notificationKey={"topGainersLosers"}
              disabled={disableSubSettings}
            />
          )}
        </Box>
        <Box m={6}>
          <Text color="neutral.c70" variant="small" textAlign="center">
            {t("settings.notifications.disclaimer")}
          </Text>
        </Box>
      </Box>
    </SettingsNavigationScrollView>
  );
}

export default NotificationsSettings;
