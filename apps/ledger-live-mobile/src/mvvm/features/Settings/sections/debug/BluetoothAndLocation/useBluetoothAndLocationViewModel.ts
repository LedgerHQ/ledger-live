import { useCallback, useState } from "react";
import { useDebouncedRequireBluetooth } from "~/components/RequiresBLE/hooks/useRequireBluetooth";

export function useBluetoothAndLocationViewModel() {
  const [openSettings, setOpenSettings] = useState(false);
  const [useCustomizedRequirements, setUseCustomizedRequirements] = useState(true);
  const [isBleRequired, setIsBleRequired] = useState(false);
  const [doesBleNeedScanning, setDoesBleNeedScanning] = useState(false);

  const isRequireCustomizedBluetoothEnabled = useCustomizedRequirements && isBleRequired;

  const onUseCustomizedRequirementsChange = useCallback((value: boolean) => {
    setUseCustomizedRequirements(value);
    if (!value) setIsBleRequired(false);
  }, []);

  const onUserClose = useCallback(() => {
    setIsBleRequired(false);
  }, []);

  const { bluetoothRequirementsState, retryRequestOnIssue, cannotRetryRequest } =
    useDebouncedRequireBluetooth({
      requiredFor: doesBleNeedScanning ? "scanning" : "connecting",
      isHookEnabled: isRequireCustomizedBluetoothEnabled,
    });

  return {
    openSettings,
    onOpenSettingsChange: setOpenSettings,
    useCustomizedRequirements,
    onUseCustomizedRequirementsChange,
    isBleRequired,
    onBleRequiredChange: setIsBleRequired,
    doesBleNeedScanning,
    onBleNeedScanningChange: setDoesBleNeedScanning,
    isRequireCustomizedBluetoothEnabled,
    onUserClose,
    bluetoothRequirementsState,
    retryRequestOnIssue,
    cannotRetryRequest,
  };
}
