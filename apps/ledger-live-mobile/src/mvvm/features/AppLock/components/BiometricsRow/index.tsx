import { KeepProtectionSheet } from "@features/flow-app-password-removal";
import { Switch } from "@ledgerhq/native-ui";
import React from "react";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import SettingsRow from "~/components/SettingsRow";
import { useTranslation } from "~/context/Locale";
import useAppLockBiometricsRowViewModel from "./useAppLockBiometricsRowViewModel";

export function AppLockBiometricsRow(): React.JSX.Element | null {
  const { t } = useTranslation();
  const { bottom: bottomInset } = useSafeAreaInsets();
  const { availability, isEnabled, biometricsName, onValueChange, isRefusing, onRefusalClose } =
    useAppLockBiometricsRowViewModel();

  // Hidden rather than disabled where there are none: nothing the user could act on from here.
  if (availability?.status !== "available") {
    return null;
  }

  const title = t("appLock.biometrics.title", { biometricsType: biometricsName });

  return (
    <>
      <SettingsRow
        event="AppLockBiometricsRow"
        title={title}
        desc={t("appLock.biometrics.desc", { biometricsType: biometricsName })}
      >
        <Switch
          accessibilityLabel={title}
          checked={isEnabled}
          onChange={onValueChange}
          testID="biometrics-settings-switch"
        />
      </SettingsRow>

      <KeepProtectionSheet
        isOpen={isRefusing}
        protection="biometrics"
        biometricsKind={availability.kind}
        bottomInset={bottomInset}
        onClose={onRefusalClose}
      />
    </>
  );
}
