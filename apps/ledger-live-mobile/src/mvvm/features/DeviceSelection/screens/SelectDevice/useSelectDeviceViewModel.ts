import { RouteProp, useNavigation } from "@react-navigation/core";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Device } from "@ledgerhq/live-common/hw/actions/types";
import { useFocusEffect, useIsFocused } from "@react-navigation/native";
import { prepareCurrency } from "~/bridge/cache";
import { NavigatorName, ScreenName } from "~/const";
import { useAppDeviceAction } from "~/hooks/deviceActions";
import { AppResult } from "@ledgerhq/live-common/hw/actions/app";
import { DeviceSelectionNavigationProps, DeviceSelectionNavigatorParamsList } from "../../types";
import { getCustomAddAccountFlow } from "LLM/features/Accounts/utils/customAddAccountFlow";
import { NetworkBasedAddAccountNavigator } from "LLM/features/Accounts/screens/AddAccount/types";
import { useSelector, useStore } from "~/context/hooks";
import { checkDeviceAvailability } from "LLM/features/Accounts/utils/checkDeviceAvailability";
import { readOnlyModeEnabledSelector } from "~/reducers/settings";
import type { StackNavigatorNavigation } from "~/components/RootNavigator/types/helpers";
import type { AddAccountsNavigation } from "LLM/features/Accounts/hooks/useOpenAddAccountOnExecutor";

export default function useSelectDeviceViewModel(
  route: RouteProp<
    DeviceSelectionNavigatorParamsList & Partial<NetworkBasedAddAccountNavigator>,
    ScreenName.SelectDevice
  >,
) {
  const params = route.params ?? {};
  const { context, currency, onCloseNavigation } = params;
  const navigation = useNavigation<DeviceSelectionNavigationProps["navigation"]>();
  const [device, setDevice] = useState<Device | null>(null);
  const action = useAppDeviceAction();
  const isFocused = useIsFocused();
  const readOnlyModeEnabled = useSelector(readOnlyModeEnabledSelector);
  const store = useStore();

  const onDeviceUpdated = useRef<(() => void) | undefined>(undefined);

  const registerDeviceSelection = useCallback((handler: () => void) => {
    onDeviceUpdated.current = handler;
  }, []);

  const replaceWithAddAccountOnExecutor = useCallback(() => {
    const { createTokenAccount } = route.params;
    navigation
      .getParent<StackNavigatorNavigation<AddAccountsNavigation> | undefined>()
      ?.replace(NavigatorName.AddAccounts, {
        screen: ScreenName.AddAccountOnExecutor,
        params: { currency, createTokenAccount, context, onCloseNavigation },
      });
  }, [navigation, route, currency, context, onCloseNavigation]);

  const selectDevice = useCallback(
    (device: Device | null) => {
      if (device && route.params?.addAccountOnExecutor) {
        replaceWithAddAccountOnExecutor();
        return;
      }
      setDevice(device);
      onDeviceUpdated.current?.();
    },
    [route, replaceWithAddAccountOnExecutor],
  );

  const onClose = useCallback(() => {
    setDevice(null);
  }, []);

  const onResult = useCallback(
    (meta: AppResult) => {
      setDevice(null);

      const navigationParams = {
        ...route.params,
        ...meta,
        context,
        sourceScreenName: ScreenName.SelectDevice,
        openedFromRouteKey: route.key,
      };

      const customFlow = currency ? getCustomAddAccountFlow(currency) : null;
      if (customFlow?.onDeviceConnected) {
        customFlow.onDeviceConnected({ navigation, routeParams: navigationParams });
        return;
      }

      // Always use navigate instead of replace to keep SelectDevice in the stack.
      // This allows retry navigation when device errors occur (e.g., device locked).
      // Previously, inline flows used replace which prevented retry navigation.
      navigation.navigate(NavigatorName.AddAccounts, {
        screen: ScreenName.ScanDeviceAccounts,
        params: navigationParams,
      });
    },
    [navigation, route, context, currency],
  );

  useEffect(() => {
    // load ahead of time
    prepareCurrency(currency);
  }, [currency]);

  // Opened under device onboarding: back here in read-only mode means the user gave up.
  useFocusEffect(
    useCallback(() => {
      if (readOnlyModeEnabled) {
        onCloseNavigation?.();
        navigation.getParent()?.goBack();
        return;
      }
      if (!route.params?.addAccountOnExecutor) return;

      let isStillFocused = true;
      checkDeviceAvailability(store.getState(), hasDevice => {
        if (hasDevice && isStillFocused) replaceWithAddAccountOnExecutor();
      });
      return () => {
        isStillFocused = false;
      };
    }, [
      readOnlyModeEnabled,
      onCloseNavigation,
      navigation,
      route,
      store,
      replaceWithAddAccountOnExecutor,
    ]),
  );

  return {
    onResult,
    device,
    action,
    isFocused,
    onClose,
    selectDevice,
    registerDeviceSelection,
    readOnlyModeEnabled,
    currency,
  };
}
