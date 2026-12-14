import { useCallback, useMemo } from "react";
import { useNotificationsSettingsLabels } from "./copy/useNotificationsSettingsLabels";
import { getNotificationsRows, shouldShowOsPermissionBanner } from "./logic/notificationsRows";
import type {
  NotificationsSettingsProps,
  NotificationsSettingsViewProps,
} from "./NotificationsSettings.types";
import { useNotificationsSettingsPort } from "./useNotificationsSettingsPort";
import { trackNotificationToggle, trackOsPermissionBannerPress } from "./tracking";

export function useNotificationsSettingsViewModel({
  testID,
}: NotificationsSettingsProps): NotificationsSettingsViewProps {
  const { values, setValue, requestOsPermission } = useNotificationsSettingsPort();
  const labels = useNotificationsSettingsLabels();

  const rows = useMemo(
    () =>
      getNotificationsRows(values).map(({ key, value, disabled }) => ({
        id: key,
        ...labels.rows[key],
        disabled,
        testID: `settings-notifications-${key}`,
        trailing: {
          type: "toggle" as const,
          value,
          onToggle: (enabled: boolean) => {
            setValue({ key, value: enabled });
            trackNotificationToggle(key, enabled);
          },
        },
      })),
    [values, labels, setValue],
  );

  const onPressOsPermissionBanner = useCallback(() => {
    trackOsPermissionBannerPress();
    requestOsPermission();
  }, [requestOsPermission]);

  const osPermissionBanner = useMemo(
    () =>
      shouldShowOsPermissionBanner(values)
        ? { ...labels.osPermissionBanner, onPressAction: onPressOsPermissionBanner }
        : null,
    [values, labels, onPressOsPermissionBanner],
  );

  return { rows, osPermissionBanner, testID };
}
