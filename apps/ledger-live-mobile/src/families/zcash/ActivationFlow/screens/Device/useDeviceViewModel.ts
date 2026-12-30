import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useTheme } from "@react-navigation/native";
import { track } from "@shared/analytics";
import type { ZcashAccountBridge } from "@ledgerhq/coin-zcash/bridge/index";
import type { ZcashAccount } from "@ledgerhq/coin-zcash/types";
import { ZcashShieldedNotSupportedOnDevice } from "@ledgerhq/coin-zcash/types";
import { getMainAccount } from "@ledgerhq/live-common/account/helpers";
import { getAccountBridge } from "@ledgerhq/live-common/bridge/index";
import type { Device } from "@ledgerhq/live-common/hw/actions/types";
import type { AppResult } from "@ledgerhq/live-common/hw/actions/app";
import { DeviceModelId } from "@ledgerhq/types-devices";
import { useTranslation } from "~/context/Locale";
import { useSelector } from "~/context/hooks";
import { accountsSelector } from "~/reducers/accounts";
import { useAppDeviceAction } from "~/hooks/deviceActions";
import { ScreenName } from "~/const";
import { getStackNavigatorConfig } from "~/navigation/navigatorConfig";
import type { StackNavigatorProps } from "~/components/RootNavigator/types/helpers";
import { useActivationFlow } from "../../ActivationFlowContext";
import type { ZcashActivationFlowParamList } from "../../types";
import {
  getEnableFailureReason,
  ZCASH_PRIVATE_BALANCE_ENABLE_FAILED,
} from "../../../zcashActivationTracking";

export type DeviceProps = StackNavigatorProps<
  ZcashActivationFlowParamList,
  ScreenName.ZcashActivationDevice
>;

export function useDeviceViewModel({ navigation, route }: DeviceProps) {
  const { t } = useTranslation();
  const { accountId } = route.params;
  const account = useSelector(accountsSelector).find(a => a.id === accountId);
  const mainAccount = account ? getMainAccount(account) : null;
  const action = useAppDeviceAction();
  const { setExportedKey } = useActivationFlow();

  const [device, setDevice] = useState<Device | null | undefined>();
  const [exporting, setExporting] = useState(false);
  const [exportDevice, setExportDevice] = useState<Device | null>(null);
  const [error, setError] = useState<Error | null>(null);
  const requestSent = useRef(false);

  const request = useMemo(() => ({ account: mainAccount ?? undefined }), [mainAccount]);

  const trackFailure = useCallback((failure: Error) => {
    track(ZCASH_PRIVATE_BALANCE_ENABLE_FAILED, {
      flow: "exportUfvk",
      currency: "zcash",
      reason: getEnableFailureReason(failure),
    });
  }, []);

  const fail = useCallback(
    (failure: Error) => {
      trackFailure(failure);
      setExporting(false);
      setError(failure);
    },
    [trackFailure],
  );

  const onAppResult = useCallback(
    async ({ device: connected }: AppResult) => {
      if (requestSent.current || !mainAccount) return;
      requestSent.current = true;

      if (connected.modelId === DeviceModelId.nanoS) {
        fail(new ZcashShieldedNotSupportedOnDevice());
        return;
      }

      setExportDevice(connected);
      setExporting(true);
      try {
        const bridge = (await getAccountBridge(mainAccount)) as unknown as ZcashAccountBridge;
        const { viewKey } = await bridge.getFullViewingKey(mainAccount as unknown as ZcashAccount, {
          deviceId: connected.deviceId,
          path: mainAccount.freshAddressPath,
        });

        const shieldedAddress = await bridge.deriveShieldedAddress(viewKey).catch(() => null);
        setExportedKey(viewKey, shieldedAddress);
        navigation.replace(ScreenName.ZcashActivationConfirmation, { accountId });
      } catch (exportError) {
        fail(exportError instanceof Error ? exportError : new Error(String(exportError)));
      }
    },
    [mainAccount, fail, setExportedKey, navigation, accountId],
  );

  const onRetry = useCallback(() => {
    requestSent.current = false;
    setError(null);
    setExporting(false);
    setExportDevice(null);
    setDevice(undefined);
  }, []);

  const onClose = useCallback(() => {
    navigation.getParent()?.goBack();
  }, [navigation]);

  const { dark, colors } = useTheme();

  // While the device holds the export, leaving would drop a key the user is approving.
  useLayoutEffect(() => {
    navigation.setOptions({
      headerBackVisible: !exporting,
      gestureEnabled: !exporting,
      headerRight: exporting ? () => null : getStackNavigatorConfig(colors, true).headerRight,
    });
  }, [navigation, exporting, colors]);

  useEffect(() => {
    if (!exporting) return undefined;
    return navigation.addListener("beforeRemove", event => {
      if (event.data.action.type !== "REPLACE") event.preventDefault();
    });
  }, [navigation, exporting]);
  const theme: "dark" | "light" = dark ? "dark" : "light";

  return {
    t,
    theme,
    action,
    request,
    device,
    exportDevice,
    exporting,
    error,
    onSelectDevice: setDevice,
    onAppResult,
    // The device modal shows its own error and recovery actions, such as a firmware update.
    onDeviceActionError: trackFailure,
    onDeviceActionClose: useCallback(() => setDevice(undefined), []),
    onRetry,
    onClose,
    trackScreen: error
      ? {
          category: "Export ZCash key",
          name: "Step Confirmation Error",
          flow: "exportUfvk",
          currency: "zcash",
        }
      : {
          category: "Export ZCash key",
          name: "Step device",
          flow: "exportUfvk",
          currency: "zcash",
        },
  };
}

export type DeviceViewModel = ReturnType<typeof useDeviceViewModel>;
