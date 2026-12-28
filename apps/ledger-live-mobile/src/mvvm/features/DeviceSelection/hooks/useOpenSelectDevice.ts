import { useCallback } from "react";
import { useNavigation } from "@react-navigation/native";
import { NavigatorName, ScreenName } from "~/const";
import { useSelector } from "~/context/hooks";
import { setOriginFlow } from "~/analytics/originFlow";
import { readOnlyModeEnabledSelector } from "~/reducers/settings";
import { useRebornBuyDeviceDrawerController } from "LLM/features/Reborn/hooks/useRebornBuyDeviceDrawerController";
import type { StackNavigatorNavigation } from "~/components/RootNavigator/types/helpers";
import type { BaseNavigatorStackParamList } from "~/components/RootNavigator/types/BaseNavigator";
import { useRegionGate } from "LLM/features/Accounts/hooks/useRegionGate";
import type { SelectDeviceRouteParams } from "../types";

/** Opens the add account device list. */
export function useNavigateToSelectDevice() {
  const navigation = useNavigation<StackNavigatorNavigation<BaseNavigatorStackParamList>>();
  return useCallback(
    (params: SelectDeviceRouteParams) =>
      navigation.navigate(NavigatorName.DeviceSelection, {
        screen: ScreenName.SelectDevice,
        params,
      }),
    [navigation],
  );
}

type ReadOnlyGateParams = { sourceScreenName?: string; onCloseNavigation?: () => void };

/** Runs `open`. In read-only mode, asks for a device first. */
export function useOpenOrAskForDevice<Params extends ReadOnlyGateParams>(
  open: (params: Params) => void,
) {
  const readOnlyModeEnabled = useSelector(readOnlyModeEnabledSelector);
  const { openDrawer } = useRebornBuyDeviceDrawerController();

  return useCallback(
    (params: Params) => {
      if (!readOnlyModeEnabled) {
        open(params);
        return;
      }
      setOriginFlow(params.sourceScreenName ?? "Device Selection");
      openDrawer({
        // Under onboarding: the device list shows when onboarding closes.
        onConnect: () => open(params),
        onDismiss: params.onCloseNavigation,
      });
    },
    [readOnlyModeEnabled, open, openDrawer],
  );
}

/**
 * Opens the add account device list, after the region check. In read-only mode, asks for a device
 * first.
 */
export function useOpenSelectDevice() {
  return useRegionGate(useOpenOrAskForDevice(useNavigateToSelectDevice()));
}
