import React from "react";
import { Banner, Box, Switch, Text } from "@ledgerhq/lumen-ui-rnative";
import { SettingsScrollView } from "@features/flow-settings/native";
import RequiresBLE from "~/components/RequiresBLE";
import BluetoothRequirementsDrawer from "~/components/RequiresBLE/BluetoothRequirementsDrawer";

type SwitchRowProps = Readonly<{
  label: string;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
}>;

function SwitchRow({ label, checked, onCheckedChange }: SwitchRowProps) {
  return (
    <Box lx={{ flexDirection: "row", alignItems: "center", gap: "s16" }}>
      <Text typography="body2" lx={{ color: "base", flex: 1 }}>
        {label}
      </Text>
      <Switch accessibilityLabel={label} checked={checked} onCheckedChange={onCheckedChange} />
    </Box>
  );
}

import type { useBluetoothAndLocationViewModel } from "./useBluetoothAndLocationViewModel";

export function BluetoothAndLocationView({
  openSettings,
  onOpenSettingsChange,
  useCustomizedRequirements,
  onUseCustomizedRequirementsChange,
  isBleRequired,
  onBleRequiredChange,
  doesBleNeedScanning,
  onBleNeedScanningChange,
  isRequireCustomizedBluetoothEnabled,
  onUserClose,
  bluetoothRequirementsState,
  retryRequestOnIssue,
  cannotRetryRequest,
}: ReturnType<typeof useBluetoothAndLocationViewModel>) {
  return (
    <SettingsScrollView>
      <Box lx={{ paddingHorizontal: "s16", gap: "s16" }}>
        <SwitchRow
          label="Use customizable bluetooth requirements - a drawer is used to display issues"
          checked={useCustomizedRequirements}
          onCheckedChange={onUseCustomizedRequirementsChange}
        />
        <SwitchRow
          label="Open settings: on a permission denied or service disabled, go to settings and does not prompt the user"
          checked={openSettings}
          onCheckedChange={onOpenSettingsChange}
        />
        {useCustomizedRequirements ? (
          <>
            <SwitchRow
              label={`Need bluetooth ${isBleRequired ? "🔵" : "🔴"}`}
              checked={isBleRequired}
              onCheckedChange={onBleRequiredChange}
            />
            <SwitchRow
              label={`Need bluetooth for scanning ? ${doesBleNeedScanning ? "📡" : "🗣"}`}
              checked={doesBleNeedScanning}
              onCheckedChange={onBleNeedScanningChange}
            />
            <BluetoothRequirementsDrawer
              isOpenedOnIssue={isRequireCustomizedBluetoothEnabled}
              onUserClose={onUserClose}
              bluetoothRequirementsState={bluetoothRequirementsState}
              retryRequestOnIssue={retryRequestOnIssue}
              cannotRetryRequest={cannotRetryRequest}
            />
            {bluetoothRequirementsState === "all_respected" ? (
              <Banner
                appearance="info"
                title="We have all the permissions for the services and they are enabled ✅"
              />
            ) : bluetoothRequirementsState === "unknown" ? (
              <Banner appearance="info" title="Unknwon state on permissions/services 🤷" />
            ) : (
              <Banner appearance="error" title="Missing some permissions/services ..." />
            )}
          </>
        ) : (
          <RequiresBLE forceOpenSettingsOnErrorButton={openSettings}>
            <Banner
              appearance="info"
              title="We have all the permissions for the services and they are enabled ✅"
            />
          </RequiresBLE>
        )}
      </Box>
    </SettingsScrollView>
  );
}
